// =============================================================
//  MÁS ALTO O MÁS BAJO  (juego de beber, individual, por turnos)
//
//  CÓMO SE JUEGA:
//    - En la tele hay una carta boca arriba (del As al Rey).
//    - Por turnos, el jugador al que le toca dice en su móvil si la
//      siguiente carta será MÁS ALTA o MÁS BAJA.
//    - Si acierta, la cadena crece y le toca al siguiente.
//    - Si falla (o sale la misma), bebe tantos sorbos 🍺 como cartas
//      llevaba la cadena (mínimo 1, máximo 5) y la cadena vuelve a 0.
//      ¡Cuanto más larga la cadena, más miedo da fallar!
//
//  PUNTOS: cada acierto da 10 puntos por la longitud de la cadena
//  (el 1º acierto 10, el 2º seguido 20, el 3º 30…).
//
//  Valores: As = 1, J = 11, Q = 12, K = 13.
// =============================================================

import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const SEGUNDOS_TURNO = 10;      // si no elige, elige el juego al azar
const MS_REVELAR = 900;         // lo que tarda la carta en darse la vuelta
const MS_TRAS_TURNO = 2600;     // pausa para ver qué ha pasado
const MAX_SORBOS = 5;

const PALOS = ['♠', '♥', '♦', '♣'];
const NOMBRES = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let orden = [];            // ids en el orden de los turnos
let turno = 0;             // cuántos turnos llevamos
let totalTurnos = 0;
let mazo = [];             // cartas que quedan: { valor, palo }
let carta = null;          // la carta boca arriba
let cadena = 0;            // aciertos seguidos
let puntos = {};
let sorbos = {};           // para enseñar al final quién ha bebido más
let conectados = new Set();
let fase = 'eligiendo';    // 'eligiendo' → 'revelando'
let terminado = false;
let cuenta = null;
let el = {};


export default {
  nombre: 'Más alto o más bajo',
  autor: 'Aaron',
  instrucciones: '¿La siguiente carta será más alta o más baja? Cuanto más larga es la cadena de aciertos, más puntos.',
  beber: 'Si fallas, bebes tantos sorbos 🍺 como cartas llevaba.', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    orden = barajar(jugadores.map((j) => j.id));
    totalTurnos = orden.length * (orden.length <= 4 ? 3 : 2);   // 3 vueltas (2 si sois muchos)
    turno = 0;
    mazo = nuevoMazo();
    carta = mazo.pop();
    cadena = 0;
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    sorbos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    terminado = false;

    dibujarEscena();
    pintarCarta(el.actual, carta);
    empezarTurno();
  },

  alRecibirInput(idJugador, datos) {
    if (fase !== 'eligiendo' || datos.accion !== 'boton') return;
    if (idJugador !== quienJuega()) return;              // solo el que tiene el turno
    if (datos.indice !== 0 && datos.indice !== 1) return;
    cuenta?.parar();
    revelar(datos.indice === 0 ? 'alta' : 'baja');
  },

  actualizar() {},

  haTerminado() {
    return terminado;
  },

  puntos() {
    return puntos;
  },

  limpiar() {
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase === 'eligiendo') enviarPantallas();
  },
};


// =============================================================
//  TURNOS
// =============================================================

function quienJuega() {
  return orden[turno % orden.length];
}

function jugador(id) {
  return jugadores.find((j) => j.id === id);
}

