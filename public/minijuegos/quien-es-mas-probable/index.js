// =============================================================
//  ¿QUIÉN ES MÁS PROBABLE QUE…?  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - La tele hace una pregunta: "¿Quién es más probable que… acabe
//      llorando esta noche?".
//    - Cada uno vota en su móvil a un amigo (vale votarse a sí mismo).
//    - Al acabar, la tele enseña quién ha votado a quién, y el más
//      votado BEBE 🍺 (si hay empate, beben todos los empatados).
//    - Se juegan RONDAS preguntas seguidas.
//
//  PUNTOS: 20 por cada ronda en la que votas a uno de los que beben
//  (o sea, si piensas como el grupo).
//
//  Las preguntas están en preguntas.js: ¡añadid las vuestras!
// =============================================================

import { PREGUNTAS } from './preguntas.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';
import { imagenIcono } from '../../comun/iconos.js';

const RONDAS = 5;               // preguntas por partida
const SEGUNDOS_VOTAR = 20;      // tiempo para votar
const MS_RESULTADO = 7000;      // cuánto se enseña el resultado de cada pregunta
const PUNTOS_ACIERTO = 20;

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];        // [{ id, nombre, color, avatar }]
let preguntas = [];        // las de esta partida
let ronda = 0;             // índice de la pregunta actual
let votos = {};            // { quienVota: aQuienVota }
let puntos = {};           // { j1: 40, ... }
let conectados = new Set();
let fase = 'votando';      // 'votando' → 'resultado'
let terminado = false;
let cuenta = null;
let el = {};               // trozos de la pantalla


export default {
  nombre: '¿Quién es más probable que…?',
  autor: 'Aaron',
  instrucciones: 'Vota en tu móvil al amigo que más pega con la frase. ¡Ganas puntos si votas como el grupo!',
  beber: '¡El más votado bebe! 🍺', // solo sale en modo 🍺 Beber
  jugadores: { min: 3, max: 8 },
  equipos: 'no',

  // Así sale el botón "✏️ Editar preguntas" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=quien-es-mas-probable', texto: '✏️ Editar preguntas' },

  // async: antes de empezar lee las frases que se hayan añadido con el editor
  async empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    preguntas = barajar([...await frasesGuardadas('quien-es-mas-probable', PREGUNTAS)]).slice(0, RONDAS);
    ronda = 0;
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    terminado = false;

    dibujarEscena();
    empezarRonda();
  },

  alRecibirInput(idJugador, datos) {
    if (fase !== 'votando' || datos.accion !== 'boton') return;
    if (votos[idJugador] !== undefined) return;        // un voto por pregunta
    const votado = jugadores[datos.indice];
    if (!votado) return;                                // índice raro: fuera
    votos[idJugador] = votado.id;

    ctx.mandarPantalla(idJugador, { tipo: 'espera', emoji: '🤫', texto: `Has votado a ${votado.nombre}` });
    ctx.sonido('tic');
    marcarQuienHaVotado();

    // ¿Han votado todos los que están conectados?
    if ([...conectados].every((id) => votos[id] !== undefined)) {
      cuenta?.parar();
      ensenarResultado();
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
    // Si vuelve a mitad de votación, le volvemos a poner los botones
    if (fase === 'votando' && votos[id] === undefined) mandarBotones(id);
  },
};


// =============================================================
//  RONDAS
// =============================================================

function empezarRonda() {
  fase = 'votando';
  votos = {};
  el.numero.textContent = `Pregunta ${ronda + 1} de ${preguntas.length}`;
  el.pregunta.textContent = preguntas[ronda] + '?';
  el.bebe.textContent = '';
  el.bebe.classList.remove('qmp-ver');
  pintarTarjetas();
  aparecer(el.tarjetaPregunta, { desde: 'lado' });
  [...el.jugadores.children].forEach((tarjeta, i) => aparecer(tarjeta, { retraso: 250 + i * 60 }));
  ctx.mensaje('👉 ¡Votad en el móvil!');
  for (const j of jugadores) mandarBotones(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS_VOTAR, ensenarResultado);
}

// Los botones con los nombres de todos (en el mismo orden que "jugadores")
function mandarBotones(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: '¿Quién es más probable que… ' + preguntas[ronda] + '?',
    opciones: jugadores.map((j) => ({ texto: j.nombre, color: j.color })),
  });
}

