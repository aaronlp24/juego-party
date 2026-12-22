// =============================================================
//  IMÁGENES AUTOMÁTICAS PARA LAS PREGUNTAS
//
//  No hay que descargar nada ni elegir foto pregunta a pregunta:
//  el juego coge el texto entre **dobles asteriscos** de la pregunta
//  (p. ej. "En **Naruto**, ¿quién…?") y busca su imagen en Wikipedia
//  mientras se juega. Para pelis y anime sale el cartel o la portada.
//
//  Cómo busca:
//    1. Wikipedia en español: el artículo con ese título.
//       Si no existe o hay varios con ese nombre, lo busca con una
//       pista del tema ("película", "anime"…).
//    2. Pasa al mismo artículo en la Wikipedia en inglés, que es la
//       que tiene los carteles, y coge su imagen principal.
//    3. Si allí no hay, usa la de la Wikipedia en español.
//
//  Sin internet, o si no encuentra nada, la pregunta sale sin imagen
//  (como antes). Lo que encuentra se guarda en el navegador de la tele
//  unos días, así la próxima vez sale al momento.
//
//  ¿Quieres imagen en una pregunta que no la tiene? Pon entre ** lo
//  que hay que buscar: "¿En qué país estaba **Troya**?". ¡Ojo! Nunca
//  pongas entre ** la respuesta: saldría en la foto.
//  ¿No quieres imagen en una pregunta? Ponle  imagen: false
// =============================================================

const ANCHO = 600;                       // tamaño de la miniatura que pedimos
const ESPERA_MAXIMA = 3000;              // ms: si Wikipedia tarda más, sin imagen
const DIAS_GUARDADO = 7;
const CLAVE = 'quiz-imagenes';

// Palabra que se añade al buscar, para no confundir "Origen" (la peli) con otra cosa
const PISTA_TEMA = { Películas: 'película', Anime: 'anime', Videojuegos: 'videojuego' };

// ----------------- Lo que ya hemos encontrado -----------------
let guardadas = {};
try { guardadas = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { guardadas = {}; }
const caducada = (e) => !e || Date.now() - e.fecha > DIAS_GUARDADO * 864e5;
function guardar(clave, url) {
  guardadas[clave] = { url, fecha: Date.now() };
  try { localStorage.setItem(CLAVE, JSON.stringify(guardadas)); } catch { /* lleno: da igual */ }
}

// Lo que hay que buscar: el primer texto entre ** de la pregunta
export function textoABuscar(ficha) {
  if (ficha.imagen === false) return null;
  if (typeof ficha.buscar === 'string') return ficha.buscar;
  return ficha.datos?.[0]?.match(/\*\*([^*]+)\*\*/)?.[1]?.trim() || null;
}

// ¿Esta pregunta puede llevar imagen automática? (si ya tiene dibujo, emoji o foto, no)
// Y nunca si lo que hay entre ** es una de las respuestas: la foto daría la solución.
const normal = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export function admiteImagen(ficha) {
  const texto = textoABuscar(ficha);
  if (ficha.imagen || ficha.icono || ficha.pista || !texto) return false;
  if (ficha.tipo === 'Pixelada') return true;   // aquí la respuesta es justo lo que sale en la imagen
  return !ficha.datos.slice(1).some((respuesta) => normal(respuesta) === normal(texto));
}

// Pide algo a la API de Wikipedia. "origin: *" deja llamarla desde el navegador.
async function wikipedia(idioma, parametros) {
  const url = new URL(`https://${idioma}.wikipedia.org/w/api.php`);
  url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, origin: '*', ...parametros });
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MAXIMA) });
  if (!respuesta.ok) throw new Error('Wikipedia ' + respuesta.status);
  return (await respuesta.json()).query || {};
}

const MISMOS_DATOS = {
  prop: 'pageprops|langlinks|pageimages', ppprop: 'disambiguation',
  lllang: 'en', lllimit: 'max', piprop: 'thumbnail', pithumbsize: ANCHO,
};
const sirve = (pagina) => pagina && !pagina.missing && !pagina.pageprops;   // existe y no es de desambiguación

// Para no confundir "Coco" (la peli) con el coco (la fruta): la Wikipedia en
// inglés tiene una descripción corta de cada artículo ("2017 animated film").
// En estos temas solo aceptamos artículos cuya descripción encaje.
const DESCRIPCION_TEMA = {
  Películas: /film|movie/i,
  Anime: /anime|manga|film|series|franchise|novel|video game/i,
  Videojuegos: /video game|game|franchise|series|character/i,
};

// Sigue los cambios de título que hace Wikipedia (mayúsculas y redirecciones)
function buscadorDePaginas(respuesta) {
  const cambios = new Map([...(respuesta.normalized || []), ...(respuesta.redirects || [])].map(c => [c.from, c.to]));
  return (titulo) => {
    for (let i = 0; i < 3 && cambios.has(titulo); i++) titulo = cambios.get(titulo);
    return (respuesta.pages || []).find(p => p.title === titulo);
  };
}

