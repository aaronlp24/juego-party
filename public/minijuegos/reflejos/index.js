// =============================================================
//  REFLEJOS  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - En la tele hay un botón con cara y todo está en ROJO: "Espera…".
//    - En un momento al azar se pone VERDE: "¡YA!". El primero que
//      pulse el botón de su móvil gana la ronda.
//    - Si pulsas ANTES de que se ponga verde, te has adelantado:
//      bebes 2 🍺🍺. A veces la tele hace trampa y se pone amarilla…
//      ¡no piques!
//    - El más lento de la ronda bebe 1 🍺 (y quien no pulsa, también).
//
//  PUNTOS POR RONDA: 30 el más rápido, 20 el segundo y 10 el tercero.
//
//  OJO: el tiempo se mide cuando el toque llega a la tele, así que
//  incluye lo que tarda el WiFi. Es igual para todos (más o menos).
// =============================================================

import { ponerFondo, cambiarColores, aparecer } from '../../comun/fondo-juego.js';

const RONDAS = 5;
const ESPERA_MIN = 2;           // segundos mínimos en rojo
const ESPERA_MAX = 5.5;         // segundos máximos en rojo
const PROB_TRAMPA = 0.35;       // probabilidad de que se ponga amarillo antes
const MS_TRAS_VERDE = 2500;     // tiempo para pulsar después del verde
const MS_RESULTADO = 5000;      // cuánto se enseña el resultado
const PUNTOS_PUESTO = [30, 20, 10];

// Los colores del fondo en cada momento: ¡cambia la pantalla entera!
const FONDOS = {
  rojo: ['#ff7b7b', '#d62f45'],
  amarillo: ['#ffe780', '#ffb300'],
  verde: ['#8dffa8', '#1fb873'],
  resultado: ['#7f9bff', '#4a5fe0'],
};

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let ronda = 0;
let estado = 'rojo';       // 'rojo' → (a veces 'amarillo') → 'verde' → 'resultado'
let momentoVerde = 0;      // performance.now() cuando se pone verde
let tiempos = {};          // { j1: 312 } milisegundos tras el verde
let adelantados = new Set();
let puntos = {};
let conectados = new Set();
let ganadores = [];        // quién ha ganado cada ronda (null = nadie)
let terminado = false;
let el = {};


export default {
  nombre: 'Reflejos',
  autor: 'Aaron',
  instrucciones: '¡Pulsa cuando la tele se ponga VERDE! Si te adelantas, te quedas fuera de la ronda.',
  beber: 'Adelantarse son 2 sorbos 🍺🍺 y ser el más lento, 1 🍺.', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    ronda = 0;
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    ganadores = [];
    terminado = false;

    dibujarEscena();
    empezarRonda();
  },

  alRecibirInput(idJugador, datos) {
    if (datos.accion !== 'boton') return;
    if (tiempos[idJugador] !== undefined || adelantados.has(idJugador)) return;

    if (estado === 'rojo' || estado === 'amarillo') {
      // ¡Se ha adelantado!
      adelantados.add(idJugador);
      ctx.mandarPantalla(idJugador, ctx.beber
        ? { tipo: 'espera', emoji: '🍺🍺', texto: '¡Te has adelantado! Bebes 2' }
        : { tipo: 'espera', emoji: '💥', texto: '¡Te has adelantado! Fuera esta ronda' });
      ctx.sonido('tic', { velocidad: 0.5 });
      pintarJugadores();
    } else if (estado === 'verde') {
      tiempos[idJugador] = Math.round(performance.now() - momentoVerde);
      ctx.mandarPantalla(idJugador, { tipo: 'espera', emoji: '⚡', texto: `${tiempos[idJugador]} ms` });
      ctx.sonido('tic');
      pintarJugadores();
      // ¿Ya han pulsado todos los que podían?
      const quedan = [...conectados].filter((id) => tiempos[id] === undefined && !adelantados.has(id));
      if (quedan.length === 0) ensenarResultado();
    }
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
    pintarJugadores();
  },
  alVolverJugador(id) {
    conectados.add(id);
    pintarJugadores();
  },
};


// =============================================================
//  RONDAS
// =============================================================

