// =============================================================
//  RULETA DE RETOS  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - La tele gira una ruleta con las caras de todos y elige a uno.
//    - Le sale un RETO (p. ej. "Habla como un robot hasta tu próximo turno").
//    - En su móvil tiene dos botones:
//        "✅ ¡Hecho!"           → cuando lo haya hecho
//        "🍺 Me rajo (bebo 3)"  → si no se atreve
//    - Si dice que lo ha hecho, los demás votan si vale o no.
//      Si la mayoría dice que NO vale, bebe 2 🍺.
//      Si vale: +50 puntos y reparte 2 sorbos a quien quiera.
//
//  Los retos están en retos.js: ¡añadid los vuestros!
// =============================================================

import { RETOS } from './retos.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const RONDAS = 4;
const SEGUNDOS_RETO = 60;       // tiempo para hacer el reto
const SEGUNDOS_VOTAR = 12;
const MS_GIRO = 4500;           // lo que tarda la ruleta en pararse
const MS_RESULTADO = 5000;
const PUNTOS_RETO = 50;
const SORBOS_RAJARSE = 3;
const SORBOS_NO_VALE = 2;

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let retos = [];
let ronda = 0;
let elegido = null;        // el jugador al que le ha tocado
let vecesElegido = {};     // para no elegir siempre al mismo
let votos = {};            // { quien: true (vale) / false (no vale) }
let puntos = {};
let conectados = new Set();
let fase = 'girando';      // 'girando' → 'reto' → 'votando' → 'resultado'
let giro = 0;              // grados que lleva girados la ruleta
let terminado = false;
let cuenta = null;
let el = {};


