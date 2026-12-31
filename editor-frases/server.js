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
import { juntarFrases } from '../public/comun/frases-guardadas.js';

// Cada juego: nombre, cómo empieza la frase en la tele y dónde está su lista original
const JUEGOS = {
  'yo-nunca': { nombre: '🙊 Yo nunca', antes: 'Yo nunca he…', archivo: 'frases.js', lista: 'FRASES' },
  'quien-es-mas-probable': { nombre: '👉 ¿Quién es más probable…?', antes: '¿Quién es más probable que…', archivo: 'preguntas.js', lista: 'PREGUNTAS' },
  'dibuja-adivina': { nombre: '🎨 Dibuja y adivina', antes: 'Dibuja:', archivo: 'palabras.js', lista: 'PALABRAS' },
  'foto-reto': { nombre: '📷 Foto reto', antes: 'Foto:', archivo: 'retos.js', lista: 'RETOS' },
  'movil-frente': { nombre: '📱 Móvil en la frente', antes: 'Palabra:', archivo: 'palabras.js', lista: 'PALABRAS' },
  'quien-soy': { nombre: '🤔 ¿Quién soy?', antes: 'Soy:', archivo: 'personajes.js', lista: 'PERSONAJES' },
  'que-prefieres': { nombre: '🔀 ¿Qué prefieres?', antes: 'Una cosa / la otra:', archivo: 'dilemas.js', lista: 'DILEMAS' },
  'precio-justo': { nombre: '🛒 El precio justo', antes: 'Cosa = precio:', archivo: 'cosas.js', lista: 'COSAS' },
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

// Lo guardado en datos/<juego>.json, ya con números (ver public/comun/frases-guardadas.js)
function leer(id) {
  const datos = leerDatos(id + '.json', {});
  const { frases, siguiente } = juntarFrases(originales[id], datos);
  const quitadas = originales[id].map((_, i) => i + 1).filter((n) => !frases.some((f) => f.n === n));
  const cambiadas = {};
  for (const f of frases) if (f.cambiada) cambiadas[f.n] = f.texto;
  // Las quitadas que estaban cambiadas guardan su texto (por si se recuperan)
  for (const n of quitadas) if (typeof datos.cambiadas?.[n] === 'string') cambiadas[n] = datos.cambiadas[n];
  return {
    frases,
    datos: { cambiadas, quitadas, nuevas: frases.filter((f) => !f.original).map(({ n, texto }) => ({ n, texto })), siguiente },
  };
}

// Todas las frases del juego tal y como saldrán en la tele, con su número
const frasesDe = (id) => leer(id).frases.map(({ n, texto, original }) => ({ n, texto, original }));

export const app = express();
app.use(acceso());
app.use(express.json({ limit: '20kb' }));
app.get('/', (_, res) => res.sendFile(fileURLToPath(new URL('panel.html', import.meta.url))));

app.get('/juegos', (_, res) => {
  res.json(Object.entries(JUEGOS).map(([id, j]) => ({ id, nombre: j.nombre, antes: j.antes, frases: frasesDe(id) })));
});

// Un cambio cada vez (n = número de la frase):
//   añadir → { juego, texto }        quitar → { juego, n, quitar: true }
//   cambiar → { juego, n, texto }    recuperar una quitada → { juego, n, recuperar: true, texto }
app.post('/guardar', (req, res) => {
  const { juego, n, texto, quitar, recuperar } = req.body || {};
  const error = (mensaje) => res.status(400).json({ error: mensaje });
  if (!Object.hasOwn(JUEGOS, juego)) return error('Juego desconocido.');
  const limpio = typeof texto === 'string' ? texto.trim().replace(/\s+/g, ' ') : '';
  if (!quitar && (!limpio || limpio.length > MAX_LETRAS)) return error(`La frase tiene que tener entre 1 y ${MAX_LETRAS} letras.`);
  if (n !== undefined && !Number.isInteger(n)) return error('Número de frase raro.');

  const { frases, datos } = leer(juego);
  const base = originales[juego];
  const esta = frases.find((f) => f.n === n);
  if ((quitar || (n !== undefined && !recuperar)) && !esta) return error('Esa frase ya no existe. Recarga la página.');
  if (recuperar && esta) return error('Esa frase ya está.');
  if (!quitar && frases.some((f) => f.n !== n && f.texto.toLowerCase() === limpio.toLowerCase())) return error('Esa frase ya está.');

  if (quitar) {
    if (esta.original) datos.quitadas.push(n);
    else datos.nuevas = datos.nuevas.filter((f) => f.n !== n);
  } else if (n === undefined) {                       // añadir
    if (datos.nuevas.length >= MAX_NUEVAS) return error('Ya hay demasiadas frases nuevas.');
    datos.nuevas.push({ n: datos.siguiente, texto: limpio });
    datos.siguiente++;
  } else if (n <= base.length) {                      // una del juego: cambiarla o recuperarla
    datos.quitadas = datos.quitadas.filter((q) => q !== n);
    if (limpio === base[n - 1]) delete datos.cambiadas[n];
    else datos.cambiadas[n] = limpio;
  } else if (recuperar) {                             // una añadida que se había quitado
    datos.nuevas.push({ n, texto: limpio });
    datos.siguiente = Math.max(datos.siguiente, n + 1);
  } else {                                            // una añadida: cambiarla
    datos.nuevas.find((f) => f.n === n).texto = limpio;
  }
  guardarDatos(juego + '.json', datos);
  res.json({ frases: frasesDe(juego) });
});