function ensenarResultado() {
  if (fase !== 'votando') return;
  fase = 'resultado';

  // Contamos los votos
  const recuento = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
  for (const votado of Object.values(votos)) recuento[votado]++;
  const maximo = Math.max(...Object.values(recuento));
  // Los más votados (son los que beben). Si no ha votado nadie, beben todos.
  const nadie = ctx.beber ? jugadores : [];
  const beben = maximo > 0 ? jugadores.filter((j) => recuento[j.id] === maximo) : nadie;

  // Puntos para los que han votado a uno de los que beben
  if (maximo > 0) {
    for (const [quien, votado] of Object.entries(votos)) {
      if (beben.some((j) => j.id === votado)) puntos[quien] += PUNTOS_ACIERTO;
    }
  }

  pintarTarjetas(recuento, beben);
  const nombres = beben.map((j) => j.nombre);
  if (ctx.beber) {
    el.bebe.textContent = maximo === 0
      ? '🍺 Nadie ha votado… ¡bebéis todos!'
      : `🍺 ¡${nombres.length === 1 ? 'Bebe' : 'Beben'} ${unirNombres(nombres)}!`;
  } else {
    el.bebe.textContent = maximo === 0 ? '🤷 Nadie ha votado…' : `👑 ¡${unirNombres(nombres)}!`;
  }
  el.bebe.classList.add('qmp-ver');
  if (ctx.beber) ctx.mensaje(maximo === 0 ? '🍺 ¡Todos!' : `🍺 ${unirNombres(nombres)}`);
  else ctx.mensaje(maximo === 0 ? '🤷 ¡Nadie!' : `👑 ${unirNombres(nombres)}`);
  ctx.sonido('puntos');
  if (maximo > 0 && beben.length < jugadores.length) ctx.confeti({ colores: beben.map((j) => j.color), cantidad: 80, y: 0.35 });

  // Los móviles: a los que beben se lo decimos bien claro
  for (const j of jugadores) {
    const leToca = beben.includes(j);
    if (!ctx.beber) {
      ctx.mandarPantalla(j.id, {
        tipo: 'espera',
        emoji: maximo === 0 ? '🤷' : leToca ? '👑' : '😏',
        texto: maximo === 0 ? 'Nadie ha votado…' : leToca ? '¡El grupo te ha elegido!' : `El grupo dice: ${unirNombres(nombres)}`,
      });
      continue;
    }
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: leToca ? '🍺' : '😏',
      texto: leToca ? '¡Te toca beber!' : `Bebe: ${unirNombres(nombres)}`,
    });
  }

  ctx.esperar(MS_RESULTADO, () => {
    ronda++;
    if (ronda < preguntas.length) empezarRonda();
    else terminado = true;
  });
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  ctx.contenedor.innerHTML = `
    <style>
      .qmp-caja { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
                  justify-content: center; gap: 3vh; padding: 10vh 4vw 4vh; box-sizing: border-box;
                  color: var(--tinta, #152f59); text-align: center; }
      .qmp-tarjeta-pregunta { background: #fff; border: var(--borde, 5px solid #152f59); border-radius: 3vh;
                  box-shadow: var(--relieve, 0 8px #152f59); padding: 3vh 4vw; max-width: 80vw; }
      .qmp-intro { font: 3.4vh var(--titulo, sans-serif); opacity: .75; }
      .qmp-pregunta { font: 6vh/1.1 var(--titulo, sans-serif); margin-top: 1vh; }
      .qmp-jugadores { display: flex; flex-wrap: wrap; justify-content: center; gap: 2vh 2vw; max-width: 90vw; }
      .qmp-jugador { position: relative; display: flex; flex-direction: column; align-items: center; gap: .8vh;
                  width: 15vh; padding: 1.5vh 1vh; border-radius: 2.5vh; background: #fff; box-shadow: 0 .6vh var(--tinta, #152f59);
                  border: .5vh solid var(--tinta, #152f59); transition: transform .3s, background .3s; }
      .qmp-jugador img.qmp-avatar { width: 9vh; height: 9vh; border-radius: 50%; border: .6vh solid; background: #fff; }
      /* Mientras se vota, las caras miran a un lado y a otro (¿seré yo?) */
      .qmp-votando img.qmp-avatar { animation: qmp-duda 1.8s ease-in-out infinite alternate; }
      .qmp-votando:nth-child(even) img.qmp-avatar { animation-delay: -.9s; }
      @keyframes qmp-duda { from { transform: rotate(-9deg); } to { transform: rotate(9deg) translateY(-.5vh); } }
      .qmp-nombre { font: 2.4vh var(--titulo, sans-serif); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .qmp-votado { position: absolute; top: -1vh; right: -1vh; font-size: 3.5vh; }
      .qmp-votado:not(:empty) { animation: qmp-pum .35s cubic-bezier(.3, 1.8, .5, 1); }
      @keyframes qmp-pum { from { transform: scale(0); } }
      .qmp-votos { font: 4vh var(--titulo, sans-serif); }
      .qmp-votantes { display: flex; flex-wrap: wrap; justify-content: center; gap: .3vh; min-height: 3.2vh; }
      .qmp-votantes img { width: 3.2vh; height: 3.2vh; border-radius: 50%; border: .3vh solid; background: #fff; }
      .qmp-bebe-tarjeta { background: var(--sol, #ffda38); transform: scale(1.12) rotate(-2deg); }
      .qmp-bebe-tarjeta::after { content: ''; width: 1em; height: 1em; background: ${imagenIcono(ctx.beber ? '🍺' : '👑')} center / contain no-repeat; position: absolute; top: -3vh; left: -2vh; font-size: 6vh;
                  animation: qmp-brindis .6s ease-in-out infinite alternate; }
      .qmp-bebe { font: 6vh var(--titulo, sans-serif); color: #fff; -webkit-text-stroke: .25vh var(--tinta, #152f59);
                  paint-order: stroke; text-shadow: 0 .6vh var(--tinta, #152f59); opacity: 0; transform: scale(.6);
                  transition: opacity .3s, transform .3s cubic-bezier(.3, 1.6, .5, 1); min-height: 7vh; }
      .qmp-bebe.qmp-ver { opacity: 1; transform: scale(1); }
      @keyframes qmp-brindis { from { transform: rotate(-15deg); } to { transform: rotate(15deg); } }

      /* Tele en vertical */
      @media (max-aspect-ratio: 1/1) {
        .qmp-caja { padding-top: 14vh; gap: 2vh; }
        .qmp-tarjeta-pregunta { max-width: 88vw; padding: 2vh 4vw; }
        .qmp-intro { font-size: 2.4vh; }
        .qmp-pregunta { font-size: min(3.6vh, 6.2vw); }
        .qmp-jugadores { gap: 1.8vh 3vw; }
        .qmp-jugador { width: 11vh; padding: 1vh .6vh; gap: .5vh; }
        .qmp-jugador img.qmp-avatar { width: 6.5vh; height: 6.5vh; }
        .qmp-nombre { font-size: 1.8vh; }
        .qmp-votos { font-size: 2.8vh; }
        .qmp-votantes { min-height: 2.3vh; }
        .qmp-votantes img { width: 2.3vh; height: 2.3vh; }
        .qmp-bebe { font-size: min(4vh, 7vw); min-height: 5vh; }
        .qmp-bebe-tarjeta::after { font-size: 4vh; top: -2vh; }
      }
    </style>
    <div class="qmp-caja">
      <div class="qmp-numero fj-pastilla"></div>
      <div class="qmp-tarjeta-pregunta">
        <div class="qmp-intro">¿Quién es más probable que…</div>
        <div class="qmp-pregunta"></div>
      </div>
      <div class="qmp-jugadores"></div>
      <div class="qmp-bebe"></div>
    </div>
  `;
  el.numero = ctx.contenedor.querySelector('.qmp-numero');
  el.pregunta = ctx.contenedor.querySelector('.qmp-pregunta');
  el.jugadores = ctx.contenedor.querySelector('.qmp-jugadores');
  el.tarjetaPregunta = ctx.contenedor.querySelector('.qmp-tarjeta-pregunta');
  ponerFondo(ctx.contenedor, { colores: ['#ffe27a', '#ffa62b'], dibujos: ['dedo', 'pregunta', ctx.beber ? 'jarra' : 'estrella'] });
  el.bebe = ctx.contenedor.querySelector('.qmp-bebe');
}

