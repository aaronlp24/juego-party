// =============================================================
//  ADIVINA EL OPENING  (individual, necesita internet)
//
//  CÓMO SE JUEGA:
//    - Suena el opening de un anime en la tele.
//    - En el móvil salen 4 animes: hay que tocar el bueno.
//    - Al acabar, la tele dice el anime y cómo se llama la canción.
//
//  PUNTOS: según el orden en que aciertas: 20, 17, 14, 12, 10, 8, 6 y 5.
//
//  La lista de animes está en animes.js: ¡añadid los vuestros!
//  De dónde sale la música, y sus límites, en canciones.js.
// =============================================================

import { ANIMES } from './animes.js';
import { pedirOpenings } from './canciones.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const RONDAS = 6;               // openings por partida
const DE_SOBRA = 3;             // se piden unos cuantos más, por si alguno falla
const SEGUNDOS = 20;            // tiempo para contestar
const MS_REVELAR = 6500;        // cuánto se ve la respuesta (la canción sigue sonando)
const MS_CARGA = 9000;          // si una canción tarda más en cargar, se cambia por otra
const MS_SIN_INTERNET = 5000;   // cuánto se ve el aviso si no hay música
const VOLUMEN = 0.8;
const CLAVE_SONADOS = 'opening-sonados'; // dónde los recuerda la tele (localStorage)
const PUNTOS_ORDEN = [20, 17, 14, 12, 10, 8, 6, 5];
const COLORES = ['#d9365f', '#2563d8', '#b8640a', '#0b8f72']; // A, B, C y D

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let openings = [];         // los que quedan por sonar
let actual = null;         // { anime, titulo, audio, sonido, opciones }
let ronda = 0;
let fase = 'cargando';     // 'cargando' → 'sonando' → 'revelando'
let respuestas = {};       // { j1: índice de la opción }
let acertantes = [];       // ids, en el orden en que han acertado
let puntos = {};
let terminado = false;
let vivo = 0;              // cambia al empezar y al limpiar: así una carga vieja no hace nada
let cuenta = null;
let el = {};


export default {
  nombre: 'Adivina el opening',
  autor: 'Aaron',
  instrucciones: 'Suena un opening: ¿de qué anime es? Cuanto antes aciertes, más puntos.',
  beber: 'Quien falle, bebe 🍺', // solo sale en modo 🍺 Beber
  jugadores: { min: 1, max: 8 },
  equipos: 'no',
  internet: true, // sin internet, la tele no lo saca

  async empezar(lista, herramientas) {
    ctx = herramientas;
    ctx.musicaDeFondo(false); // aquí la música es la del opening
    jugadores = lista;
    conectados = new Set(jugadores.map((j) => j.id));
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    ronda = 0;
    actual = null;
    terminado = false;
    openings = [];
    const mio = ++vivo;

    dibujarEscena();
    ponerCargando('Buscando openings…');
    ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🎧', texto: '¡Sube el volumen de la tele!' });

    try {
      const elegidos = sinRepetirSaga(barajar(sinSonar())).slice(0, RONDAS + DE_SOBRA);
      const encontrados = await pedirOpenings(elegidos);
      if (mio !== vivo) return; // han salido del juego mientras cargaba
      openings = barajar(encontrados);
    } catch (error) {
      if (mio !== vivo) return;
      console.warn('🎧 No hay openings:', error);
    }
    if (openings.length) prepararRonda();
    else avisarSinMusica();
  },

  alRecibirInput(id, datos) {
    if (fase !== 'sonando' || datos.accion !== 'boton' || respuestas[id] !== undefined) return;
    if (!actual.opciones[datos.indice]) return;
    respuestas[id] = datos.indice;
    if (actual.opciones[datos.indice] === actual.anime) acertantes.push(id);
    ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🎧', texto: `Has dicho:\n${actual.opciones[datos.indice].nombre}` });
    ctx.sonido('tic');
    pintarJugadores();
    mirarSiEstanTodos();
  },

  actualizar() {},

  haTerminado() {
    return terminado;
  },

  puntos() {
    return puntos;
  },

  limpiar() {
    vivo++;
    for (const opening of [actual, ...openings]) opening?.sonido?.unload();
    actual = null;
    openings = [];
    cuenta = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    if (fase !== 'sonando') return;
    pintarJugadores();
    mirarSiEstanTodos();
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase !== 'sonando') return;
    pintarJugadores();
    if (respuestas[id] === undefined) mandarBotones(id);
  },
};


