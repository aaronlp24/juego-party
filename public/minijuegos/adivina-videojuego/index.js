// =============================================================
//  ADIVINA EL VIDEOJUEGO  (individual, necesita internet)
//
//  CÓMO SE JUEGA:
//    - En la tele sale una captura de un videojuego, muy censurada.
//    - La censura se va quitando poco a poco.
//    - En el móvil salen 4 videojuegos: hay que tocar el bueno.
//
//  PUNTOS: cuanto antes aciertas, más: de 20 (al principio) a 5 (al final).
//
//  La lista está en videojuegos.js: ¡añadid los vuestros!
//  Ahí pone también de dónde salen las imágenes.
// =============================================================

import { VIDEOJUEGOS } from './videojuegos.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const RONDAS = 6;               // videojuegos por partida
const DE_SOBRA = 4;             // se preparan unos cuantos más, por si alguna imagen falla
const SEGUNDOS = 20;            // tiempo para contestar
const MS_REVELAR = 5500;        // cuánto se ve la respuesta
const MS_CARGA = 8000;          // si una imagen tarda más en cargar, se cambia por otra
const MS_SIN_INTERNET = 5000;   // cuánto se ve el aviso si no hay imágenes
const CLAVE_VISTOS = 'videojuegos-vistos'; // dónde los recuerda la tele (localStorage)
const PUNTOS_MAX = 20;
const PUNTOS_MIN = 5;
const COLORES = ['#d9365f', '#2563d8', '#b8640a', '#0b8f72']; // A, B, C y D

// La censura: cuántos cuadros tiene la imagen a lo ancho en cada paso. Con pocos no se
// ve nada. Los pasos se reparten en la primera parte del tiempo (PARTE_CENSURADA) y
// después la imagen se queda limpia.
const CUADROS = [6, 8, 11, 15, 20, 27, 36, 50, 75];
const PARTE_CENSURADA = 0.88;
const SIN_CENSURA = CUADROS.length;

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let pendientes = [];       // los videojuegos que quedan por salir
let actual = null;         // { juego, foto, opciones }
let ronda = 0;
let fase = 'cargando';     // 'cargando' → 'adivinando' → 'revelando'
let inicio = 0;            // cuándo ha empezado la ronda (en milisegundos)
let paso = 0;              // por qué paso va la censura
let respuestas = {};       // { j1: { indice, puntos } }
let puntos = {};
let terminado = false;
let vivo = 0;              // cambia al empezar y al limpiar: así una carga vieja no hace nada
let cuenta = null;
let el = {};


export default {
  nombre: 'Adivina el videojuego',
  autor: 'Aaron',
  instrucciones: 'La imagen está censurada y se va aclarando: ¿qué videojuego es? Cuanto antes aciertes, más puntos.',
  beber: 'Quien falle, bebe 🍺', // solo sale en modo 🍺 Beber
  jugadores: { min: 1, max: 8 },
  equipos: 'no',
  internet: true, // sin internet, la tele no lo saca

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    conectados = new Set(jugadores.map((j) => j.id));
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    ronda = 0;
    actual = null;
    terminado = false;
    vivo++;
    pendientes = sinRepetirSaga(barajar(sinVer())).slice(0, RONDAS + DE_SOBRA).map((juego) => ({ juego }));

    dibujarEscena();
    ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🎮', texto: '¡Mira la tele!' });
    prepararRonda();
  },

  alRecibirInput(id, datos) {
    if (fase !== 'adivinando' || datos.accion !== 'boton' || respuestas[id]) return;
    const elegido = actual.opciones[datos.indice];
    if (!elegido) return;
    respuestas[id] = { indice: datos.indice, puntos: elegido === actual.juego ? puntosAhora() : 0 };
    ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🎮', texto: `Has dicho:\n${elegido.nombre}` });
    ctx.sonido('tic');
    pintarJugadores();
    mirarSiEstanTodos();
  },

  // Va quitando la censura y bajando los puntos
  actualizar() {
    if (fase !== 'adivinando') return;
    const toca = Math.min(SIN_CENSURA, Math.floor((gastado() / PARTE_CENSURADA) * CUADROS.length));
    if (toca > paso) pintarFoto(toca);
    el.vale.textContent = `+${puntosAhora()}`;
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    return puntos;
  },

  limpiar() {
    vivo++;
    actual = null;
    pendientes = [];
    cuenta = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    if (fase !== 'adivinando') return;
    pintarJugadores();
    mirarSiEstanTodos();
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase !== 'adivinando') return;
    pintarJugadores();
    if (!respuestas[id]) mandarBotones(id);
  },
};


