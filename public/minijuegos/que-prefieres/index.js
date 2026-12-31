// =============================================================
//  ¿QUÉ PREFIERES?  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - La tele enseña dos opciones, a cuál peor.
//    - Cada uno vota en secreto en su móvil.
//    - Se enseña quién ha votado qué: ¡la minoría bebe!
//      Si empatan, beben todos. Si estáis todos de acuerdo, no bebe nadie.
//      Quien no vota a tiempo, bebe.
//    - Al final, la tele dice quién es el más rarito del grupo.
//
//  PUNTOS: 12 por estar con la mayoría y 6 si hay empate.
//
//  Los dilemas están en dilemas.js: ¡añadid los vuestros!
// =============================================================

import { DILEMAS } from './dilemas.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { sacarSinRepetir } from '../../comun/sin-repetir.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const RONDAS = 8;               // dilemas por partida
const SEGUNDOS = 15;            // tiempo para votar
const MS_RESULTADO = 6500;      // cuánto se enseña quién ha votado qué
const MS_FINAL = 5500;          // cuánto se enseña el más rarito
const PUNTOS_MAYORIA = 12;
const PUNTOS_EMPATE = 6;
const COLORES_OPCION = ['#3a86ff', '#ff5d73'];   // la de la izquierda y la de la derecha

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let dilemas = [];               // [['Una cosa', 'La otra'], …]
let ronda = 0;
let votos = {};                 // { j1: 0 (izquierda) / 1 (derecha) }
let puntos = {};
let raros = {};                 // { j1: cuántas veces se ha quedado en minoría }
let conectados = new Set();
let fase = 'votando';           // 'votando' → 'resultado' → 'final'
let terminado = false;
let cuenta = null;
let el = {};

// 'Una cosa / La otra' → ['Una cosa', 'La otra'] (o null si está mal escrito)
function partir(texto) {
  const opciones = texto.split(' / ').map((o) => o.trim());
  return opciones.length === 2 && opciones.every(Boolean) ? opciones : null;
}

export default {
  nombre: '¿Qué prefieres?',
  autor: 'Aaron',
  instrucciones: 'Dos opciones, a cuál peor. Vota en secreto en tu móvil: ¡gana puntos quien está con la mayoría!',
  beber: 'La minoría bebe 🍺, y si hay empate, ¡todos!', // solo sale en modo 🍺 Beber
  jugadores: { min: 3, max: 8 },
  equipos: 'no',
  editor: { enlace: '/editor-frases/?juego=que-prefieres', texto: '✏️ Editar dilemas' },

  // async: antes de empezar lee los dilemas que se hayan añadido con el editor
  async empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    const buenos = (await frasesGuardadas('que-prefieres', DILEMAS)).filter(partir);
    dilemas = sacarSinRepetir(buenos.length ? buenos : DILEMAS, RONDAS).map(partir);
    ronda = 0;
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    raros = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    terminado = false;
    dibujarEscena();
    empezarRonda();
  },

  alRecibirInput(id, datos) {
    if (fase !== 'votando' || datos.accion !== 'boton') return;
    if (votos[id] !== undefined || (datos.indice !== 0 && datos.indice !== 1)) return;
    votos[id] = datos.indice;
    ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🤫', texto: 'Votado. ¡No digas nada!' });
    ctx.sonido('tic');
    pintarEsperando();
    mirarSiEstanTodos();
  },

  actualizar() {},
  haTerminado: () => terminado,
  puntos: () => ({ ...puntos }),
  limpiar() { el = {}; },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    mirarSiEstanTodos();
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase === 'votando' && votos[id] === undefined) mandarBotones(id);
  },
};


// =============================================================
//  RONDAS
// =============================================================

function empezarRonda() {
  fase = 'votando';
  votos = {};
  el.numero.textContent = `Dilema ${ronda + 1} de ${dilemas.length}`;
  // Si las dos son cortas, más grandes
  const corto = dilemas[ronda].every((opcion) => opcion.length < 34);
  el.lados.forEach((lado, i) => {
    lado.className = 'qp-lado' + (corto ? ' qp-corto' : '');
    lado.querySelector('.qp-texto').textContent = dilemas[ronda][i];
    lado.querySelector('.qp-votos').replaceChildren();
    lado.querySelector('.qp-cuantos').textContent = '';
    aparecer(lado, { desde: 'abajo', retraso: i * 150 });
  });
  el.o.textContent = 'o';
  el.esperando.replaceChildren();
  pintarEsperando();
  ctx.mensaje('🤔 ¡Vota en el móvil!');
  for (const j of jugadores) mandarBotones(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS, ensenarResultado);
}