function empezarTurno() {
  // Si el que toca no está, pasamos al siguiente (sin gastar turno de más)
  let saltos = 0;
  while (!conectados.has(quienJuega()) && saltos < orden.length) {
    orden.push(orden.splice(turno % orden.length, 1)[0]);
    saltos++;
  }
  fase = 'eligiendo';
  const j = jugador(quienJuega());
  el.turnoAvatar.src = j.avatar;
  el.turnoAvatar.style.borderColor = j.color;
  el.turnoNombre.textContent = j.nombre;   // textContent: ¡nunca innerHTML con nombres!
  aparecer(el.turno, { desde: 'lado' });
  el.aviso.textContent = '';
  el.aviso.className = 'mab-aviso';
  pintarCarta(el.siguiente, null);
  el.siguiente.classList.remove('mab-girada');
  aparecer(el.siguiente, { desde: 'lado', retraso: 150 });
  el.flecha.textContent = '❔';
  pintarCadena();
  el.ronda.textContent = `Turno ${turno + 1} de ${totalTurnos}`;
  ctx.mensaje(`🃏 Le toca a ${j.nombre}`);
  enviarPantallas();
  // Si no elige a tiempo, elegimos al azar
  cuenta = ctx.cuentaAtras(SEGUNDOS_TURNO, () => revelar(Math.random() < 0.5 ? 'alta' : 'baja'));
}

function enviarPantallas() {
  const idTurno = quienJuega();
  const nombreTurno = jugador(idTurno).nombre;
  for (const j of jugadores) {
    if (j.id === idTurno) {
      ctx.mandarPantalla(j.id, {
        tipo: 'botones',
        titulo: `¿La siguiente será más alta o más baja que ${nombreCarta(carta)}?` + (cadena && ctx.beber ? ` (si fallas: ${sorbosSiFalla()} 🍺)` : ''),
        opciones: [
          { texto: '⬆️ Más alta', color: '#2ec27e' },
          { texto: '⬇️ Más baja', color: '#e63946' },
        ],
      });
    } else {
      ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: '🃏', texto: `Turno de ${nombreTurno}` });
    }
  }
}

function sorbosSiFalla() {
  return Math.min(MAX_SORBOS, Math.max(1, cadena));
}

// Damos la vuelta a la siguiente carta y miramos si ha acertado
function revelar(eleccion) {
  if (fase !== 'eligiendo') return;
  fase = 'revelando';
  const id = quienJuega();
  const j = jugador(id);

  if (mazo.length === 0) mazo = nuevoMazo();
  const nueva = mazo.pop();
  pintarCarta(el.siguiente, nueva);
  el.siguiente.classList.add('mab-girada');
  el.flecha.textContent = eleccion === 'alta' ? '⬆️' : '⬇️';
  aparecer(el.flecha);
  ctx.sonido('tic');

  const acierta = eleccion === 'alta' ? nueva.valor > carta.valor : nueva.valor < carta.valor;

  ctx.esperar(MS_REVELAR, () => {
    if (acierta) {
      cadena++;
      puntos[id] += 10 * cadena;
      el.aviso.textContent = `✅ ¡Bien, ${j.nombre}! Cadena de ${cadena}`;
      el.aviso.classList.add('mab-bien');
      ctx.sonido('puntos');
      ctx.mandarPantalla(id, { tipo: 'espera', emoji: '😎', texto: `¡Acierto! +${10 * cadena}` });
    } else {
      const n = sorbosSiFalla();
      sorbos[id] += n;
      cadena = 0;
      el.aviso.textContent = (ctx.beber ? `🍺 ¡${j.nombre} bebe ${n}!` : `💔 ¡Cadena rota, ${j.nombre}!`) + (nueva.valor === carta.valor ? ' (¡ha salido la misma!)' : '');
      el.aviso.classList.add('mab-mal');
      ctx.sonido('tic', { velocidad: 0.5 });
      ctx.mandarPantalla(id, ctx.beber
        ? { tipo: 'espera', emoji: '🍺'.repeat(n), texto: `¡Bebes ${n}!` }
        : { tipo: 'espera', emoji: '💔', texto: 'Has fallado: la cadena vuelve a 0' });
    }
    pintarCadena();

    ctx.esperar(MS_TRAS_TURNO, () => {
      // La carta nueva pasa a ser la de referencia
      carta = nueva;
      pintarCarta(el.actual, carta);
      aparecer(el.actual);
      turno++;
      if (turno < totalTurnos) empezarTurno();
      else acabar();
    });
  });
}