// =============================================================
//  RONDAS
// =============================================================

// Carga la canción siguiente. Cuando empieza a sonar, empieza la ronda (y el tiempo).
function prepararRonda() {
  fase = 'cargando';
  respuestas = {};
  acertantes = [];
  actual?.sonido?.unload();
  actual = openings.shift();
  if (!actual) { // no quedan (han fallado demasiadas)
    if (ronda > 0) terminado = true;
    else avisarSinMusica();
    return;
  }
  actual.opciones = barajar([actual.anime, ...elegirTrampas(actual.anime)]);
  ponerCargando('Preparando la canción…');

  const esta = actual;
  const sigue = () => fase === 'cargando' && actual === esta;
  const cambiar = () => { if (sigue()) prepararRonda(); };
  const sonido = cargarSonido(esta);
  let bloqueado = false;
  sonido.once('play', () => { if (sigue()) empezarRonda(); });
  sonido.once('loaderror', cambiar);
  sonido.on('playerror', () => {
    // El navegador no deja sonar nada hasta que alguien toca la página de la tele
    if (!sigue()) return;
    bloqueado = true;
    ponerCargando('Haz clic en la tele para que suene 🔊');
    document.addEventListener('pointerdown', () => { if (sigue()) sonido.play(); }, { once: true });
  });
  if (sonido.state() === 'loaderror') { cambiar(); return; }
  sonido.play();
  ctx.esperar(MS_CARGA, () => { if (!bloqueado) cambiar(); });
}

// Se usa Howl directamente (y no ctx.sonido) para saber cuándo ha cargado y por dónde va.
// Los botones 🎵 y 🔊 de la tele no lo callan: sin la canción no se puede jugar.
function cargarSonido(opening) {
  opening.sonido ??= new window.Howl({ src: [opening.audio], html5: true, volume: VOLUMEN, preload: true });
  return opening.sonido;
}

function empezarRonda() {
  fase = 'sonando';
  ronda++;
  apuntarSonado(actual.anime);
  el.numero.textContent = `Opening ${ronda} de ${RONDAS}`;
  el.caja.className = 'ao ao-sonando';
  el.titulo.textContent = '¿De qué anime es?';
  el.cancion.textContent = '';
  pintarOpciones();
  pintarJugadores();
  ctx.mensaje('🎧 ¡Escucha!');
  for (const j of jugadores) mandarBotones(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS, revelar);

  // Mientras suena esta, se va cargando la siguiente
  if (ronda < RONDAS && openings[0]) cargarSonido(openings[0]);
}

function mandarBotones(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: '¿De qué anime es?',
    opciones: actual.opciones.map((anime, i) => ({ texto: anime.nombre, color: COLORES[i] })),
  });
}

function mirarSiEstanTodos() {
  if (conectados.size === 0 || ![...conectados].every((id) => respuestas[id] !== undefined)) return;
  cuenta?.parar();
  revelar();
}

function revelar() {
  if (fase !== 'sonando') return;
  fase = 'revelando';
  acertantes.forEach((id, i) => { puntos[id] += PUNTOS_ORDEN[i] ?? 5; });

  el.caja.className = 'ao ao-revelando';
  el.titulo.textContent = actual.anime.nombre;
  el.cancion.textContent = actual.titulo ? `🎵 ${actual.titulo}` : '';
  aparecer(el.titulo);
  pintarRespuestas();
  ctx.sonido('puntos', { volumen: 0.4 });

  const n = acertantes.length;
  const primero = jugadores.find((j) => j.id === acertantes[0]);
  ctx.mensaje(n === 0 ? '😮 ¡No lo ha sacado nadie!' : `⚡ ${primero.nombre}, el más rápido`);

  for (const j of jugadores) {
    const puesto = acertantes.indexOf(j.id);
    const callado = respuestas[j.id] === undefined;
    const fallo = ctx.beber ? '¡Bebes!' : callado ? '¡Más rápido!' : 'Otra vez será';
    ctx.mandarPantalla(j.id, puesto >= 0
      ? { tipo: 'espera', emoji: puesto === 0 ? '⚡' : '✅', texto: `¡Sí! ${puesto + 1}º en acertar\n+${PUNTOS_ORDEN[puesto] ?? 5} puntos` }
      : { tipo: 'espera', emoji: ctx.beber ? '🍺' : '❌', texto: `${callado ? 'No has contestado' : 'No era ese'}. ${fallo}` });
  }

  const { sonido } = actual;
  ctx.esperar(MS_REVELAR - 900, () => sonido.fade(VOLUMEN, 0, 800));
  ctx.esperar(MS_REVELAR, () => {
    if (ronda < RONDAS) prepararRonda();
    else terminado = true;
  });
}