function mandarBotones(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: '¿Qué prefieres?',
    opciones: dilemas[ronda].map((texto, i) => ({ texto, color: COLORES_OPCION[i] })),
  });
}

function mirarSiEstanTodos() {
  if (fase !== 'votando' || !conectados.size) return;
  if (![...conectados].every((id) => votos[id] !== undefined)) return;
  cuenta?.parar();
  ensenarResultado();
}

function ensenarResultado() {
  if (fase !== 'votando') return;
  fase = 'resultado';

  const grupos = [0, 1].map((i) => jugadores.filter((j) => votos[j.id] === i));
  const callados = jugadores.filter((j) => votos[j.id] === undefined && conectados.has(j.id));
  const empate = grupos[0].length === grupos[1].length;
  const minoria = empate ? -1 : grupos[0].length < grupos[1].length ? 0 : 1;
  const enMinoria = empate ? [] : grupos[minoria];
  const beben = [...(empate ? grupos.flat() : enMinoria), ...callados];

  for (const j of grupos.flat()) {
    if (empate) puntos[j.id] += PUNTOS_EMPATE;
    else if (enMinoria.includes(j)) raros[j.id]++;
    else puntos[j.id] += PUNTOS_MAYORIA;
  }

  // Las caras de cada uno en su lado
  el.esperando.replaceChildren();
  el.lados.forEach((lado, i) => {
    lado.classList.toggle('qp-gana', !empate && i !== minoria);
    lado.classList.toggle('qp-pierde', i === minoria);
    lado.querySelector('.qp-cuantos').textContent = `${grupos[i].length} ${grupos[i].length === 1 ? 'voto' : 'votos'}`;
    lado.querySelector('.qp-votos').replaceChildren(...grupos[i].map(persona));
  });
  // Quien no ha votado sale debajo, apuntado
  el.esperando.replaceChildren(...callados.map((j) => {
    const p = persona(j);
    p.classList.add('qp-callado');
    p.querySelector('span').textContent = `${j.nombre}: no ha votado`;
    return p;
  }));

  const nombres = unirNombres(beben.map((j) => j.nombre));
  let texto;
  if (empate && grupos[0].length) texto = ctx.beber ? '🍺 ¡Empate! ¡Beben todos!' : '🤝 ¡Empate!';
  else if (ctx.beber && beben.length) texto = `🍺 ${beben.length === 1 ? 'Bebe' : 'Beben'} ${nombres}`;
  else if (!ctx.beber && enMinoria.length) texto = `😏 ${enMinoria.length === 1 ? 'El rarito' : 'Los raritos'}: ${unirNombres(enMinoria.map((j) => j.nombre))}`;
  else texto = '🤝 ¡Todos de acuerdo!';
  ctx.mensaje(texto);
  ctx.sonido('puntos');

  for (const j of jugadores) {
    const callado = votos[j.id] === undefined;
    const raro = enMinoria.includes(j);
    const bebe = ctx.beber && beben.includes(j);
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: bebe ? '🍺' : callado ? '🤐' : raro ? '😏' : '😎',
      texto: callado ? `No has votado…${bebe ? ' ¡Bebes!' : ''}`
        : empate ? `¡Empate! +${PUNTOS_EMPATE}${bebe ? '\n¡A beber todos!' : ''}`
        : raro ? `Estás en minoría${bebe ? '\n¡A beber!' : ''}` : `Con la mayoría\n+${PUNTOS_MAYORIA}`,
    });
  }

  ctx.esperar(MS_RESULTADO, () => {
    ronda++;
    if (ronda < dilemas.length) empezarRonda();
    else ensenarFinal();
  });
}