export default {
  nombre: 'Ruleta de retos',
  autor: 'Aaron',
  instrucciones: 'La ruleta elige a alguien y le da un reto. Si lo hace, ¡los demás votan si vale!',
  beber: 'Si se raja, bebe 3 🍺.', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  // Así sale el botón "✏️ Editar retos" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=ruleta-retos', texto: '✏️ Editar retos' },

  // async: antes de empezar lee las frases que se hayan añadido con el editor
  async empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    const todos = await frasesGuardadas('ruleta-retos', RETOS);
    retos = barajar(ctx.beber ? [...todos] : retosSinBeber(todos));
    ronda = 0;
    giro = 0;
    vecesElegido = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    terminado = false;

    dibujarEscena();
    empezarRonda();
  },

  alRecibirInput(idJugador, datos) {
    if (datos.accion !== 'boton') return;

    // El elegido: ¿lo ha hecho o se raja?
    if (fase === 'reto' && idJugador === elegido.id) {
      cuenta?.parar();
      if (datos.indice === 1) rajarse();
      else empezarVotacion();
      return;
    }

    // Los demás votan si vale
    if (fase === 'votando' && idJugador !== elegido.id && votos[idJugador] === undefined) {
      if (datos.indice !== 0 && datos.indice !== 1) return;
      votos[idJugador] = datos.indice === 0;
      ctx.mandarPantalla(idJugador, { tipo: 'espera', emoji: votos[idJugador] ? '👍' : '👎', texto: 'Voto guardado' });
      ctx.sonido('tic');
      pintarVotos();
      const votantes = [...conectados].filter((id) => id !== elegido.id);
      if (votantes.every((id) => votos[id] !== undefined)) {
        cuenta?.parar();
        contarVotos();
      }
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
  fase = 'girando';
  votos = {};
  el.reto.classList.remove('rr-ver');
  el.girando.hidden = false;
  el.votos.replaceChildren();
  el.aviso.textContent = '';
  el.aviso.classList.remove('rr-ver');
  el.ronda.textContent = `Reto ${ronda + 1} de ${RONDAS}`;
  ctx.mensaje('🎡 ¡Que gire la ruleta!');
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🎡', texto: '¿A quién le tocará…?' });

  // Elegimos entre los conectados que menos veces han salido
  const posibles = jugadores.filter((j) => conectados.has(j.id));
  const menos = Math.min(...posibles.map((j) => vecesElegido[j.id]));
  const candidatos = posibles.filter((j) => vecesElegido[j.id] === menos);
  elegido = candidatos[Math.floor(Math.random() * candidatos.length)];
  vecesElegido[elegido.id]++;

  // Giramos la ruleta para que el elegido quede debajo de la flecha (arriba).
  // Cada jugador ocupa un "quesito" de 360/n grados; su centro está en (i + 0.5) · quesito.
  const quesito = 360 / jugadores.length;
  const centro = (jugadores.indexOf(elegido) + 0.5) * quesito;
  const destino = ((-centro - giro) % 360 + 360) % 360;       // lo que falta para que quede arriba
  giro += 360 * 5 + destino;                                    // 5 vueltas y lo que falta
  el.rueda.style.transform = `rotate(${giro}deg)`;

  // "Tic, tic, tic…" cada vez más despacio mientras gira
  let momento = 0;
  for (let i = 0; i < 14; i++) {
    momento += 80 + i * i * 2.2;
    if (momento < MS_GIRO) ctx.esperar(momento, () => ctx.sonido('tic', { volumen: 0.5 }));
  }

  ctx.esperar(MS_GIRO + 300, ensenarReto);
}

function ensenarReto() {
  fase = 'reto';
  const reto = retos[ronda % retos.length];
  el.retoNombre.textContent = elegido.nombre;   // textContent: ¡nunca innerHTML con nombres!
  el.retoNombre.style.color = elegido.color;
  el.retoTexto.textContent = reto;
  el.girando.hidden = true;
  el.reto.classList.add('rr-ver');
  ctx.sonido('go');
  ctx.mensaje(`🎯 ¡Reto para ${elegido.nombre}!`);

  ctx.mandarPantalla(elegido.id, {
    tipo: 'botones',
    titulo: '🎯 ' + reto,
    opciones: [
      { texto: '✅ ¡Hecho!', color: '#2ec27e' },
      { texto: ctx.beber ? `🍺 Me rajo (bebo ${SORBOS_RAJARSE})` : '🐔 Me rajo', color: '#e63946' },
    ],
  });
  for (const j of jugadores) {
    if (j !== elegido) ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: '👀', texto: `¡Mirad a ${elegido.nombre}!` });
  }
  // Si se acaba el tiempo sin pulsar nada, se vota igual
  cuenta = ctx.cuentaAtras(SEGUNDOS_RETO, empezarVotacion);
}

// Para el modo 🎉 Normal: quita los «(o bebe 2)» y los retos que mandan beber
function retosSinBeber(lista) {
  const limpios = lista
    .map((reto) => reto.replace(/\s*\([^)]*\bbeb[^)]*\)/gi, ''))
    .filter((reto) => !/\b(bebe[sn]?|bebéis|beber|bebed|sorbos?|tragos?|chupitos?)\b/i.test(reto));
  return limpios.length ? limpios : retosSinBeber(RETOS); // por si solo quedaban de beber
}

function rajarse() {
  fase = 'resultado';
  ponerAviso(ctx.beber ? `🐔 ${elegido.nombre} se raja… ¡bebe ${SORBOS_RAJARSE}! 🍺` : `🐔 ¡${elegido.nombre} se raja!`);
  el.votos.replaceChildren();   // no hay votación: quitamos las caras
  ctx.sonido('tic', { velocidad: 0.5 });
  ctx.mandarPantalla(elegido.id, ctx.beber
    ? { tipo: 'espera', emoji: '🍺', texto: `¡Bebes ${SORBOS_RAJARSE}!` }
    : { tipo: 'espera', emoji: '🐔', texto: 'Te has rajado: sin puntos' });
  for (const j of jugadores) {
    if (j !== elegido) ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: '🐔', texto: `${elegido.nombre} se ha rajado` });
  }
  siguienteRonda();
}

