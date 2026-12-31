// =============================================================
//  DE DÓNDE SALE LA MÚSICA
//
//  De AnimeThemes (https://animethemes.moe), una web de fans con los openings
//  de casi todos los animes. Es gratis, no pide clave y deja usarla mientras
//  no se gane dinero con ello.
//
//  LÍMITE: 90 consultas por minuto. Aquí se hace UNA por partida (se piden
//  todas las canciones a la vez), así que no nos vamos a acercar nunca.
//  Los archivos de sonido no cuentan como consultas.
//
//  OJO: también tienen los vídeos, pero ese servidor sí corta (error 503) si se
//  piden varios seguidos. Por eso solo usamos el sonido.
// =============================================================

const DIRECCION = 'https://graphql.animethemes.moe/';
const MS_MAXIMO = 10000;   // si en este tiempo no contesta, cuenta como fallo
const MS_REINTENTO = 2000; // si falla, cuánto se espera para probar otra vez

// Pide un opening al azar de cada anime de la lista. Devuelve los que se han
// encontrado: [{ anime, titulo, audio }]. Si no hay internet, da error.
export async function pedirOpenings(animes) {
  // a0, a1, a2… son nombres para poder pedir varios animes en la misma consulta
  const partes = animes.map((anime, i) => `a${i}: anime(slug: ${JSON.stringify(anime.slug)}) {
    themes { type sequence song { title { romaji } }
      entries { videos { nodes { audio { link } } } } } }`);

  const consulta = () => fetch(DIRECCION, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: `{ ${partes.join('\n')} }` }),
    signal: AbortSignal.timeout(MS_MAXIMO),
  });
  // Si falla, se prueba una vez más: a veces es solo un tropiezo
  let respuesta = await consulta().catch(() => null);
  if (!respuesta?.ok) {
    await new Promise((seguir) => setTimeout(seguir, MS_REINTENTO));
    respuesta = await consulta();
  }
  if (!respuesta.ok) throw new Error(`AnimeThemes ha contestado ${respuesta.status}`);
  const { data, errors } = await respuesta.json();
  // Si dice «Unknown field…», es que han cambiado el nombre de algo en su web (ya pasó en diciembre
  // de 2026: "animethemes" pasó a ser "themes"). Se arregla cambiándolo en la consulta de arriba.
  if (!data) throw new Error(`AnimeThemes no ha mandado datos: ${errors?.[0]?.message ?? 'no dice por qué'}`);

  return animes.map((anime, i) => elegirOpening(anime, data[`a${i}`]?.themes ?? [])).filter(Boolean);
}

function elegirOpening(anime, temas) {
  const posibles = temas
    .filter((tema) => tema.type === 'OP' && (!anime.openings || anime.openings.includes(tema.sequence ?? 1)))
    // Algunos salen repetidos porque se volvieron a emitir con otra música: vale el primero
    .filter((tema, i, todos) => todos.findIndex((otro) => (otro.sequence ?? 1) === (tema.sequence ?? 1)) === i)
    .map((tema) => {
      // Cada opening puede tener varias versiones: vale cualquiera, pero no las cantadas en inglés (-EN)
      const sonidos = tema.entries
        .flatMap((version) => version.videos.nodes)
        .map((video) => video.audio?.link)
        .filter((enlace) => enlace && !enlace.includes('-EN'));
      return sonidos.length ? { anime, titulo: tema.song?.title?.romaji || '', audio: sonidos[0] } : null;
    })
    .filter(Boolean);
  return posibles[Math.floor(Math.random() * posibles.length)] ?? null;
}
