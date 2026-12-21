// =============================================================
//  EDITOR DE FRASES de los juegos de beber
//  Se abre en /editor-frases/ (lo monta server.js). Permisos y
//  guardado: ver editores/comun.js.
//
//  Para que otro juego de frases salga aquí, añádelo a JUEGOS.
// =============================================================
import express from 'express';
import { fileURLToPath } from 'node:url';
import { acceso, leerDatos, guardarDatos } from '../editores/comun.js';

// Cada juego: nombre, cómo empieza la frase en la tele y dónde está su lista original
const JUEGOS = {
  'yo-nunca': { nombre: '🙊 Yo nunca', antes: 'Yo nunca he…', archivo: 'frases.js', lista: 'FRASES' },
  'quien-es-mas-probable': { nombre: '👉 ¿Quién es más probable…?', antes: '¿Quién es más probable que…', archivo: 'preguntas.js', lista: 'PREGUNTAS' },
  'ruleta-retos': { nombre: '🎡 Ruleta de retos', antes: 'Reto:', archivo: 'retos.js', lista: 'RETOS' },
};
const MAX_LETRAS = 120;
const MAX_NUEVAS = 500;

// Las frases que vienen con cada juego (las de su archivo .js)
const originales = {};
for (const [id, juego] of Object.entries(JUEGOS)) {
  const modulo = await import(`../public/minijuegos/${id}/${juego.archivo}`);
  originales[id] = modulo[juego.lista];
}

// Lo guardado: { nuevas: [...], quitadas: [...] } en datos/<juego>.json
const guardado = (id) => ({ nuevas: [], quitadas: [], ...leerDatos(id + '.json', {}) });

// Todas las frases del juego tal y como saldrán en la tele
function frasesDe(id) {
  const { nuevas, quitadas } = guardado(id);
  return [
    ...originales[id].filter((t) => !quitadas.includes(t)).map((texto) => ({ texto, original: true })),
    ...nuevas.map((texto) => ({ texto, original: false })),
  ];
}

export const app = express();
app.use(acceso());
app.use(express.json({ limit: '20kb' }));
app.get('/', (_, res) => res.sendFile(fileURLToPath(new URL('panel.html', import.meta.url))));

app.get('/juegos', (_, res) => {
  res.json(Object.entries(JUEGOS).map(([id, j]) => ({ id, nombre: j.nombre, antes: j.antes, frases: frasesDe(id) })));
});

// Un cambio cada vez:
//   añadir → { juego, texto }        quitar → { juego, anterior }
//   cambiar → { juego, anterior, texto }
app.post('/guardar', (req, res) => {
  const { juego, anterior, texto } = req.body || {};
  const error = (mensaje) => res.status(400).json({ error: mensaje });
  if (!Object.hasOwn(JUEGOS, juego)) return error('Juego desconocido.');
  const limpio = typeof texto === 'string' ? texto.trim().replace(/\s+/g, ' ') : '';
  if (texto !== undefined && (!limpio || limpio.length > MAX_LETRAS)) return error(`La frase tiene que tener entre 1 y ${MAX_LETRAS} letras.`);

  const datos = guardado(juego);
  const base = originales[juego];
  const actuales = frasesDe(juego).map((f) => f.texto);
  if (anterior !== undefined && !actuales.includes(anterior)) return error('Esa frase ya no existe. Recarga la página.');
  if (limpio && limpio !== anterior && actuales.some((t) => t.toLowerCase() === limpio.toLowerCase())) return error('Esa frase ya está.');

  if (anterior !== undefined) {  // quitar la de antes
    if (datos.nuevas.includes(anterior)) datos.nuevas = datos.nuevas.filter((t) => t !== anterior);
    else datos.quitadas.push(anterior);
  }
  if (limpio) {                  // poner la nueva (si era una original quitada, vuelve)
    if (datos.quitadas.includes(limpio) && base.includes(limpio)) datos.quitadas = datos.quitadas.filter((t) => t !== limpio);
    else if (datos.nuevas.length >= MAX_NUEVAS) return error('Ya hay demasiadas frases nuevas.');
    else datos.nuevas.push(limpio);
  }
  guardarDatos(juego + '.json', datos);
  res.json({ frases: frasesDe(juego) });
});