function avisarSinMusica() {
  ponerCargando('No llega la música 😵');
  el.cancion.textContent = 'Este juego necesita internet';
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🔌', texto: 'No llega la música: pasamos al siguiente' });
  ctx.esperar(MS_SIN_INTERNET, () => { terminado = true; });
}


// =============================================================
//  AYUDAS
// =============================================================

// La tele recuerda los animes que ya han sonado, para no repetirlos en la partida
// siguiente. Cuando quedan pocos por sonar, olvida la mitad más antigua.
function leerSonados() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_SONADOS));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function sinSonar() {
  let sonados = leerSonados();
  const quedan = () => ANIMES.filter((a) => !sonados.includes(a.slug));
  if (sinRepetirSaga(quedan()).length < RONDAS + DE_SOBRA) {
    sonados = sonados.slice(Math.ceil(sonados.length / 2));
    localStorage.setItem(CLAVE_SONADOS, JSON.stringify(sonados));
  }
  return quedan();
}

function apuntarSonado(anime) {
  localStorage.setItem(CLAVE_SONADOS, JSON.stringify([...leerSonados(), anime.slug]));
}

function sinRepetirSaga(animes) {
  const vistas = new Set();
  return animes.filter(({ saga }) => !vistas.has(saga) && vistas.add(saga));
}

// Tres animes que no son: del mismo grupo (para que no canten) y de otras sagas
function elegirTrampas(bueno) {
  const parecidos = ANIMES.filter((a) => a.grupo === bueno.grupo && a.saga !== bueno.saga);
  return sinRepetirSaga(barajar(parecidos)).slice(0, 3);
}

