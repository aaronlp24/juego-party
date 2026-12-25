// =============================================================
//  SACAR COSAS SIN REPETIR
//  Un mismo juego puede salir varias veces en una partida. Para que no salgan
//  las mismas preguntas, la tele recuerda cuántas veces ha salido cada una
//  (hasta que se recarga la página) y saca primero las que menos.
//
//  Uso:  const frases = sacarSinRepetir(TODAS, 6);   // 6 al azar
// =============================================================

const veces = new Map();   // pregunta (en texto) → cuántas veces ha salido

const clave = (cosa) => (typeof cosa === 'string' ? cosa : JSON.stringify(cosa));
const lasVeces = (cosa) => veces.get(clave(cosa)) || 0;

export function sacarSinRepetir(lista, cuantas = 1) {
  const barajada = [...lista];
  for (let i = barajada.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [barajada[i], barajada[j]] = [barajada[j], barajada[i]];
  }
  // Las que menos han salido, delante (las que empatan se quedan barajadas)
  const elegidas = barajada.sort((a, b) => lasVeces(a) - lasVeces(b)).slice(0, cuantas);
  for (const cosa of elegidas) veces.set(clave(cosa), lasVeces(cosa) + 1);
  return elegidas;
}