// =============================================================
//  RONDAS
// =============================================================

// Carga la imagen siguiente. Cuando está lista, empieza la ronda (y el tiempo).
async function prepararRonda() {
  const mio = vivo;
  fase = 'cargando';
  respuestas = {};
  ponerCargando('Buscando un videojuego…');

  while (pendientes.length) {
    const siguiente = pendientes.shift();
    const foto = await cargarFoto(siguiente);
    if (mio !== vivo) return; // han salido del juego mientras cargaba
    if (!foto) continue;      // esta ha fallado: a por otra
    actual = { ...siguiente, foto, opciones: barajar([siguiente.juego, ...elegirTrampas(siguiente.juego)]) };
    empezarRonda();
    return;
  }
  // No quedan: han fallado demasiadas imágenes
  if (ronda > 0) terminado = true;
  else avisarSinFotos();
}

// Da la imagen ya cargada, o null si no llega. Si se pide dos veces, solo se baja una.
function cargarFoto(pendiente) {
  pendiente.carga ??= new Promise((listo) => {
    const img = new Image();
    img.onload = () => listo(img);
    img.onerror = () => listo(null);
    img.src = pendiente.juego.imagen;
    setTimeout(() => listo(null), MS_CARGA);
  });
  return pendiente.carga;
}

function empezarRonda() {
  fase = 'adivinando';
  ronda++;
  inicio = performance.now();
  apuntarVisto(actual.juego);
  el.numero.textContent = `Videojuego ${ronda} de ${RONDAS}`;
  el.caja.className = 'av av-adivinando';
  el.consola.textContent = '';
  pintarFoto(0);
  pintarOpciones();
  pintarJugadores();
  ctx.mensaje('👀 ¿Cuál es?');
  for (const j of jugadores) mandarBotones(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS, revelar);

  // Mientras adivinan esta, se va cargando la siguiente
  if (ronda < RONDAS && pendientes[0]) cargarFoto(pendientes[0]);
}

function mandarBotones(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: '¿Qué videojuego es?',
    opciones: actual.opciones.map((juego, i) => ({ texto: juego.nombre, color: COLORES[i] })),
  });
}

// Qué parte del tiempo ha pasado ya: de 0 a 1. Se mira el reloj (y no se suma dt)
// para ir igual que la cuenta atrás aunque el PC vaya lento.
function gastado() {
  return Math.min(1, (performance.now() - inicio) / (SEGUNDOS * 1000));
}

// Lo que vale acertar en este momento
function puntosAhora() {
  return Math.round(PUNTOS_MAX - (PUNTOS_MAX - PUNTOS_MIN) * gastado());
}

function mirarSiEstanTodos() {
  if (conectados.size === 0 || ![...conectados].every((id) => respuestas[id])) return;
  cuenta?.parar();
  revelar();
}

function revelar() {
  if (fase !== 'adivinando') return;
  fase = 'revelando';
  for (const [id, respuesta] of Object.entries(respuestas)) puntos[id] += respuesta.puntos;

  el.caja.className = 'av av-revelando';
  el.titulo.textContent = actual.juego.nombre;
  el.consola.textContent = `🎮 ${actual.juego.consola}`;
  pintarFoto(SIN_CENSURA);
  aparecer(el.titulo);
  pintarRespuestas();
  ctx.sonido('puntos', { volumen: 0.4 });

  // El más rápido: el primero que ha acertado (las respuestas se guardan por orden de llegada)
  const primero = jugadores.find((j) => j.id === Object.keys(respuestas).find((id) => respuestas[id].puntos));
  ctx.mensaje(primero ? `⚡ ${primero.nombre}, el más rápido` : '😮 ¡No lo ha sacado nadie!');

  for (const j of jugadores) {
    const respuesta = respuestas[j.id];
    const fallo = ctx.beber ? '¡Bebes!' : respuesta ? 'Otra vez será' : '¡Más rápido!';
    ctx.mandarPantalla(j.id, respuesta?.puntos
      ? { tipo: 'espera', emoji: j === primero ? '⚡' : '✅', texto: `¡Sí! Era ese\n+${respuesta.puntos} puntos` }
      : { tipo: 'espera', emoji: ctx.beber ? '🍺' : '❌', texto: `${respuesta ? 'No era ese' : 'No has contestado'}. ${fallo}` });
  }

  ctx.esperar(MS_REVELAR, () => {
    if (ronda < RONDAS) prepararRonda();
    else terminado = true;
  });
}

