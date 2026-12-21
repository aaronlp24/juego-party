// =============================================================
//  FRASES GUARDADAS CON EL EDITOR (juegos de beber)
//
//  Los juegos de frases ("Yo nunca", "¿Quién es más probable…?",
//  "Ruleta de retos") traen su lista en un archivo .js. Con el editor
//  (/editor-frases/) se pueden añadir, cambiar y quitar frases.
//
//  Cada frase tiene un NÚMERO fijo (sale en el editor):
//    - las del .js: su posición en la lista (la primera es la 1);
//    - las añadidas con el editor: el siguiente número libre.
//  Cambiar una frase no le cambia el número, y uno quitado no se reutiliza.
//
//  El servidor lo guarda en /datos/<juego>.json así:
//    { "cambiadas": { "3": "texto nuevo de la 3" },
//      "quitadas": [5, 7],
//      "nuevas": [{ "n": 45, "texto": "frase añadida" }],
//      "siguiente": 46 }
//
//  Uso en un minijuego (dentro de un empezar async):
//    const todas = await frasesGuardadas('yo-nunca', FRASES);
//  (las nuevas frases, mejor desde el editor; si las ponéis en el .js, AL FINAL,
//  para que no cambien los números de las demás)
// =============================================================

// Junta las frases del .js con lo guardado y devuelve
//   { frases: [{ n, texto, original, cambiada }], siguiente }
// La usan el juego (aquí abajo) y el editor (editor-frases/server.js): así los dos
// numeran igual. No usa nada del navegador.
export function juntarFrases(originales, datos = {}) {
  const total = originales.length;
  // Antes se guardaba el texto de las quitadas en vez del número: valen las dos cosas
  const numeroDe = (q) => (typeof q === 'number' ? q : originales.indexOf(q) + 1);
  const quitadas = new Set((Array.isArray(datos.quitadas) ? datos.quitadas : []).map(numeroDe));
  const cambiadas = datos.cambiadas && typeof datos.cambiadas === 'object' ? datos.cambiadas : {};

  const frases = [];
  originales.forEach((texto, i) => {
    const n = i + 1;
    if (quitadas.has(n)) return;
    const cambio = typeof cambiadas[n] === 'string' && cambiadas[n].trim() ? cambiadas[n] : null;
    frases.push({ n, texto: cambio || texto, original: true, cambiada: Boolean(cambio) });
  });

  // Las añadidas. Antes eran solo texto (sin número): se numeran ahora.
  // Si su número choca con una del .js (porque alguien ha añadido al .js), se le da otro.
  const nuevas = (Array.isArray(datos.nuevas) ? datos.nuevas : [])
    .map((f) => (typeof f === 'string' ? { texto: f } : f))
    .filter((f) => f && typeof f.texto === 'string' && f.texto.trim());
  const valido = (n) => Number.isInteger(n) && n > total;
  let siguiente = Math.max(total + 1, Number.isInteger(datos.siguiente) ? datos.siguiente : 0,
    ...nuevas.filter((f) => valido(f.n)).map((f) => f.n + 1));
  const usados = new Set();
  for (const f of nuevas) {
    const n = valido(f.n) && !usados.has(f.n) ? f.n : siguiente++;
    usados.add(n);
    frases.push({ n, texto: f.texto, original: false, cambiada: false });
  }
  return { frases, siguiente };
}

// Para los minijuegos: la lista de textos tal y como tiene que salir en la tele
export async function frasesGuardadas(juego, originales) {
  try {
    const respuesta = await fetch(`/datos/${juego}.json`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (!respuesta.ok) return originales; // nadie ha usado el editor todavía
    const lista = juntarFrases(originales, await respuesta.json()).frases.map((f) => f.texto);
    return lista.length > 0 ? lista : originales; // si las han quitado todas, mejor las de siempre
  } catch {
    return originales; // sin conexión o archivo roto: las de siempre
  }
}