// Al final: quién se ha quedado más veces en minoría
function ensenarFinal() {
  fase = 'final';
  const maximo = Math.max(...Object.values(raros));
  const raritos = maximo ? jugadores.filter((j) => raros[j.id] === maximo) : [];
  el.numero.textContent = '¡Fin!';
  el.dilema.hidden = true;
  el.final.hidden = false;
  el.final.querySelector('.qp-final-titulo').textContent = !maximo ? 'Pensáis todos igual…'
    : raritos.length > 1 ? 'Los más raritos del grupo' : 'El más rarito del grupo';
  el.final.querySelector('.qp-votos').replaceChildren(...raritos.map(persona));
  el.final.querySelector('.qp-cuantos').textContent = maximo
    ? `${maximo} ${maximo === 1 ? 'vez' : 'veces'} en minoría` : '¡Qué miedo dais!';
  el.esperando.replaceChildren();
  aparecer(el.final);
  ctx.mensaje(maximo ? '😏 ¿Quién es el más rarito?' : '🤝 ¡Sois clavados!');
  ctx.sonido('fanfarria');
  if (maximo) ctx.confeti({ colores: raritos.map((j) => j.color) });
  for (const j of jugadores) {
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: raritos.includes(j) ? '😏' : '😎',
      texto: raritos.includes(j) ? '¡Eres el más rarito!' : `${puntos[j.id]} puntos`,
    });
  }
  ctx.esperar(MS_FINAL, () => { terminado = true; });
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  ctx.contenedor.innerHTML = `
    <style>
      .qp-caja { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
                 justify-content: center; gap: 2.6vh; padding: 11vh 4vw 3vh; box-sizing: border-box;
                 color: var(--tinta); text-align: center; }
      .qp-caja [hidden] { display: none; }
      .qp-dilema { position: relative; display: flex; gap: 3vw; width: 100%; flex: 1; min-height: 0; max-height: 58vh; }
      .qp-lado { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
                 gap: 2vh; padding: 3vh 3vw; box-sizing: border-box; background: var(--qp-color); border: var(--borde);
                 border-radius: 4vh; box-shadow: var(--relieve); transition: flex-grow .6s cubic-bezier(.3, 1.4, .5, 1), background .5s; }
      .qp-corto .qp-texto { font-size: 7.4vh; }
      .qp-texto { font: 400 5.6vh/1.12 var(--titulo); color: #fff; -webkit-text-stroke: .14em var(--tinta);
                  paint-order: stroke fill; text-wrap: balance; overflow-wrap: anywhere; }
      .qp-lado.qp-gana { flex-grow: 1.35; }
      .qp-lado.qp-pierde { background: color-mix(in srgb, var(--qp-color) 55%, #6b7690); }
      .qp-cuantos { font: 400 3.2vh var(--titulo); color: #fff; -webkit-text-stroke: .16em var(--tinta); paint-order: stroke fill; }
      .qp-cuantos:empty, .qp-votos:empty { display: none; }
      /* La «o» del centro */
      .qp-o { position: absolute; left: 50%; top: 50%; translate: -50% -50%; z-index: 1; display: grid; place-items: center;
              width: 12vh; height: 12vh; font: 400 8.4vh/1 var(--titulo); padding-bottom: 1.6vh; box-sizing: border-box;
              background: var(--sol); border: var(--borde); border-radius: 50%; box-shadow: var(--relieve);
              animation: qp-late 1.1s ease-in-out infinite alternate; }
      .qp-dilema:has(.qp-cuantos:not(:empty)) .qp-o { opacity: 0; scale: 0; transition: .3s; }
      @keyframes qp-late { from { transform: rotate(-8deg); } to { transform: rotate(8deg) scale(1.06); } }
      .qp-votos { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.2vh 1.4vh; }
      .qp-persona { display: flex; flex-direction: column; align-items: center; gap: .4vh; font: 400 2.2vh var(--titulo);
                    padding: .8vh 1.1vh; background: #fff; border: .4vh solid var(--tinta); border-radius: 2vh; box-shadow: 0 .4vh var(--tinta); }
      .qp-persona img { width: 7.4vh; height: 7.4vh; border-radius: 50%; border: .5vh solid; background: #fff; box-sizing: border-box; }
      /* Abajo, mientras se vota: las caras se ponen amarillas al votar */
      .qp-esperando { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.2vh 1.4vh; min-height: 13vh; }
      .qp-esperando .qp-listo { background: var(--sol); animation: qp-hop .45s ease-out; }
      .qp-esperando .qp-callado { flex-direction: row; align-self: center; }
      .qp-esperando .qp-callado img { width: 5vh; height: 5vh; }
      @keyframes qp-hop { 40% { transform: translateY(-2.4vh) scale(1.08); } }
      .qp-final { display: flex; flex-direction: column; align-items: center; gap: 2.4vh; padding: 4vh 5vw; background: #fff;
                  border: var(--borde); border-radius: 4vh; box-shadow: var(--relieve); max-width: 84vw; box-sizing: border-box; }
      .qp-final-titulo { font: 400 6vh/1.1 var(--titulo); }
      .qp-final .qp-cuantos { color: inherit; -webkit-text-stroke: 0; }
      .qp-final .qp-persona { font-size: 3.2vh; animation: qp-late .6s ease-in-out infinite alternate; }
      .qp-final .qp-persona img { width: 15vh; height: 15vh; }
      .qp-final:has(.qp-persona:nth-child(5)) .qp-persona img { width: 9vh; height: 9vh; }

      /* Tele en vertical: una opción encima de la otra */
      @media (max-aspect-ratio: 1/1) {
        .qp-caja { padding-top: 13vh; }
        .qp-dilema { flex-direction: column; gap: 3vh; max-height: 72vh; }
        .qp-lado { flex: 1 1 auto; padding: 1.6vh 4vw; gap: 1.4vh; }
        .qp-lado .qp-texto { font-size: min(4.4vh, 7vw); }
        .qp-o { width: 9vh; height: 9vh; font-size: 6.4vh; }
        .qp-cuantos { font-size: 2.4vh; }
        .qp-persona { font-size: 1.5vh; padding: .5vh .9vh; }
        .qp-persona img { width: 4.2vh; height: 4.2vh; }
        .qp-esperando { min-height: 0; }
        .qp-esperando:empty { display: none; }
        .qp-final-titulo { font-size: min(4.4vh, 7vw); }
        .qp-final .qp-persona img { width: 11vh; height: 11vh; }
      }
    </style>
    <div class="qp-caja">
      <div class="qp-numero fj-pastilla"></div>
      <div class="qp-dilema">
        ${COLORES_OPCION.map((color) => `
          <div class="qp-lado" style="--qp-color: ${color}">
            <div class="qp-texto"></div><div class="qp-cuantos"></div><div class="qp-votos"></div>
          </div>`).join('')}
        <div class="qp-o">o</div>
      </div>
      <div class="qp-final" hidden>
        <div class="qp-final-titulo"></div><div class="qp-votos"></div><div class="qp-cuantos"></div>
      </div>
      <div class="qp-esperando"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#ffd0d9', '#ef7f98'], dibujos: ['pregunta', ctx.beber ? 'jarra' : 'corazon', 'rayo'] });
  const uno = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    numero: uno('.qp-numero'), dilema: uno('.qp-dilema'), o: uno('.qp-o'), final: uno('.qp-final'), esperando: uno('.qp-esperando'),
    lados: [...ctx.contenedor.querySelectorAll('.qp-lado')],
  };
}

// Mientras se vota: las caras se encienden cuando alguien ya ha votado
function pintarEsperando() {
  if (!el.esperando.children.length) el.esperando.append(...jugadores.map(persona));
  jugadores.forEach((j, i) => el.esperando.children[i].classList.toggle('qp-listo', votos[j.id] !== undefined));
}

// La cara y el nombre de un jugador
function persona(j) {
  const caja = document.createElement('div');
  caja.className = 'qp-persona';
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  img.style.borderColor = j.color;
  const nombre = document.createElement('span');
  nombre.textContent = j.nombre;          // textContent: ¡nunca innerHTML con nombres!
  caja.append(img, nombre);
  return caja;
}

// ['Ana', 'Jan', 'Ian'] → 'Ana, Jan y Ian'
function unirNombres(nombres) {
  return nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres.at(-1) : nombres[0] || '';
}