function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[k]] = [lista[k], lista[i]];
  }
  return lista;
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  // Solo estructura fija; los nombres se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      .ao { position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 3vw 3vh; display: flex; flex-direction: column; align-items: center;
            gap: 1.6vh; color: var(--tinta); text-align: center; overflow: hidden; }

      /* La pantalla: un disco girando con la música */
      .ao-pantalla { position: relative; flex: 1; min-height: 0; aspect-ratio: 16 / 9; max-width: 94vw; box-sizing: border-box; overflow: hidden;
                     display: grid; place-items: center; border: .9vh solid var(--tinta); border-radius: 3vh; box-shadow: 0 .8vh 0 var(--tinta);
                     background: radial-gradient(circle, #ffe27a, #ff9f43 75%); }
      .ao-disco { position: relative; height: 78%; aspect-ratio: 1; }
      .ao-disco svg { width: 100%; height: 100%; overflow: visible; }
      .ao-sonando .ao-vinilo, .ao-revelando .ao-vinilo { animation: ao-gira 3s linear infinite; }
      .ao-vinilo { transform-origin: 100px 100px; }
      @keyframes ao-gira { to { transform: rotate(360deg); } }
      .ao-barras { position: absolute; inset: auto 3% 6%; height: 62%; display: flex; align-items: flex-end; justify-content: space-between; }
      .ao-barras i { width: 2.6%; height: 100%; border-radius: 99vh; background: #fff; border: .35vh solid var(--tinta); box-sizing: border-box;
                     transform: scaleY(.08); transform-origin: bottom; }
      .ao-barras i:nth-child(n+7):nth-child(-n+18) { visibility: hidden; } /* el hueco del disco */
      :is(.ao-sonando, .ao-revelando) .ao-barras i { animation: ao-barra var(--dura) ease-in-out var(--retraso) infinite alternate; }
      @keyframes ao-barra { from { transform: scaleY(.12); } to { transform: scaleY(var(--tope)); } }
      .ao-nota { display: none; }
      .ao-revelando .ao-nota { display: block; }
      .ao-revelando .ao-pregunta { display: none; }
      .ao-revelando .ao-pantalla { background: radial-gradient(circle, #b6ffc9, #2fc777 75%); }

      /* La barra del tiempo: se vacía sola y va de verde a rojo. Los últimos 5 segundos, late */
      .ao-tiempo { flex: none; width: min(94vw, 80vh); height: 3vh; box-sizing: border-box; overflow: hidden; background: #fff; border: .5vh solid var(--tinta); border-radius: 99vh;
                   box-shadow: 0 .5vh 0 var(--tinta); }
      .ao-tiempo i { display: block; height: 100%; background: #37d67a; border-radius: 99vh; transform-origin: left; }
      .ao-sonando .ao-tiempo { animation: ao-late .5s ease-in-out calc(var(--segundos) * 1s - 5s) 10 alternate; }
      .ao-sonando .ao-tiempo i { animation: ao-vaciar calc(var(--segundos) * 1s) linear forwards; }
      @keyframes ao-vaciar { 0%, 45% { background: #37d67a; } 65% { background: #ffc928; } 80% { background: #ff4d5e; } to { background: #ff4d5e; transform: translateX(-100%); } }
      @keyframes ao-late { to { transform: scale(1.04, 1.18); } }
      .ao-revelando .ao-tiempo { display: none; }

      .ao-titulo { flex: none; font: 400 min(5.4vh, 7vw)/1.1 var(--titulo); color: #fff; -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .ao-revelando .ao-titulo { font-size: min(7vh, 8vw); color: var(--sol); }
      .ao-cancion { flex: none; padding: .3vh 2vh .5vh; font: 900 min(2.8vh, 4vw)/1.2 Nunito, sans-serif; background: #fff; border: .4vh solid var(--tinta); border-radius: 99vh; }
      .ao-cancion:empty { display: none; }

      .ao-opciones { flex: none; width: min(94vw, 150vh); display: grid; grid-template-columns: 1fr 1fr; gap: 1.4vh 1.6vh; }
      .ao-opcion { position: relative; min-height: 7.4vh; box-sizing: border-box; display: flex; align-items: center; gap: 1.2vh; padding: .6vh 1.4vh; color: #fff;
                   background: var(--suyo); border: .5vh solid var(--tinta); border-radius: 2vh; box-shadow: 0 .6vh 0 var(--tinta); font: 400 min(3.5vh, 4.2vw)/1.1 var(--titulo); text-align: left;
                   -webkit-text-stroke: .13em var(--tinta); paint-order: stroke fill; }
      .ao-opcion span { flex: 1; min-width: 0; }
      .ao-caras { display: flex; }
      .ao-caras img { width: 5vh; height: 5vh; margin-left: -1.2vh; box-sizing: border-box; border-radius: 50%; background: #fff; border: .4vh solid var(--tinta); }
      .ao-mala { opacity: .5; filter: grayscale(.7); }
      .ao-buena { background: #1fae5a; animation: ao-buena .5s ease-in-out 3 alternate; }
      @keyframes ao-buena { to { transform: scale(1.04); } }

      .ao-jugadores { flex: none; height: min(7vh, 9.5vw); display: flex; justify-content: center; gap: 1.2vh; }
      .ao-jugadores img { height: 100%; aspect-ratio: 1; box-sizing: border-box; border-radius: 50%; background: #fff; border: .5vh solid var(--suyo); outline: .35vh solid var(--tinta);
                          filter: grayscale(.8); opacity: .6; }
      .ao-jugadores .ao-listo { filter: none; opacity: 1; animation: ao-salto .4s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes ao-salto { from { transform: translateY(-2.5vh) scale(1.2); } }

      .ao-cargando :is(.ao-opciones, .ao-jugadores, .ao-tiempo) { visibility: hidden; }
      .ao-revelando .ao-jugadores { display: none; }
      .ao-credito { position: absolute; right: 1.4vh; bottom: .5vh; font: 800 1.7vh Nunito, sans-serif; color: #fffb; }

      /* Tele en vertical: las opciones, una debajo de otra */
      @media (max-aspect-ratio: 1/1) {
        .ao { justify-content: center; }
        .ao-pantalla { flex: none; width: 94vw; }
        .ao-opciones { grid-template-columns: 1fr; }
      }
    </style>
    <div class="ao ao-cargando">
      <div class="ao-numero fj-pastilla"></div>
      <div class="ao-pantalla">
        <div class="ao-barras"></div>
        <div class="ao-disco">
          <svg viewBox="0 0 200 200" stroke="#152f59" stroke-linecap="round" fill="none">
            <g class="ao-vinilo">
              <circle cx="100" cy="100" r="94" fill="#2b3566" stroke-width="7"/>
              <g stroke="#4a5796" stroke-width="3"><circle cx="100" cy="100" r="78"/><circle cx="100" cy="100" r="64"/><circle cx="100" cy="100" r="50"/></g>
              <path d="M35 66A74 74 0 0 1 66 35M165 134A74 74 0 0 1 134 165" stroke="#fff" stroke-width="7" opacity=".55"/>
              <circle cx="100" cy="100" r="36" fill="#ff5d73" stroke-width="6"/>
              <path class="ao-pregunta" d="M87 91q1-15 14-15t13 13q0 8-8 12-5 3-5 9M101 123v1" stroke="#fff" stroke-width="8"/>
              <g class="ao-nota" stroke="#fff" stroke-width="6" fill="#fff"><path d="M93 114V84l22-6v30" fill="none"/><circle cx="88" cy="114" r="5"/><circle cx="110" cy="108" r="5"/></g>
            </g>
          </svg>
        </div>
      </div>
      <div class="ao-tiempo"><i></i></div>
      <div class="ao-titulo"></div>
      <div class="ao-cancion"></div>
      <div class="ao-opciones"></div>
      <div class="ao-jugadores"></div>
      <div class="ao-credito">Openings: AnimeThemes.moe</div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#7a6bff', '#2f2a94'], dibujos: ['nota', 'estrella'] });
  const buscar = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    caja: buscar('.ao'), numero: buscar('.ao-numero'), titulo: buscar('.ao-titulo'), cancion: buscar('.ao-cancion'),
    opciones: buscar('.ao-opciones'), jugadores: buscar('.ao-jugadores'),
  };
  el.numero.textContent = `${RONDAS} openings`;
  el.caja.style.setProperty('--segundos', SEGUNDOS);

  // Las barras que saltan con la música (de mentira: cada una a su ritmo)
  for (let i = 0; i < 24; i++) {
    const barra = document.createElement('i');
    barra.style.setProperty('--dura', `${0.28 + Math.random() * 0.35}s`);
    barra.style.setProperty('--retraso', `${-Math.random()}s`);
    barra.style.setProperty('--tope', 0.45 + Math.random() * 0.55);
    buscar('.ao-barras').append(barra);
  }
  for (const j of jugadores) el.jugadores.append(avatar(j));
}

function ponerCargando(texto) {
  el.caja.className = 'ao ao-cargando';
  el.titulo.textContent = texto;
  el.cancion.textContent = '';
  if (!el.opciones.children.length) el.opciones.replaceChildren(...COLORES.map(() => crearOpcion(' ')));
  ctx.mensaje('🎧 Preparando la música…');
}

function crearOpcion(texto) {
  const caja = document.createElement('div');
  caja.className = 'ao-opcion';
  const nombre = document.createElement('span');
  nombre.textContent = texto;
  caja.append(nombre);
  return caja;
}

function pintarOpciones() {
  el.opciones.replaceChildren(...actual.opciones.map((anime, i) => {
    const caja = crearOpcion(anime.nombre);
    caja.style.setProperty('--suyo', COLORES[i]);
    aparecer(caja, { desde: 'abajo', retraso: i * 80 });
    return caja;
  }));
}

function pintarJugadores() {
  jugadores.forEach((j, i) => {
    const cara = el.jugadores.children[i];
    cara.classList.toggle('ao-listo', respuestas[j.id] !== undefined);
    cara.hidden = !conectados.has(j.id);
  });
}

// La buena en verde, y en cada una las caras de quienes la han elegido
function pintarRespuestas() {
  actual.opciones.forEach((anime, i) => {
    const caja = el.opciones.children[i];
    caja.classList.add(anime === actual.anime ? 'ao-buena' : 'ao-mala');
    const caras = document.createElement('div');
    caras.className = 'ao-caras';
    caras.append(...jugadores.filter((j) => respuestas[j.id] === i).map(avatar));
    caja.append(caras);
  });
}

function avatar(jugador) {
  const img = document.createElement('img');
  img.src = jugador.avatar;
  img.alt = '';
  img.style.setProperty('--suyo', jugador.color);
  return img;
}