// Lee de la Wikipedia en inglés la descripción y la imagen de varios artículos (en una llamada)
async function fichasEnIngles(titulos) {
  const unicos = [...new Set(titulos.filter(Boolean))];
  // Wikipedia deja pedir hasta 50 títulos por llamada
  const grupos = [];
  for (let i = 0; i < unicos.length; i += 50) grupos.push(unicos.slice(i, i + 50));
  const respuestas = await Promise.all(grupos.map(grupo => wikipedia('en', {
    titles: grupo.join('|'), redirects: 1, prop: 'description|pageimages',
    piprop: 'thumbnail', pithumbsize: ANCHO, pilicense: 'any',
  }).catch(() => ({}))));
  const buscadores = respuestas.map(buscadorDePaginas);
  return (titulo) => titulo && buscadores.map(b => b(titulo)).find(Boolean);
}

// De una lista de artículos en español (por orden de preferencia), elige el mejor:
// el primero que encaje con el tema y tenga imagen.
function elegir(candidatos, paginaEn, tema) {
  const encaja = DESCRIPCION_TEMA[tema];
  for (const es of candidatos) {
    const en = paginaEn(es.langlinks?.[0]?.title);
    if (encaja && !encaja.test(en?.description || '')) continue;
    // En pelis y anime, solo el cartel o la portada de la Wikipedia en inglés
    // (las fotos de la española a veces no tienen nada que ver)
    const url = en?.thumbnail?.source || (encaja ? null : es.thumbnail?.source);
    if (url) return url;
  }
  return null;
}

// Busca a la vez la imagen de varios textos. Devuelve { texto: url o null }
async function buscarVarios(textos, tema) {
  // 1. Artículos en español con ese título exacto (todos en una sola llamada)
  const es = await wikipedia('es', { titles: textos.join('|'), redirects: 1, ...MISMOS_DATOS });
  const paginaEs = buscadorDePaginas(es);
  const exactos = Object.fromEntries(textos.map(t => [t, paginaEs(t)]).filter(([, p]) => sirve(p)));

  // 2. Su versión en inglés, que tiene los carteles y la descripción
  let paginaEn = await fichasEnIngles(Object.values(exactos).map(p => p.langlinks?.[0]?.title));
  const resultado = {};
  for (const texto of textos) resultado[texto] = exactos[texto] ? elegir([exactos[texto]], paginaEn, tema) : null;

  // 3. Los que faltan: búsqueda normal añadiendo la pista del tema ("Coco película")
  const faltan = textos.filter(t => !resultado[t]);
  if (!faltan.length) return resultado;
  const pista = PISTA_TEMA[tema] ? ' ' + PISTA_TEMA[tema] : '';
  const busquedas = await Promise.all(faltan.map(texto =>
    wikipedia('es', { generator: 'search', gsrsearch: texto + pista, gsrlimit: 5, ...MISMOS_DATOS })
      .then(r => (r.pages || []).sort((a, b) => a.index - b.index).filter(sirve))
      .catch(() => [])));
  paginaEn = await fichasEnIngles(busquedas.flat().map(p => p.langlinks?.[0]?.title));
  faltan.forEach((texto, i) => { resultado[texto] = elegir(busquedas[i], paginaEn, tema); });
  return resultado;
}

// Prepara las imágenes de un grupo de preguntas (p. ej. las 5 de la ronda).
// Se puede llamar sin esperar: luego imagenDe() espera lo que haga falta.
const pendientes = new Map();   // clave → promesa con la url
export function prepararImagenes(fichas, tema) {
  const nuevos = [];
  for (const ficha of fichas) {
    if (!admiteImagen(ficha)) continue;
    const texto = textoABuscar(ficha);
    const clave = tema + '|' + texto;
    if (pendientes.has(clave)) continue;
    if (!caducada(guardadas[clave])) { pendientes.set(clave, Promise.resolve(guardadas[clave].url)); continue; }
    nuevos.push(texto);
  }
  if (!nuevos.length) return;
  const busqueda = buscarVarios([...new Set(nuevos)], tema).catch(() => null);
  for (const texto of nuevos) {
    const clave = tema + '|' + texto;
    pendientes.set(clave, busqueda.then((encontradas) => {
      if (!encontradas) { pendientes.delete(clave); return null; }   // sin internet: se reintenta otro día
      guardar(clave, encontradas[texto]);
      return encontradas[texto];
    }));
  }
}

// Las pixeladas llevan "temaImagen": el tema si es una portada, o 'Libre' (vale cualquier
// imagen) si es un personaje, un lugar, un objeto…
// Devuelve la url de la imagen de una pregunta (o null). Nunca tarda más de ESPERA_MAXIMA.
export async function imagenDe(ficha, tema) {
  if (!admiteImagen(ficha)) return null;
  prepararImagenes([ficha], tema);
  const promesa = pendientes.get(tema + '|' + textoABuscar(ficha));
  if (!promesa) return null;
  const tiempo = new Promise((ok) => setTimeout(() => ok(null), ESPERA_MAXIMA));
  return Promise.race([promesa, tiempo]);
}
