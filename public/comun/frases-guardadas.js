// =============================================================
//  FRASES GUARDADAS CON EL EDITOR (juegos de beber)
//
//  Los juegos de frases ("Yo nunca", "¿Quién es más probable…?",
//  "Ruleta de retos") traen su lista en un archivo .js. Con el editor
//  (/editor-frases/) se pueden añadir, cambiar y quitar frases; el
//  servidor lo guarda en /datos/<juego>.json así:
//    { "nuevas": ["frase añadida", …], "quitadas": ["frase original quitada", …] }
//
//  Uso en un minijuego (dentro de un empezar async):
//    const todas = await frasesGuardadas('yo-nunca', FRASES);
// =============================================================
export async function frasesGuardadas(juego, originales) {
  try {
    const respuesta = await fetch(`/datos/${juego}.json`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (!respuesta.ok) return originales; // nadie ha usado el editor todavía
    const { nuevas = [], quitadas = [] } = await respuesta.json();
    const lista = [
      ...originales.filter((frase) => !quitadas.includes(frase)),
      ...nuevas.filter((frase) => typeof frase === 'string' && frase.trim()),
    ];
    return lista.length > 0 ? lista : originales; // si las han quitado todas, mejor las de siempre
  } catch {
    return originales; // sin conexión o archivo roto: las de siempre
  }
}