function avisarSinFotos() {
  ponerCargando('No llegan las imágenes 😵');
  el.consola.textContent = 'Este juego necesita internet';
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🔌', texto: 'No llegan las imágenes: pasamos al siguiente' });
  ctx.esperar(MS_SIN_INTERNET, () => { terminado = true; });
}


// =============================================================
//  AYUDAS
// =============================================================

// La tele recuerda los videojuegos que ya han salido, para no repetirlos en la partida
// siguiente. Cuando quedan pocos, olvida la mitad más antigua.
function leerVistos() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_VISTOS));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function sinVer() {
  let vistos = leerVistos();
  const quedan = () => VIDEOJUEGOS.filter((v) => !vistos.includes(v.nombre));
  if (sinRepetirSaga(quedan()).length < RONDAS + DE_SOBRA) {
    vistos = vistos.slice(Math.ceil(vistos.length / 2));
    localStorage.setItem(CLAVE_VISTOS, JSON.stringify(vistos));
  }
  return quedan();
}

function apuntarVisto(juego) {
  localStorage.setItem(CLAVE_VISTOS, JSON.stringify([...leerVistos(), juego.nombre]));
}

function sinRepetirSaga(juegos) {
  const vistas = new Set();
  return juegos.filter(({ saga }) => !vistas.has(saga) && vistas.add(saga));
}

