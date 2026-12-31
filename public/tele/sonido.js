// =============================================================
//  SONIDO DE LA TELE (con Howler.js)
//  - sonar('entrar')                  → efecto corto
//  - sonar('/minijuegos/x/boom.mp3')  → cualquier archivo de sonido
//  - musica('/sonidos/x.mp3')         → música de fondo en bucle (para la anterior)
//  - alternarSonidos()                → botón 🔊/🔇 (tecla S): solo los efectos
//  - alternarMusica()                 → botón 🎵 (tecla M): solo la música de fondo
//  Los dos botones se recuerdan en el navegador de la tele.
//
//  Lo que HACE FALTA para jugar no lo calla ningún botón: las canciones de
//  «Adivina el opening». Con un efecto: sonar(…, { siempre: true }).
//
//  Los móviles NO suenan: todo el sonido sale por la tele.
//  Howler se carga en tele.html con <script> y crea "Howl" y "Howler".
// =============================================================

// Sonidos comunes del juego. Los de ahora son PROVISIONALES (pitidos hechos
// por ordenador): el equipo de sonido los cambia por los buenos con el mismo
// nombre de archivo, o cambiando la ruta aquí. Valen .mp3, .ogg, .wav…
export const SONIDOS = {
  entrar: '/sonidos/entrar.wav',       // entra un jugador / elige equipo
  tic: '/sonidos/tic.wav',             // cada segundo de la cuenta atrás
  go: '/sonidos/go.wav',               // ¡empieza el minijuego!
  puntos: '/sonidos/puntos.wav',       // resultados de la ronda
  fanfarria: '/sonidos/fanfarria.wav', // podio final
};

// Música de fondo (hecha por ordenador). Para poner otra, cambiad el archivo o la ruta.
export const MUSICA_MENU = { ruta: '/sonidos/musica-menu.wav', volumen: 0.3 };   // sala, resultados, podio…
export const MUSICA_JUEGO = { ruta: '/sonidos/musica-juego.wav', volumen: 0.18 }; // durante los minijuegos, más bajita

const CLAVE_SIN_SONIDOS = 'juegoparty-silencio';
const CLAVE_SIN_MUSICA = 'juegoparty-sin-musica';
const MS_FUNDIDO = 700;   // lo que tarda la música en subir o bajar

const hayHowler = typeof window.Howl === 'function';
if (!hayHowler) console.warn('🔇 Howler no se ha cargado: el juego irá sin sonido.');

let sinSonidos = localStorage.getItem(CLAVE_SIN_SONIDOS) === '1';
let sinMusica = localStorage.getItem(CLAVE_SIN_MUSICA) === '1';

if (hayHowler) {
  window.Howler.autoSuspend = false; // que no se duerma si pasa un rato en silencio
  window.Howler.volume(1);           // esto crea ya el "motor" de sonido (Howler.ctx)
}

function recordar(clave, si) {
  try { localStorage.setItem(clave, si ? '1' : '0'); } catch (e) { /* da igual */ }
}

// ----------------------------- EFECTOS -----------------------------

// Guardamos cada sonido cargado para no cargarlo dos veces
const cargados = new Map();
const avisados = new Set();
const sonando = new Set();   // efectos que suenan ahora: { parar }. Se cortan al pulsar 🔊

function obtener(ruta) {
  let sonido = cargados.get(ruta);
  if (!sonido) {
    sonido = new window.Howl({
      src: [ruta],
      onloaderror: () => {
        if (!avisados.has(ruta)) console.warn(`🔇 No se ha podido cargar el sonido "${ruta}"`);
        avisados.add(ruta);
      },
    });
    cargados.set(ruta, sonido);
  }
  return sonido;
}

// Suena un efecto. nombre = uno de SONIDOS o la ruta de un archivo.
// opciones: { volumen: 0–1, velocidad: 1 = normal (más alto = más agudo y rápido),
//             siempre: true = suena aunque estén quitados los sonidos (solo si hace falta para jugar) }
// Devuelve { parar() } para cortarlo antes de que acabe.
export function sonar(nombre, opciones = {}) {
  if (!hayHowler || !nombre || (sinSonidos && !opciones.siempre)) return { parar() {} };
  const sonido = obtener(SONIDOS[nombre] || nombre);
  const id = sonido.play();
  sonido.volume(opciones.volumen ?? 0.7, id);
  if (opciones.velocidad) sonido.rate(opciones.velocidad, id);
  const efecto = { parar: () => sonido.stop(id) };
  if (!opciones.siempre) {
    sonando.add(efecto);
    const quitar = () => {
      sonando.delete(efecto);
      sonido.off('end', quitar, id);
      sonido.off('stop', quitar, id);
    };
    sonido.on('end', quitar, id);
    sonido.on('stop', quitar, id);
  }
  return efecto;
}

export const hayEfectos = () => !sinSonidos;

export function alternarSonidos() {
  sinSonidos = !sinSonidos;
  if (sinSonidos) for (const efecto of [...sonando]) efecto.parar();
  recordar(CLAVE_SIN_SONIDOS, sinSonidos);
}

// ------------------------- MÚSICA DE FONDO -------------------------

// Solo suena una a la vez: poner otra para la anterior. Si ya sonaba esa misma, sigue igual.
let actual = null;   // { ruta, howl }
export function musica(ruta, { volumen = 0.3 } = {}) {
  if (actual?.ruta === ruta) return;
  pararMusica();
  if (!hayHowler || !ruta) return;
  const howl = new window.Howl({
    src: [ruta],
    loop: true,
    volume: 0,
    mute: sinMusica,
    onloaderror: () => {
      // Si ya hemos puesto otra, da igual: la hemos quitado nosotros a medio cargar
      if (actual?.howl === howl) console.warn(`🔇 No se ha podido cargar la música "${ruta}"`);
    },
  });
  actual = { ruta, howl };
  howl.once('play', () => { if (actual?.howl === howl) howl.fade(0, volumen, MS_FUNDIDO); });
  howl.play();
}

// La música baja poco a poco y se para
export function pararMusica() {
  if (!actual) return;
  const { howl } = actual;
  actual = null;
  if (howl.state() !== 'loaded' || !howl.playing()) { howl.unload(); return; }
  howl.fade(howl.volume(), 0, MS_FUNDIDO / 2);
  setTimeout(() => howl.unload(), MS_FUNDIDO / 2 + 50);
}

export const hayMusica = () => !sinMusica;

export function alternarMusica() {
  sinMusica = !sinMusica;
  actual?.howl.mute(sinMusica);
  recordar(CLAVE_SIN_MUSICA, sinMusica);
}

// --------------------- PERMISO DEL NAVEGADOR ---------------------
// El navegador no deja sonar nada hasta que alguien hace clic en la página de la tele.
// Llama a fn(true) mientras esté bloqueado y a fn(false) cuando ya puede sonar.
export function alBloquearse(fn) {
  const motor = hayHowler && window.Howler.ctx;
  if (!motor) { fn(false); return; }
  const mirar = () => fn(motor.state === 'suspended');
  motor.addEventListener('statechange', mirar);
  mirar();
}