function empezarVotacion() {
  if (fase !== 'reto') return;
  const votantes = jugadores.filter((j) => j !== elegido && conectados.has(j.id));
  // Si no hay nadie para votar, vale
  if (votantes.length === 0) return contarVotos();
  fase = 'votando';
  ctx.mensaje('🗳️ ¿Ha cumplido el reto? ¡Votad!');
  ctx.mandarPantalla(elegido.id, { tipo: 'espera', emoji: '🤞', texto: 'Los demás están votando…' });
  for (const j of votantes) {
    ctx.mandarPantalla(j.id, {
      tipo: 'botones',
      titulo: `¿${elegido.nombre} ha cumplido el reto?`,
      opciones: [
        { texto: '👍 Vale', color: '#2ec27e' },
        { texto: '👎 No vale', color: '#e63946' },
      ],
    });
  }
  pintarVotos();
  cuenta = ctx.cuentaAtras(SEGUNDOS_VOTAR, contarVotos);
}

function contarVotos() {
  if (fase === 'resultado') return;
  fase = 'resultado';
  const si = Object.values(votos).filter((v) => v).length;
  const no = Object.values(votos).filter((v) => !v).length;

  if (no > si) {
    ponerAviso(ctx.beber ? `👎 ¡No vale! ${elegido.nombre} bebe ${SORBOS_NO_VALE} 🍺` : `👎 ¡No vale, ${elegido.nombre}!`);
    ctx.sonido('tic', { velocidad: 0.5 });
    ctx.mandarPantalla(elegido.id, ctx.beber
      ? { tipo: 'espera', emoji: '🍺', texto: `No ha colado… ¡bebes ${SORBOS_NO_VALE}!` }
      : { tipo: 'espera', emoji: '👎', texto: 'No ha colado…' });
  } else {
    puntos[elegido.id] += PUNTOS_RETO;
    ponerAviso(ctx.beber ? `🎉 ¡Reto superado! ${elegido.nombre} reparte 2 sorbos 🍺` : `🎉 ¡Reto superado, ${elegido.nombre}! +${PUNTOS_RETO}`);
    ctx.sonido('puntos');
    ctx.confeti({ colores: [elegido.color, '#ffffff'] });
    ctx.mandarPantalla(elegido.id, { tipo: 'espera', emoji: '😎', texto: ctx.beber ? '¡Reto superado! Reparte 2 sorbos' : `¡Reto superado! +${PUNTOS_RETO}` });
  }
  let textoResto = no > si ? '¡No vale!' : `¡${elegido.nombre} lo ha conseguido!`;
  if (ctx.beber) textoResto = no > si ? `${elegido.nombre} bebe` : `${elegido.nombre} reparte 2 sorbos`;
  for (const j of jugadores) {
    if (j !== elegido) ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: no > si ? '👎' : '🎉', texto: textoResto });
  }
  siguienteRonda();
}