// Tres que no son: del mismo grupo, de otras sagas y de una época parecida
// (si no, se notaría por los gráficos cuál es el bueno)
function elegirTrampas(bueno) {
  const lejos = (v) => Math.max(1, Math.abs(v.epoca - bueno.epoca)); // la misma época y la de al lado, igual de bien
  const parecidos = VIDEOJUEGOS.filter((v) => v.grupo === bueno.grupo && v.saga !== bueno.saga);
  return sinRepetirSaga(barajar(parecidos).sort((a, b) => lejos(a) - lejos(b))).slice(0, 3);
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
      .av { position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 3vw 3vh; display: flex; flex-direction: column; align-items: center;
            gap: 1.6vh; color: var(--tinta); text-align: center; overflow: hidden; }

      /* La pantalla: detrás, la misma imagen muy censurada; delante, la buena */
      .av-pantalla { position: relative; flex: 1; min-height: 0; aspect-ratio: 16 / 9; max-width: 94vw; box-sizing: border-box; overflow: hidden; container-type: size;
                     display: grid; grid-template: 100% / 100%; place-items: center; border: .9vh solid var(--tinta); border-radius: 3vh; box-shadow: 0 .8vh 0 var(--tinta); background: #26305c; }
      .av-pantalla canvas { grid-area: 1 / 1; image-rendering: pixelated; }
      .av-detras { width: 100%; height: 100%; opacity: .45; }
      .av-foto { position: relative; width: min(100cqw, 100cqh * var(--forma)); aspect-ratio: var(--forma); }
      .av-foto.av-suave { image-rendering: auto; }
      .av-mando { grid-area: 1 / 1; display: none; height: 56%; animation: av-flota 1.1s ease-in-out infinite alternate; }
      @keyframes av-flota { from { transform: translateY(6%) rotate(-5deg); } to { transform: translateY(-6%) rotate(5deg); } }
      .av-cargando .av-pantalla canvas { display: none; }
      .av-cargando .av-mando { display: block; }

      /* La barra del tiempo: se vacía sola y va de verde a rojo. Al lado, lo que vale acertar ahora */
      .av-marcador { flex: none; width: min(94vw, 90vh); display: flex; align-items: center; gap: 1.4vh; }
      .av-tiempo { flex: 1; height: 3vh; box-sizing: border-box; overflow: hidden; background: #fff; border: .5vh solid var(--tinta); border-radius: 99vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .av-tiempo i { display: block; height: 100%; background: #37d67a; border-radius: 99vh; }
      .av-vale { min-width: 8.5vh; box-sizing: border-box; padding: .2vh 1.2vh .4vh; font: 400 3.4vh/1.2 var(--titulo); background: var(--sol); border: .5vh solid var(--tinta); border-radius: 99vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .av-adivinando .av-tiempo { animation: av-late .5s ease-in-out calc(var(--segundos) * 1s - 5s) 10 alternate; }
      .av-adivinando .av-tiempo i { animation: av-vaciar calc(var(--segundos) * 1s) linear forwards; }
      @keyframes av-vaciar { 0%, 45% { background: #37d67a; } 65% { background: #ffc928; } 80% { background: #ff4d5e; } to { background: #ff4d5e; transform: translateX(-100%); } }
      @keyframes av-late { to { transform: scale(1.03, 1.18); } }
      .av-revelando .av-marcador { display: none; }

      .av-titulo { flex: none; font: 400 min(5.4vh, 7vw)/1.1 var(--titulo); color: #fff; -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .av-adivinando .av-titulo { display: none; } /* así la imagen es más grande */
      .av-revelando .av-titulo { font-size: min(7vh, 8vw); color: var(--sol); }
      .av-consola { flex: none; padding: .3vh 2vh .5vh; font: 900 min(2.8vh, 4vw)/1.2 Nunito, sans-serif; background: #fff; border: .4vh solid var(--tinta); border-radius: 99vh; }
      .av-consola:empty { display: none; }

      .av-opciones { flex: none; width: min(94vw, 150vh); display: grid; grid-template-columns: 1fr 1fr; gap: 1.4vh 1.6vh; }
      .av-opcion { position: relative; min-height: 6.6vh; box-sizing: border-box; display: flex; align-items: center; gap: 1.2vh; padding: .6vh 1.4vh; color: #fff;
                   background: var(--suyo); border: .5vh solid var(--tinta); border-radius: 2vh; box-shadow: 0 .6vh 0 var(--tinta); font: 400 min(3.5vh, 4.2vw)/1.1 var(--titulo); text-align: left;
                   -webkit-text-stroke: .13em var(--tinta); paint-order: stroke fill; }
      .av-opcion span { flex: 1; min-width: 0; }
      .av-caras { display: flex; }
      .av-caras img { width: 5vh; height: 5vh; margin-left: -1.2vh; box-sizing: border-box; border-radius: 50%; background: #fff; border: .4vh solid var(--tinta); }
      .av-mala { opacity: .5; filter: grayscale(.7); }
      .av-buena { background: #1fae5a; animation: av-buena .5s ease-in-out 3 alternate; }
      @keyframes av-buena { to { transform: scale(1.04); } }

      .av-jugadores { flex: none; height: min(7vh, 9.5vw); display: flex; justify-content: center; gap: 1.2vh; }
      .av-jugadores img { height: 100%; aspect-ratio: 1; box-sizing: border-box; border-radius: 50%; background: #fff; border: .5vh solid var(--suyo); outline: .35vh solid var(--tinta);
                          filter: grayscale(.8); opacity: .6; }
      .av-jugadores .av-listo { filter: none; opacity: 1; animation: av-salto .4s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes av-salto { from { transform: translateY(-2.5vh) scale(1.2); } }

      .av-cargando :is(.av-opciones, .av-jugadores, .av-marcador) { visibility: hidden; }
      .av-revelando .av-jugadores { display: none; }
      .av-credito { position: absolute; right: 1.4vh; bottom: .5vh; font: 800 1.7vh Nunito, sans-serif; color: #fffb; }

      /* Tele en vertical: las opciones, una debajo de otra */
      @media (max-aspect-ratio: 1/1) {
        .av { justify-content: center; }
        .av-pantalla { flex: none; width: 94vw; }
        .av-opciones { grid-template-columns: 1fr; }
      }
    </style>
    <div class="av av-cargando">
      <div class="av-numero fj-pastilla"></div>
      <div class="av-pantalla">
        <canvas class="av-detras"></canvas>
        <canvas class="av-foto"></canvas>
        <svg class="av-mando" viewBox="0 0 128 92" stroke="#152f59" stroke-width="5" stroke-linejoin="round">
          <path d="M42 22h44q24 0 26 32 1 23-13 23-9 0-17-15H46q-8 15-17 15-14 0-13-23 2-32 26-32z" fill="#fff"/>
          <path d="M39 32h9v8h8v9h-8v8h-9v-8h-8v-9h8z" fill="#ffda38" stroke-width="4"/>
          <circle cx="80" cy="49" r="6.5" fill="#3b82f6" stroke-width="4"/><circle cx="93" cy="38" r="6.5" fill="#2fc777" stroke-width="4"/>
        </svg>
      </div>
      <div class="av-marcador"><div class="av-tiempo"><i></i></div><div class="av-vale"></div></div>
      <div class="av-titulo"></div>
      <div class="av-consola"></div>
      <div class="av-opciones"></div>
      <div class="av-jugadores"></div>
      <div class="av-credito">Imágenes: libretro-thumbnails (RetroArch)</div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#ff5b6e', '#8e1230'], dibujos: ['mando', 'estrella'] });
  const buscar = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    caja: buscar('.av'), numero: buscar('.av-numero'), titulo: buscar('.av-titulo'), consola: buscar('.av-consola'), vale: buscar('.av-vale'),
    foto: buscar('.av-foto'), detras: buscar('.av-detras'), opciones: buscar('.av-opciones'), jugadores: buscar('.av-jugadores'),
  };
  el.numero.textContent = `${RONDAS} videojuegos`;
  el.caja.style.setProperty('--segundos', SEGUNDOS);
  for (const j of jugadores) el.jugadores.append(avatar(j));
}

// Pinta la imagen con la censura de ese paso. El truco: dibujarla en un canvas de
// pocos puntos y dejar que el CSS lo agrande sin suavizar. Cada punto es un cuadro.
function pintarFoto(nuevoPaso) {
  paso = nuevoPaso;
  const { foto } = actual;
  const forma = foto.naturalWidth / foto.naturalHeight;
  const limpia = paso >= SIN_CENSURA;
  // En las imágenes altas (las de dos pantallas) los cuadros se cuentan a lo alto
  const cuadros = CUADROS[paso] * Math.min(1, forma);
  const ancho = limpia ? foto.naturalWidth : Math.max(3, Math.round(cuadros));
  const alto = limpia ? foto.naturalHeight : Math.max(3, Math.round(cuadros / forma));

  if (paso === 0) {
    el.foto.style.setProperty('--forma', forma);
    dibujarPequena(el.detras, foto, 8, 5);
  }
  dibujarPequena(el.foto, foto, ancho, alto);
  // Las consolas antiguas quedan mejor con sus píxeles; las modernas, suavizadas
  el.foto.classList.toggle('av-suave', limpia && foto.naturalWidth > 320);
}

function dibujarPequena(lienzo, foto, ancho, alto) {
  lienzo.width = ancho;
  lienzo.height = alto;
  const pincel = lienzo.getContext('2d');
  pincel.imageSmoothingQuality = 'high'; // cada cuadro, la media de lo que tapa
  pincel.drawImage(foto, 0, 0, ancho, alto);
}

function ponerCargando(texto) {
  el.caja.className = 'av av-cargando';
  el.titulo.textContent = texto;
  el.consola.textContent = '';
  if (!el.opciones.children.length) el.opciones.replaceChildren(...COLORES.map(() => crearOpcion(' ')));
  ctx.mensaje('🎮 Preparando la imagen…');
}

function crearOpcion(texto) {
  const caja = document.createElement('div');
  caja.className = 'av-opcion';
  const nombre = document.createElement('span');
  nombre.textContent = texto;
  caja.append(nombre);
  return caja;
}

function pintarOpciones() {
  el.opciones.replaceChildren(...actual.opciones.map((juego, i) => {
    const caja = crearOpcion(juego.nombre);
    caja.style.setProperty('--suyo', COLORES[i]);
    aparecer(caja, { desde: 'abajo', retraso: i * 80 });
    return caja;
  }));
}

function pintarJugadores() {
  jugadores.forEach((j, i) => {
    const cara = el.jugadores.children[i];
    cara.classList.toggle('av-listo', Boolean(respuestas[j.id]));
    cara.hidden = !conectados.has(j.id);
  });
}

// La buena en verde, y en cada una las caras de quienes la han elegido
function pintarRespuestas() {
  actual.opciones.forEach((juego, i) => {
    const caja = el.opciones.children[i];
    caja.classList.add(juego === actual.juego ? 'av-buena' : 'av-mala');
    const caras = document.createElement('div');
    caras.className = 'av-caras';
    caras.append(...jugadores.filter((j) => respuestas[j.id]?.indice === i).map(avatar));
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