function empezarRonda() {
  estado = 'rojo';
  tiempos = {};
  adelantados = new Set();
  el.resultado.hidden = true;
  el.espera.hidden = false;
  ponerColor('rojo', 'Espera…');
  pintarRondas();
  pintarJugadores();
  aparecer(el.boton);
  ctx.mensaje('✋ Atentos… ¡no pulséis todavía!');

  // El botón ya está en el móvil desde el principio (si no, sabrías cuándo pulsar)
  ctx.mandarPantalla('todos', {
    tipo: 'botones',
    titulo: '¡Pulsa cuando la tele se ponga VERDE!',
    opciones: [{ texto: '⚡ ¡YA!', color: '#2ec4b6' }],
  });

  const espera = (ESPERA_MIN + Math.random() * (ESPERA_MAX - ESPERA_MIN)) * 1000;

  // A veces: trampa amarilla un poco antes del verde
  if (Math.random() < PROB_TRAMPA) {
    const cuando = espera * (0.4 + Math.random() * 0.3);
    ctx.esperar(cuando, () => {
      if (estado !== 'rojo') return;
      estado = 'amarillo';
      ponerColor('amarillo', '¿…?');
      ctx.esperar(700, () => {
        if (estado !== 'amarillo') return;
        estado = 'rojo';
        ponerColor('rojo', 'Espera…');
      });
    });
  }

  ctx.esperar(espera, () => {
    estado = 'verde';
    momentoVerde = performance.now();
    ponerColor('verde', '¡YA!');
    ctx.mensaje('⚡ ¡Pulsad!');
    ctx.sonido('go');
    ctx.esperar(MS_TRAS_VERDE, ensenarResultado);
  });
}

