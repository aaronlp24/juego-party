// =============================================================
//  REFLEJOS  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - En la tele hay un semáforo en ROJO: "Espera…".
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

const RONDAS = 5;
const ESPERA_MIN = 2;           // segundos mínimos en rojo
const ESPERA_MAX = 5.5;         // segundos máximos en rojo
const PROB_TRAMPA = 0.35;       // probabilidad de que se ponga amarillo antes
const MS_TRAS_VERDE = 2500;     // tiempo para pulsar después del verde
const MS_RESULTADO = 5000;      // cuánto se enseña el resultado
const PUNTOS_PUESTO = [30, 20, 10];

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
let terminado = false;
let el = {};


export default {
  nombre: 'Reflejos',
  autor: 'Aaron',
  instrucciones: '¡Pulsa cuando la tele se ponga VERDE! Si te adelantas bebes 2 🍺🍺 y el más lento bebe 1 🍺.',
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    ronda = 0;
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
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
      ctx.mandarPantalla(idJugador, { tipo: 'espera', emoji: '🍺🍺', texto: '¡Te has adelantado! Bebes 2' });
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
  },
  alVolverJugador(id) {
    conectados.add(id);
  },
};


// =============================================================
//  RONDAS
// =============================================================

function empezarRonda() {
  estado = 'rojo';
  tiempos = {};
  adelantados = new Set();
  ponerSemaforo('rojo', 'Espera…');
  el.numero.textContent = `Ronda ${ronda + 1} de ${RONDAS}`;
  el.resultado.replaceChildren();
  pintarJugadores();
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
      ponerSemaforo('amarillo', '¿…?');
      ctx.esperar(700, () => {
        if (estado !== 'amarillo') return;
        estado = 'rojo';
        ponerSemaforo('rojo', 'Espera…');
      });
    });
  }

  ctx.esperar(espera, () => {
    estado = 'verde';
    momentoVerde = performance.now();
    ponerSemaforo('verde', '¡YA!');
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

  ponerSemaforo('apagado', rapidos.length ? '🏁' : '😴');
  ctx.mensaje(rapidos.length ? `⚡ ¡${rapidos[0].nombre} es el más rápido!` : '😴 ¡Nadie ha pulsado!');
  ctx.sonido('puntos');

  // La lista de resultados
  el.resultado.replaceChildren();
  const filas = [...rapidos, ...jugadores.filter((j) => !rapidos.includes(j))];
  filas.forEach((j, i) => {
    const fila = document.createElement('div');
    fila.className = 'rf-fila';
    fila.style.animationDelay = `${i * 0.08}s`;
    const puesto = document.createElement('span');
    puesto.className = 'rf-puesto';
    puesto.textContent = tiempos[j.id] !== undefined ? ['🥇', '🥈', '🥉'][i] || `${i + 1}º` : '·';
    const nombre = document.createElement('span');
    nombre.className = 'rf-nombre';
    nombre.textContent = j.nombre;            // textContent: ¡nunca innerHTML con nombres!
    const tiempo = document.createElement('span');
    tiempo.className = 'rf-tiempo';
    tiempo.textContent = adelantados.has(j.id) ? '¡Adelantado!' : tiempos[j.id] !== undefined ? `${tiempos[j.id]} ms` : 'No ha pulsado';
    const bebe = document.createElement('span');
    bebe.className = 'rf-bebe';
    bebe.textContent = '🍺'.repeat(sorbos[j.id] || 0);
    fila.append(puesto, imagenAvatar(j), nombre, tiempo, bebe);
    el.resultado.append(fila);
  });

  for (const j of jugadores) {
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
  ctx.contenedor.innerHTML = `
    <style>
      .rf-caja { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
                 gap: 4vw; padding: 10vh 3vw 4vh; box-sizing: border-box; overflow: hidden; color: var(--tinta, #152f59); }
      .rf-izquierda { display: flex; flex-direction: column; align-items: center; gap: 3vh; }
      .rf-numero { font: 2.6vh var(--titulo, sans-serif); opacity: .7; }
      .rf-semaforo { width: 38vh; height: 38vh; flex-shrink: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center;
                     border: var(--borde, 6px solid #152f59); box-shadow: var(--relieve, 0 10px #152f59);
                     font: 6.5vh var(--titulo, sans-serif); color: #fff; white-space: nowrap; -webkit-text-stroke: .3vh var(--tinta, #152f59);
                     paint-order: stroke; transition: background .08s; }
      .rf-rojo { background: radial-gradient(circle at 35% 30%, #ff8a8a, #e63946 60%); }
      .rf-amarillo { background: radial-gradient(circle at 35% 30%, #fff3a0, #ffc300 60%); }
      .rf-verde { background: radial-gradient(circle at 35% 30%, #9dffb0, #2ec27e 60%); animation: rf-pum .25s; }
      .rf-apagado { background: radial-gradient(circle at 35% 30%, #ffffff, #c9d6e8 60%); }
      .rf-jugadores { display: flex; flex-wrap: wrap; gap: 1.2vh; justify-content: center; max-width: 45vh; }
      .rf-jugadores img { width: 7vh; height: 7vh; border-radius: 50%; border: .5vh solid; background: #fff; transition: all .2s; }
      .rf-jugadores img.rf-pulsado { transform: translateY(-1vh) scale(1.1); }
      .rf-jugadores img.rf-adelantado { filter: grayscale(1); opacity: .4; }
      .rf-resultado { display: flex; flex-direction: column; gap: 1.2vh; width: min(48vw, 90vh); }
      .rf-fila { display: grid; grid-template-columns: 6vh 6vh 1fr auto 10vh; white-space: nowrap; align-items: center; gap: 1.5vw;
                 padding: 1vh 2vw; background: #fff; border: .45vh solid var(--tinta, #152f59); border-radius: 2vh;
                 box-shadow: 0 .5vh var(--tinta, #152f59); font: 3vh var(--titulo, sans-serif);
                 animation: rf-entra .35s backwards cubic-bezier(.3, 1.6, .5, 1); }
      .rf-fila img { width: 5.5vh; height: 5.5vh; border-radius: 50%; border: .4vh solid; background: #fff; }
      .rf-puesto { font-size: 4vh; text-align: center; }
      .rf-tiempo { opacity: .75; }
      .rf-bebe { font-size: 3vh; text-align: right; letter-spacing: -.5vh; }
      @keyframes rf-entra { from { transform: translateX(10vw); opacity: 0; } }
      @keyframes rf-pum { from { transform: scale(1.15); } }
    </style>
    <div class="rf-caja">
      <div class="rf-izquierda">
        <div class="rf-numero"></div>
        <div class="rf-semaforo"></div>
        <div class="rf-jugadores"></div>
      </div>
      <div class="rf-resultado"></div>
    </div>
  `;
  el.numero = ctx.contenedor.querySelector('.rf-numero');
  el.semaforo = ctx.contenedor.querySelector('.rf-semaforo');
  el.jugadores = ctx.contenedor.querySelector('.rf-jugadores');
  el.resultado = ctx.contenedor.querySelector('.rf-resultado');
}

function ponerSemaforo(color, texto) {
  el.semaforo.className = 'rf-semaforo rf-' + color;
  el.semaforo.textContent = texto;
}

// Las caras de abajo: suben cuando alguien pulsa, grises si se ha adelantado
function pintarJugadores() {
  el.jugadores.replaceChildren();
  for (const j of jugadores) {
    const img = imagenAvatar(j);
    img.title = j.nombre;
    if (tiempos[j.id] !== undefined) img.classList.add('rf-pulsado');
    if (adelantados.has(j.id)) img.classList.add('rf-adelantado');
    el.jugadores.append(img);
  }
}

function imagenAvatar(j) {
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  img.style.borderColor = j.color;
  return img;
}