function acabar() {
  const maximo = Math.max(...Object.values(sorbos));
  const borrachos = jugadores.filter((j) => sorbos[j.id] === maximo);
  if (!ctx.beber) ctx.mensaje('🃏 ¡Fin de las cartas!');
  else ctx.mensaje(maximo > 0 ? `🍺 Quien más ha bebido: ${borrachos.map((j) => j.nombre).join(', ')} (${maximo})` : '😇 ¡Nadie ha bebido!');
  ctx.sonido('fanfarria');
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🃏', texto: '¡Fin de las cartas!' });
  ctx.esperar(3000, () => {
    terminado = true;
  });
}


// =============================================================
//  CARTAS
// =============================================================

function nuevoMazo() {
  const cartas = [];
  for (const palo of PALOS) for (let valor = 1; valor <= 13; valor++) cartas.push({ valor, palo });
  return barajar(cartas);
}

function nombreCarta(c) {
  return (NOMBRES[c.valor] || String(c.valor)) + c.palo;
}

// Pinta una carta en un hueco. Sin carta → boca abajo.
function pintarCarta(hueco, c) {
  const cara = hueco.querySelector('.mab-cara');
  cara.replaceChildren();
  if (!c) return;
  const roja = c.palo === '♥' || c.palo === '♦';
  cara.style.color = roja ? '#e63946' : '#152f59';
  const esquina = document.createElement('div');
  esquina.className = 'mab-esquina';
  esquina.textContent = (NOMBRES[c.valor] || c.valor) + '\n' + c.palo;
  const centro = document.createElement('div');
  centro.className = 'mab-centro';
  centro.textContent = NOMBRES[c.valor] || c.valor;
  const palo = document.createElement('div');
  palo.className = 'mab-palo';
  palo.textContent = c.palo;
  cara.append(esquina, centro, palo);
}