function ensenarResultado() {
  if (estado === 'resultado') return;
  estado = 'resultado';

  // Ordenamos a los que han pulsado bien, del más rápido al más lento
  const rapidos = jugadores.filter((j) => tiempos[j.id] !== undefined).sort((a, b) => tiempos[a.id] - tiempos[b.id]);
  rapidos.forEach((j, i) => { puntos[j.id] += PUNTOS_PUESTO[i] ?? 0; });

  // Quién bebe: adelantados (2), los que no han pulsado (1) y el más lento (1)
  const sorbos = {};
  for (const id of adelantados) sorbos[id] = 2;
  const sinPulsar = jugadores.filter((j) => conectados.has(j.id) && tiempos[j.id] === undefined && !adelantados.has(j.id));
  for (const j of sinPulsar) sorbos[j.id] = 1;
  if (sinPulsar.length === 0 && rapidos.length > 1) sorbos[rapidos[rapidos.length - 1].id] = 1;
  if (!ctx.beber) for (const id in sorbos) delete sorbos[id]; // en modo 🎉 Normal no bebe nadie

  ganadores.push(rapidos[0] ?? null);
  pintarRondas();
  ctx.mensaje('🏁 ¡Resultado!');
  ctx.sonido('puntos');

  pintarResultado(rapidos, sorbos);

  for (const j of jugadores) {
    if (!ctx.beber) {
      const puesto = rapidos.indexOf(j);
      ctx.mandarPantalla(j.id, {
        tipo: 'espera',
        emoji: ['🥇', '🥈', '🥉'][puesto] || (puesto > 0 ? '⚡' : '💥'),
        texto: puesto >= 0 ? `${tiempos[j.id]} ms: ${puesto + 1}º` : adelantados.has(j.id) ? '¡Te has adelantado!' : 'No has pulsado',
      });
      continue;
    }
    const n = sorbos[j.id] || 0;
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: n ? '🍺'.repeat(n) : '😎',
      texto: n ? `¡Bebes ${n}!` : tiempos[j.id] !== undefined ? `${tiempos[j.id]} ms. Te libras` : 'Te libras',
    });
  }

  ctx.esperar(MS_RESULTADO, () => {
    ronda++;
    if (ronda < RONDAS) empezarRonda();
    else terminado = true;
  });
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  // Solo estructura fija; los nombres se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      .rf-caja { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; gap: 2vh;
                 padding: 10vh 3vw 4vh; box-sizing: border-box; overflow: hidden; color: var(--tinta); }
      .rf-caja [hidden] { display: none !important; }

      /* Las rondas: una bolita por ronda, con la cara de quien la ha ganado */
      .rf-rondas { display: flex; align-items: center; gap: 1vh; }
      .rf-bolita { width: 4.4vh; height: 4.4vh; box-sizing: border-box; display: grid; place-items: center; overflow: hidden; border-radius: 50%;
                   border: .45vh solid var(--tinta); background: #fff8; font-size: 2.4vh; }
      .rf-bolita img { width: 100%; height: 100%; }
      .rf-bolita.rf-ahora { background: #fff; animation: latir .8s ease-in-out infinite; }

      /* Mientras se espera: el botón con cara, el texto y los jugadores */
      .rf-espera { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; }
      .rf-boton { height: min(46vh, 80vw); aspect-ratio: 300 / 270; }
      .rf-boton .rf-cupula { fill: var(--color); }  /* sin transición: el verde tiene que salir de golpe */
      .rf-boton .rf-movil { transform-origin: 150px 200px; }
      .rf-cara { display: none; }
      .rf-rojo { --color: #ff4f5e; }
      .rf-amarillo { --color: #ffd21f; }
      .rf-verde { --color: #35d97c; }
      .rf-rojo .rf-cara-rojo, .rf-amarillo .rf-cara-amarillo, .rf-verde .rf-cara-verde { display: block; }
      .rf-rojo .rf-movil { animation: rf-tension 1.4s ease-in-out infinite; }
      .rf-rojo .rf-ojos { animation: rf-mirar 3s ease-in-out infinite; }
      .rf-amarillo .rf-movil { animation: rf-temblar .12s linear infinite alternate; }
      .rf-verde .rf-movil { animation: rf-pum .45s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes rf-tension { 50% { transform: scale(1.03, .95); } }
      @keyframes rf-mirar { 0%, 20%, 100% { transform: translateX(-9px); } 50%, 70% { transform: translateX(9px); } }
      @keyframes rf-temblar { from { transform: translateX(-4px) rotate(-1.5deg); } to { transform: translateX(4px) rotate(1.5deg); } }
      @keyframes rf-pum { from { transform: scale(1.35, .6); } }
      .rf-texto { font: 400 min(10vh, 16vw)/1 var(--titulo); color: #fff; -webkit-text-stroke: .13em var(--tinta); paint-order: stroke fill;
                  text-shadow: 0 .07em 0 var(--tinta); }
      .rf-verde + .rf-texto { font-size: min(14vh, 24vw); animation: rf-pum .3s cubic-bezier(.3, 1.7, .5, 1); }

      .rf-jugadores { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.4vh; }
      .rf-jugador { display: flex; align-items: center; gap: 1vh; padding: .6vh 1.8vh .6vh .7vh; background: #fff; border: .45vh solid var(--tinta);
                    border-radius: 99vh; box-shadow: 0 .5vh 0 var(--tinta); font: 400 2.7vh var(--titulo); }
      .rf-jugador img { width: 5.4vh; height: 5.4vh; border-radius: 50%; border: .4vh solid; background: #fff; }
      .rf-jugador.rf-pulsado { background: var(--sol); animation: rf-bote .4s cubic-bezier(.3, 1.7, .5, 1); }
      .rf-jugador.rf-adelantado { background: #ffc2c8; animation: rf-no .4s linear; }
      .rf-jugador.rf-ido { opacity: .45; }
      @keyframes rf-bote { from { transform: translateY(-3vh) scale(1.15); } }
      @keyframes rf-no { 20%, 60% { transform: translateX(-1vh); } 40%, 80% { transform: translateX(1vh); } }

      /* El resultado: una carrera. Cada cara corre hasta su tiempo: cuanto más corta, más rápido */
      .rf-resultado { flex: 1; min-height: 0; width: min(92vw, 150vh); display: flex; flex-direction: column; justify-content: center; gap: 1.2vh; }
      .rf-titulo { margin-bottom: 1.5vh; font: 400 min(7vh, 8vw)/1.1 var(--titulo); text-align: center; color: #fff;
                   -webkit-text-stroke: .13em var(--tinta); paint-order: stroke fill; text-shadow: 0 .07em 0 var(--tinta); }
      .rf-fila { --alto: min(7.6vh, calc(58vh / var(--cuantos)), 12vw); height: var(--alto); display: grid; align-items: center; gap: 1.2vw;
                 grid-template-columns: calc(var(--alto) * .8) calc(var(--alto) * 2.7) 1fr calc(var(--alto) * 1.3); padding: 0 1.4vw 0 1vw;
                 background: #fff; border: .45vh solid var(--tinta); border-radius: 2vh; box-shadow: 0 .5vh 0 var(--tinta);
                 font: 400 calc(var(--alto) * .42) var(--titulo); white-space: nowrap; }
      .rf-puesto { font-size: 1.4em; text-align: center; }
      .rf-nombre { text-align: left; overflow: hidden; text-overflow: ellipsis; }
      .rf-pista { height: calc(var(--alto) * .64); display: flex; align-items: center; gap: 1vh; background: #e6eeff; border-radius: 99vh; }
      .rf-barra { box-sizing: border-box; flex: none; height: 100%; display: flex; justify-content: flex-end; border-radius: 99vh; background: var(--suyo);
                  min-width: calc(var(--alto) * .72); width: var(--largo); animation: rf-correr var(--tarda) .3s linear backwards; }
      @keyframes rf-correr { from { width: 0; } }
      .rf-barra img { height: 100%; aspect-ratio: 1; box-sizing: border-box; border-radius: 50%; border: .4vh solid var(--tinta); background: #fff; }
      .rf-tiempo { animation: rf-ver .2s calc(var(--tarda) + .3s) backwards; }
      @keyframes rf-ver { from { opacity: 0; } }
      .rf-fallo { background: #ffd9dd; }
      .rf-fallo .rf-pista { background: #fff8; }
      .rf-fallo .rf-barra { background: none; filter: grayscale(.8); }
      .rf-bebe { text-align: right; letter-spacing: -.15em; padding-right: .15em; animation: rf-brindis .5s ease-in-out infinite alternate; }
      @keyframes rf-brindis { from { transform: rotate(-7deg); } to { transform: rotate(7deg); } }
    </style>
    <div class="rf-caja">
      <div class="rf-rondas fj-pastilla"></div>
      <div class="rf-espera">
        <svg class="rf-boton rf-rojo" viewBox="0 0 300 270" stroke="#152f59" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
          <path d="M20 205v22q0 34 130 34t130-34v-22z" fill="#3b4a78"/>
          <ellipse cx="150" cy="205" rx="130" ry="34" fill="#5b6ea8"/>
          <g class="rf-movil">
            <path class="rf-cupula" d="M46 200Q38 24 150 24T254 200Q246 226 150 226T46 200Z"/>
            <path d="M80 92q14-34 46-42" fill="none" stroke="#fff" stroke-width="12" opacity=".75"/>
            <g class="rf-cara rf-cara-rojo">
              <g class="rf-ojos"><circle cx="112" cy="122" r="11" fill="#152f59" stroke="none"/><circle cx="188" cy="122" r="11" fill="#152f59" stroke="none"/></g>
              <path d="M88 96l36 10M212 96l-36 10M130 164h40" fill="none"/>
            </g>
            <g class="rf-cara rf-cara-amarillo">
              <circle cx="112" cy="118" r="19" fill="#fff"/><circle cx="188" cy="118" r="19" fill="#fff"/>
              <circle cx="116" cy="118" r="5" fill="#152f59"/><circle cx="184" cy="118" r="5" fill="#152f59"/>
              <path d="M112 168q9-14 19 0t19 0 19 0 19 0" fill="none"/>
            </g>
            <g class="rf-cara rf-cara-verde">
              <path d="M94 124q18-30 36 0M170 124q18-30 36 0" fill="none"/>
              <path d="M104 146h92q-4 52-46 52t-46-52z" fill="#152f59"/>
              <path d="M126 183q24-18 48 0-10 11-24 11t-24-11z" fill="#ff7184" stroke="none"/>
            </g>
          </g>
        </svg>
        <div class="rf-texto"></div>
        <div class="rf-jugadores"></div>
      </div>
      <div class="rf-resultado" hidden></div>
    </div>
  `;
  const buscar = (selector) => ctx.contenedor.querySelector(selector);
  el = {
    fondo: ponerFondo(ctx.contenedor, { colores: FONDOS.rojo, dibujos: ['rayo', 'reloj', 'dedo'] }),
    rondas: buscar('.rf-rondas'), espera: buscar('.rf-espera'), boton: buscar('.rf-boton'), texto: buscar('.rf-texto'),
    jugadores: buscar('.rf-jugadores'), resultado: buscar('.rf-resultado'),
  };

  // Una tarjetita por jugador. Se crean una vez; luego pintarJugadores() solo les cambia la clase
  el.tarjetas = {};
  for (const j of jugadores) {
    const tarjeta = document.createElement('div');
    const nombre = document.createElement('span');
    nombre.textContent = j.nombre;            // textContent: ¡nunca innerHTML con nombres!
    const marca = document.createElement('span');
    tarjeta.append(imagenAvatar(j), nombre, marca);
    el.jugadores.append(tarjeta);
    el.tarjetas[j.id] = { tarjeta, marca };
  }
}

// Cambia de color el botón (con su cara) y toda la pantalla
function ponerColor(color, texto) {
  el.boton.setAttribute('class', 'rf-boton rf-' + color);
  el.texto.textContent = texto;
  cambiarColores(el.fondo, FONDOS[color]);
}

// Las bolitas de arriba: quién ha ganado cada ronda y por cuál vamos
function pintarRondas() {
  el.rondas.replaceChildren(`Ronda ${ronda + 1} de ${RONDAS}`);
  for (let i = 0; i < RONDAS; i++) {
    const bolita = document.createElement('span');
    bolita.className = 'rf-bolita';
    if (i < ganadores.length) {
      const ganador = ganadores[i];
      if (ganador) {
        const img = imagenAvatar(ganador);
        bolita.append(img);
        bolita.style.background = ganador.color;
      } else bolita.textContent = '😴';
    } else if (i === ronda) bolita.classList.add('rf-ahora');
    el.rondas.append(bolita);
  }
}

// Las tarjetas de abajo: amarilla si ya ha pulsado, roja si se ha adelantado
function pintarJugadores() {
  for (const j of jugadores) {
    const { tarjeta, marca } = el.tarjetas[j.id];
    const fuera = adelantados.has(j.id);
    const pulsado = tiempos[j.id] !== undefined;
    tarjeta.className = 'rf-jugador' + (fuera ? ' rf-adelantado' : pulsado ? ' rf-pulsado' : '') + (conectados.has(j.id) ? '' : ' rf-ido');
    marca.textContent = fuera ? (ctx.beber ? '🍺🍺' : '💥') : pulsado ? '⚡' : '';
  }
}

// La carrera: una fila por jugador, del más rápido al que no ha llegado
function pintarResultado(rapidos, sorbos) {
  el.espera.hidden = true;
  el.resultado.hidden = false;
  cambiarColores(el.fondo, FONDOS.resultado);

  const titulo = document.createElement('div');
  titulo.className = 'rf-titulo';
  titulo.textContent = rapidos.length ? `⚡ ¡${rapidos[0].nombre} es el más rápido!` : '😴 ¡Nadie ha pulsado bien!';
  el.resultado.replaceChildren(titulo);
  el.resultado.style.setProperty('--cuantos', jugadores.length);
  aparecer(titulo);

  const masLento = Math.max(1, ...rapidos.map((j) => tiempos[j.id]));
  const filas = [...rapidos, ...jugadores.filter((j) => !rapidos.includes(j))];
  filas.forEach((j, i) => {
    const suTiempo = tiempos[j.id];
    const fila = document.createElement('div');
    fila.className = 'rf-fila' + (suTiempo === undefined ? ' rf-fallo' : '');
    fila.style.setProperty('--suyo', j.color);
    // Todos corren a la misma velocidad: el que ha tardado menos llega antes
    const parte = suTiempo === undefined ? 0 : suTiempo / masLento;
    fila.style.setProperty('--largo', `${parte * 72}%`);
    fila.style.setProperty('--tarda', `${parte * 1.3}s`);

    const crear = (clase, texto = '') => {
      const span = document.createElement('span');
      span.className = clase;
      span.textContent = texto;
      return span;
    };
    const barra = crear('rf-barra');
    barra.append(imagenAvatar(j));
    const pista = crear('rf-pista');
    pista.append(barra, crear('rf-tiempo', suTiempo !== undefined ? `${suTiempo} ms` : adelantados.has(j.id) ? '¡Adelantado!' : 'No ha pulsado'));
    fila.append(
      crear('rf-puesto', suTiempo !== undefined ? ['🥇', '🥈', '🥉'][i] || `${i + 1}º` : '💥'),
      crear('rf-nombre', j.nombre),
      pista,
      crear('rf-bebe', '🍺'.repeat(sorbos[j.id] || 0)),
    );
    el.resultado.append(fila);
    aparecer(fila, { desde: 'abajo', retraso: i * 50 });
  });
}

function imagenAvatar(j) {
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  img.style.borderColor = j.color;
  return img;
}
