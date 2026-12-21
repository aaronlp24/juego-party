// =============================================================
//  SONIDO DE LA TELE (con Howler.js)
//  - sonar('entrar')                  → efecto corto
//  - sonar('/minijuegos/x/boom.mp3')  → cualquier archivo de sonido
//  - musica('/sonidos/sala.mp3')      → música en bucle (para la anterior)
//  - alternarSilencio()               → botón 🔊/🔇 (se recuerda)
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

// Música de la sala de espera: cuando tengáis una, poned aquí su ruta
// (por ejemplo '/sonidos/musica-sala.mp3'). null = sin música.
export const MUSICA_SALA = null;

const CLAVE_SILENCIO = 'juegoparty-silencio';
const hayHowler = typeof window.Howl === 'function';
if (!hayHowler) console.warn('🔇 Howler no se ha cargado: el juego irá sin sonido.');

let silenciado = localStorage.getItem(CLAVE_SILENCIO) === '1';
if (hayHowler) window.Howler.mute(silenciado);

// Guardamos cada sonido cargado para no cargarlo dos veces
const cargados = new Map();
const avisados = new Set();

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
// opciones: { volumen: 0–1, velocidad: 1 = normal (más alto = más agudo y rápido) }
// Devuelve { parar() } para cortarlo antes de que acabe.
export function sonar(nombre, opciones = {}) {
  if (!hayHowler || !nombre) return { parar() {} };
  const sonido = obtener(SONIDOS[nombre] || nombre);
  const id = sonido.play();
  sonido.volume(opciones.volumen ?? 0.7, id);
  if (opciones.velocidad) sonido.rate(opciones.velocidad, id);
  return { parar: () => sonido.stop(id) };
}

// Música en bucle. Solo suena una a la vez: poner otra para la anterior.
let musicaActual = null;
export function musica(ruta, opciones = {}) {
  pararMusica();
  if (!hayHowler || !ruta) return;
  musicaActual = new window.Howl({
    src: [ruta],
    loop: true,
    volume: opciones.volumen ?? 0.35,
    html5: true, // para archivos largos: empieza a sonar sin esperar a que cargue entero
    onloaderror: () => console.warn(`🔇 No se ha podido cargar la música "${ruta}"`),
  });
  musicaActual.play();
}

export function pararMusica() {
  if (!musicaActual) return;
  musicaActual.stop();
  musicaActual.unload();
  musicaActual = null;
}

export function estaSilenciado() {
  return silenciado;
}

export function alternarSilencio() {
  silenciado = !silenciado;
  if (hayHowler) window.Howler.mute(silenciado);
  try { localStorage.setItem(CLAVE_SILENCIO, silenciado ? '1' : '0'); } catch (e) { /* da igual */ }
  return silenciado;
}