function pintarCadena() {
  if (!ctx.beber) {
    el.cadena.textContent = `${cadena ? '🔥 ' : ''}Cadena: ${cadena}  ·  si acierta: +${10 * (cadena + 1)}`;
    return;
  }
  el.cadena.textContent = cadena ? `🔥 Cadena: ${cadena}  ·  si falla: ${sorbosSiFalla()} 🍺` : 'Cadena: 0  ·  si falla: 1 🍺';
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  // Las dos cartas tienen dos caras: la de delante (.mab-cara) y el dorso
  const hueco = (clase) => `
    <div class="mab-carta ${clase}">
      <div class="mab-dorso"></div>
      <div class="mab-cara"></div>
    </div>`;
  ctx.contenedor.innerHTML = `
    <style>
      .mab-caja { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
                  justify-content: center; gap: 3vh; padding: 10vh 4vw 4vh; box-sizing: border-box; color: var(--tinta, #152f59); }
      .mab-turno { display: flex; align-items: center; gap: 1.5vw; font: 4.5vh var(--titulo, sans-serif);
                  padding: .8vh 3vh .8vh 1vh; background: #fff; border: .5vh solid var(--tinta, #152f59); border-radius: 99vh; box-shadow: 0 .6vh var(--tinta, #152f59); }
      .mab-turno img { animation: mab-saluda 1.2s ease-in-out infinite alternate; }
      @keyframes mab-saluda { from { transform: rotate(-9deg); } to { transform: rotate(9deg); } }
      .mab-turno img { width: 9vh; height: 9vh; border-radius: 50%; border: .7vh solid; background: #fff; }
      .mab-mesa { display: flex; align-items: center; gap: 4vw; }
      .mab-flecha { font-size: 9vh; min-width: 10vh; text-align: center; animation: mab-flota 1.1s ease-in-out infinite alternate; }
      @keyframes mab-flota { from { transform: translateY(-1vh); } to { transform: translateY(1vh); } }
      /* La carta tapada tiembla un poco: ¡a ver qué sale! */
      .mab-siguiente:not(.mab-girada) { animation: mab-intriga 2.2s ease-in-out infinite; }
      @keyframes mab-intriga { 0%, 60%, 100% { transform: none; } 70%, 86% { transform: rotate(-3deg) translateY(-1vh); } 78%, 94% { transform: rotate(3deg) translateY(-1vh); } }
      .mab-carta { position: relative; width: 26vh; height: 37vh; perspective: 100vh; }
      .mab-carta > div { position: absolute; inset: 0; border-radius: 2.5vh; border: .6vh solid var(--tinta, #152f59);
                  box-shadow: 0 .9vh var(--tinta, #152f59); backface-visibility: hidden; transition: transform .8s cubic-bezier(.4, 1.4, .5, 1); }
      .mab-cara { background: #fff; }
      .mab-dorso { background: repeating-linear-gradient(45deg, #195ce2 0 2vh, #3d7bff 2vh 4vh); }
      .mab-actual .mab-dorso { display: none; }
      .mab-siguiente .mab-cara { transform: rotateY(180deg); }
      .mab-siguiente.mab-girada .mab-cara { transform: rotateY(0); }
      .mab-siguiente.mab-girada .mab-dorso { transform: rotateY(-180deg); }
      .mab-esquina { position: absolute; top: 1.5vh; left: 1.8vh; font: 3.6vh/1 var(--titulo, sans-serif); white-space: pre; text-align: center; }
      .mab-centro { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: 15vh var(--titulo, sans-serif); }
      .mab-palo { position: absolute; bottom: 1.5vh; right: 2vh; font-size: 6vh; }
      .mab-cadena { font: 3.4vh var(--titulo, sans-serif); background: #fff; padding: 1vh 2.5vw; border-radius: 99px;
                  border: .45vh solid var(--tinta, #152f59); }
      .mab-aviso { font: 5vh var(--titulo, sans-serif); min-height: 6vh; opacity: 0; transform: scale(.6);
                  transition: opacity .25s, transform .3s cubic-bezier(.3, 1.6, .5, 1); color: #fff;
                  -webkit-text-stroke: .25vh var(--tinta, #152f59); paint-order: stroke; text-shadow: 0 .5vh var(--tinta, #152f59); }
      .mab-aviso.mab-bien, .mab-aviso.mab-mal { opacity: 1; transform: scale(1); }
      .mab-aviso.mab-bien { color: #9dffb0; }
      .mab-aviso.mab-mal { color: #ffd166; }

      /* Tele en vertical */
      @media (max-aspect-ratio: 1/1) {
        .mab-carta { width: 32vw; height: 45vw; }
        .mab-flecha { font-size: 12vw; min-width: 14vw; }
        .mab-centro { font-size: 18vw; }
        .mab-aviso { font-size: min(4vh, 6.4vw); text-align: center; }
        .mab-cadena { font-size: min(3vh, 5vw); }
      }
    </style>
    <div class="mab-caja">
      <div class="mab-ronda fj-pastilla"></div>
      <div class="mab-turno"><img alt=""><span></span></div>
      <div class="mab-mesa">
        ${hueco('mab-actual')}
        <div class="mab-flecha">❔</div>
        ${hueco('mab-siguiente')}
      </div>
      <div class="mab-cadena"></div>
      <div class="mab-aviso"></div>
    </div>
  `;
  el.ronda = ctx.contenedor.querySelector('.mab-ronda');
  el.turno = ctx.contenedor.querySelector('.mab-turno');
  ponerFondo(ctx.contenedor, { colores: ['#5fe0a0', '#128a5a'], dibujos: ['pica', 'corazon', 'trebol', 'rombo'] });
  el.turnoAvatar = ctx.contenedor.querySelector('.mab-turno img');
  el.turnoNombre = ctx.contenedor.querySelector('.mab-turno span');
  el.actual = ctx.contenedor.querySelector('.mab-actual');
  el.siguiente = ctx.contenedor.querySelector('.mab-siguiente');
  el.flecha = ctx.contenedor.querySelector('.mab-flecha');
  el.cadena = ctx.contenedor.querySelector('.mab-cadena');
  el.aviso = ctx.contenedor.querySelector('.mab-aviso');
}

// Desordena una lista (algoritmo de Fisher-Yates)
function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