// Una tarjeta por jugador. Sin recuento: votando. Con recuento: resultado.
function pintarTarjetas(recuento = null, beben = []) {
  el.tarjetas = {};
  el.jugadores.replaceChildren();
  for (const j of jugadores) {
    const tarjeta = document.createElement('div');
    tarjeta.className = 'qmp-jugador';
    tarjeta.append(imagenAvatar(j, 'qmp-avatar'));
    const nombre = document.createElement('div');
    nombre.className = 'qmp-nombre';
    nombre.textContent = j.nombre;            // textContent: ¡nunca innerHTML con nombres!
    tarjeta.append(nombre);

    if (recuento) {
      // Resultado: número de votos y las caritas de quién le ha votado
      const numero = document.createElement('div');
      numero.className = 'qmp-votos';
      numero.textContent = recuento[j.id];
      const votantes = document.createElement('div');
      votantes.className = 'qmp-votantes';
      for (const [quien, votado] of Object.entries(votos)) {
        if (votado !== j.id) continue;
        const cara = imagenAvatar(jugadores.find((x) => x.id === quien));
        votantes.append(cara);
        aparecer(cara, { desde: 'abajo', retraso: votantes.children.length * 120 }); // los votos llegan de uno en uno
      }
      tarjeta.append(numero, votantes);
      if (beben.includes(j)) tarjeta.classList.add('qmp-bebe-tarjeta');
    } else {
      const marca = document.createElement('div');
      marca.className = 'qmp-votado';
      tarjeta.classList.add('qmp-votando');
      tarjeta.append(marca);
    }
    el.jugadores.append(tarjeta);
    el.tarjetas[j.id] = tarjeta;
  }
}

// Mientras se vota: un ✅ en los que ya han votado (sin decir a quién)
function marcarQuienHaVotado() {
  for (const j of jugadores) {
    const marca = el.tarjetas[j.id]?.querySelector('.qmp-votado');
    if (marca) marca.textContent = votos[j.id] !== undefined ? '✅' : '';
  }
}

function imagenAvatar(j, clase = '') {
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  if (clase) img.className = clase;
  img.style.borderColor = j.color;
  return img;
}


// =============================================================
//  AYUDAS
// =============================================================

// "Ana", "Ana y Biel", "Ana, Biel y Carla"
function unirNombres(nombres) {
  if (nombres.length <= 1) return nombres.join('');
  return nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1];
}

// Desordena una lista (algoritmo de Fisher-Yates)
function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