function siguienteRonda() {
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
      .rr-caja { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
                 gap: 4vw; padding: 9vh 4vw 4vh; box-sizing: border-box; color: var(--tinta, #152f59); overflow: hidden; }
      .rr-izquierda { display: flex; flex-direction: column; align-items: center; gap: 5.5vh; }
      .rr-ruleta { --rueda: min(52vh, 44vw); position: relative; width: var(--rueda); height: var(--rueda); flex-shrink: 0; }
      .rr-flecha { position: absolute; top: -3.5vh; left: 50%; transform: translateX(-50%); z-index: 2; width: 0; height: 0;
                   border-left: 3vh solid transparent; border-right: 3vh solid transparent; border-top: 6vh solid #e63946;
                   filter: drop-shadow(0 .5vh 0 var(--tinta, #152f59)); }
      .rr-rueda { position: absolute; inset: 0; border-radius: 50%; border: var(--borde, 6px solid #152f59);
                  box-shadow: var(--relieve, 0 10px #152f59); transition: transform ${MS_GIRO}ms cubic-bezier(.15, .85, .25, 1); }
      .rr-cara { --cara: calc(var(--rueda) * .173); position: absolute; left: 50%; top: 50%; width: var(--cara); height: var(--cara);
                 margin: calc(var(--cara) / -2) 0 0 calc(var(--cara) / -2); }
      .rr-cara img { width: 100%; height: 100%; border-radius: 50%; border: .6vh solid #fff; background: #fff;
                     box-shadow: 0 .4vh var(--tinta, #152f59); }
      .rr-eje { position: absolute; left: 50%; top: 50%; width: 9vh; height: 9vh; margin: -4.5vh 0 0 -4.5vh; border-radius: 50%;
                background: var(--sol, #ffda38); border: .6vh solid var(--tinta, #152f59); display: flex; align-items: center;
                justify-content: center; font-size: 5vh; z-index: 1; }
      /* Mientras gira: el hueco de la derecha no se queda vacío */
      .rr-girando { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: 2vh; text-align: center; color: #fff;
                    font: 400 min(7vh, 5vw)/1.1 var(--titulo); -webkit-text-stroke: .13em var(--tinta); paint-order: stroke fill; }
      .rr-girando[hidden] { display: none; }
      .rr-girando span:first-child { font-size: 2.4em; line-height: 1; -webkit-text-stroke: 0; animation: rr-tambor .28s ease-in-out infinite alternate; }
      .rr-girando span:last-child { animation: latir .9s ease-in-out infinite; }
      @keyframes rr-tambor { from { transform: rotate(-7deg); } to { transform: rotate(7deg) translateY(-1vh); } }
      .rr-eje { animation: latir 1.2s ease-in-out infinite; }
      .rr-derecha { position: relative; width: min(40vw, 75vh); display: flex; flex-direction: column; gap: 3vh; }
      .rr-reto { background: #fff; border: var(--borde, 5px solid #152f59); border-radius: 3vh; box-shadow: var(--relieve, 0 8px #152f59);
                 padding: 3vh 3vw; text-align: center; opacity: 0; transform: scale(.5) rotate(-8deg);
                 transition: opacity .3s, transform .45s cubic-bezier(.3, 1.6, .5, 1); }
      .rr-reto.rr-ver { opacity: 1; transform: scale(1) rotate(-1.5deg); }
      .rr-reto-para { font: 3vh var(--titulo, sans-serif); opacity: .8; }
      .rr-reto-nombre { font: 5.5vh var(--titulo, sans-serif); -webkit-text-stroke: .2vh var(--tinta, #152f59); paint-order: stroke; }
      .rr-reto-texto { font: 4.2vh/1.15 var(--titulo, sans-serif); margin-top: 2vh; }
      .rr-votos { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.5vh; min-height: 8vh; }
      .rr-voto { position: relative; }
      .rr-voto img { width: 7vh; height: 7vh; border-radius: 50%; border: .5vh solid; background: #fff; }
      .rr-voto span { position: absolute; right: -1vh; bottom: -1vh; font-size: 3.5vh; }
      .rr-aviso { font: 4.5vh/1.2 var(--titulo, sans-serif); text-align: center; color: #fff; -webkit-text-stroke: .25vh var(--tinta, #152f59);
                  paint-order: stroke; text-shadow: 0 .5vh var(--tinta, #152f59); opacity: 0; transform: scale(.6);
                  transition: opacity .25s, transform .3s cubic-bezier(.3, 1.6, .5, 1); }
      .rr-aviso.rr-ver { opacity: 1; transform: scale(1); }

      /* Tele en vertical */
      @media (max-aspect-ratio: 1/1) {
        .rr-caja { flex-direction: column; gap: 3vh; padding: 11vh 4vw 2vh; }
        .rr-ruleta { --rueda: min(32vh, 76vw); }
        .rr-derecha { width: 88vw; min-height: 34vh; gap: 2vh; }
        .rr-reto { padding: 2vh 4vw; }
        .rr-reto-nombre { font-size: 4vh; }
        .rr-reto-texto { font-size: min(3.2vh, 5.4vw); margin-top: 1vh; }
        .rr-girando { font-size: min(5vh, 8vw); }
        .rr-votos { gap: 1.2vh; min-height: 6vh; }
        .rr-voto img { width: 4.6vh; height: 4.6vh; }
        .rr-voto span { font-size: 2.4vh; }
        .rr-aviso { font-size: min(3.4vh, 5.8vw); }
      }
    </style>
    <div class="rr-caja">
      <div class="rr-izquierda">
        <div class="rr-ronda fj-pastilla"></div>
        <div class="rr-ruleta">
          <div class="rr-flecha"></div>
          <div class="rr-rueda"></div>
          <div class="rr-eje">🎯</div>
        </div>
      </div>
      <div class="rr-derecha">
        <div class="rr-girando"><span>🥁</span><span>¿A quién le tocará…?</span></div>
        <div class="rr-reto">
          <div class="rr-reto-para">Reto para…</div>
          <div class="rr-reto-nombre"></div>
          <div class="rr-reto-texto"></div>
        </div>
        <div class="rr-votos"></div>
        <div class="rr-aviso"></div>
      </div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#6fe3fb', '#1c8fd6'], dibujos: ['diana', 'estrella', 'dado'] });
  el.ronda = ctx.contenedor.querySelector('.rr-ronda');
  el.girando = ctx.contenedor.querySelector('.rr-girando');
  el.rueda = ctx.contenedor.querySelector('.rr-rueda');
  el.reto = ctx.contenedor.querySelector('.rr-reto');
  el.retoNombre = ctx.contenedor.querySelector('.rr-reto-nombre');
  el.retoTexto = ctx.contenedor.querySelector('.rr-reto-texto');
  el.votos = ctx.contenedor.querySelector('.rr-votos');
  el.aviso = ctx.contenedor.querySelector('.rr-aviso');

  // La ruleta: un quesito de color por jugador, con su cara encima
  const quesito = 360 / jugadores.length;
  const trozos = jugadores.map((j, i) => `${j.color} ${i * quesito}deg ${(i + 1) * quesito}deg`);
  el.rueda.style.background = `conic-gradient(${trozos.join(', ')})`;
  jugadores.forEach((j, i) => {
    const cara = document.createElement('div');
    cara.className = 'rr-cara';
    const angulo = (i + 0.5) * quesito;
    // Giramos hasta el centro de su quesito y lo alejamos del centro
    cara.style.transform = `rotate(${angulo}deg) translateY(calc(var(--rueda) * -0.32))`;
    const img = document.createElement('img');
    img.src = j.avatar;
    img.alt = '';
    cara.append(img);
    el.rueda.append(cara);
  });
}

// Las caras de los que votan, con 👍 / 👎 cuando ya han votado (y ❔ si no)
function pintarVotos() {
  el.votos.replaceChildren();
  for (const j of jugadores) {
    if (j === elegido || !conectados.has(j.id)) continue;
    const voto = document.createElement('div');
    voto.className = 'rr-voto';
    const img = document.createElement('img');
    img.src = j.avatar;
    img.alt = '';
    img.style.borderColor = j.color;
    const marca = document.createElement('span');
    // Mientras se vota no enseñamos qué ha votado cada uno, solo si ya ha votado
    marca.textContent = votos[j.id] === undefined ? '❔' : fase === 'resultado' ? (votos[j.id] ? '👍' : '👎') : '✅';
    voto.append(img, marca);
    el.votos.append(voto);
  }
}

function ponerAviso(texto) {
  el.aviso.textContent = texto;
  el.aviso.classList.add('rr-ver');
  pintarVotos();
}

// Desordena una lista (algoritmo de Fisher-Yates)
function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
