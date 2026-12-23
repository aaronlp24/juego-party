// =============================================================
//  YO NUNCA  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - La tele dice una frase: "Yo nunca he… mentido para no ir a un plan".
//    - En el móvil cada uno contesta: "🍺 Yo sí" (lo he hecho → bebo)
//      o "😇 Yo nunca".
//    - Al acabar, la tele enseña quién ha dicho que sí… y esos beben.
//      ¡Quien no contesta a tiempo también bebe!
//    - Al final, la tele dice quién es el más "pecador" de la noche.
//
//  PUNTOS: 20 por cada "Yo sí" (premio a la sinceridad).
//
//  Las frases están en frases.js: ¡añadid las vuestras!
// =============================================================

import { FRASES } from './frases.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';
import { imagenIcono } from '../../comun/iconos.js';

const RONDAS = 6;               // frases por partida
const SEGUNDOS = 15;            // tiempo para contestar
const MS_RESULTADO = 6000;      // cuánto se enseña cada resultado
const MS_FINAL = 5000;          // cuánto se enseña el "más pecador"
const PUNTOS_SI = 20;

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let frases = [];
let ronda = 0;
let respuestas = {};       // { j1: true (yo sí) / false (yo nunca) }
let veces = {};            // { j1: cuántas veces ha dicho "yo sí" }
let conectados = new Set();
let fase = 'contestando';  // 'contestando' → 'resultado' → 'final'
let terminado = false;
let cuenta = null;
let el = {};


export default {
  nombre: 'Yo nunca',
  autor: 'Aaron',
  instrucciones: 'Sale una frase. Si lo has hecho, pulsa «Yo sí». ¡La sinceridad da puntos!',
  beber: 'Los que lo han hecho beben 🍺, y quien no contesta a tiempo, también.', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  // Así sale el botón "✏️ Editar frases" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=yo-nunca', texto: '✏️ Editar frases' },

  // async: antes de empezar lee las frases que se hayan añadido con el editor
  async empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    frases = barajar([...await frasesGuardadas('yo-nunca', FRASES)]).slice(0, RONDAS);
    ronda = 0;
    veces = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    terminado = false;

    dibujarEscena();
    empezarRonda();
  },

  alRecibirInput(idJugador, datos) {
    if (fase !== 'contestando' || datos.accion !== 'boton') return;
    if (respuestas[idJugador] !== undefined) return;
    if (datos.indice !== 0 && datos.indice !== 1) return;
    respuestas[idJugador] = datos.indice === 0;

    ctx.mandarPantalla(idJugador, {
      tipo: 'espera',
      emoji: respuestas[idJugador] ? emojiSi() : '😇',
      texto: respuestas[idJugador] ? 'Ya lo verán todos… 😏' : 'Santo/a…',
    });
    ctx.sonido('tic');
    pintarEsperando();

    if ([...conectados].every((id) => respuestas[id] !== undefined)) {
      cuenta?.parar();
      ensenarResultado();
    }
  },

  actualizar() {},

  haTerminado() {
    return terminado;
  },

  puntos() {
    return Object.fromEntries(jugadores.map((j) => [j.id, veces[j.id] * PUNTOS_SI]));
  },

  limpiar() {
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase === 'contestando' && respuestas[id] === undefined) mandarBotones(id);
  },
};


// =============================================================
//  RONDAS
// =============================================================

function empezarRonda() {
  fase = 'contestando';
  respuestas = {};
  el.numero.textContent = `Frase ${ronda + 1} de ${frases.length}`;
  el.frase.textContent = frases[ronda];
  el.resultado.replaceChildren();
  el.esperando.replaceChildren();
  pintarEsperando();
  aparecer(el.tarjeta, { desde: 'lado' });
  ctx.mensaje('🙊 ¿Lo has hecho? ¡Contesta en el móvil!');
  for (const j of jugadores) mandarBotones(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS, ensenarResultado);
}

// El dibujito de «Yo sí»: 🍺 solo si se bebe
const emojiSi = () => (ctx.beber ? '🍺' : '🙋');

function mandarBotones(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: 'Yo nunca he ' + frases[ronda],
    opciones: [
      { texto: `${emojiSi()} Yo sí`, color: '#ff9f1c' },
      { texto: '😇 Yo nunca', color: '#4cc9f0' },
    ],
  });
}

function ensenarResultado() {
  if (fase !== 'contestando') return;
  fase = 'resultado';

  const siLoHan = jugadores.filter((j) => respuestas[j.id] === true);
  const santos = jugadores.filter((j) => respuestas[j.id] === false);
  // Los conectados que no han contestado: ¡beben igual!
  const callados = jugadores.filter((j) => respuestas[j.id] === undefined && conectados.has(j.id));
  for (const j of siLoHan) veces[j.id]++;

  el.esperando.replaceChildren();
  // En modo 🎉 Normal, los callados solo salen apuntados al lado de los santos
  el.resultado.replaceChildren(
    columna(ctx.beber ? '🍺 ¡Beben!' : '🙋 Yo sí', siLoHan, 'yn-beben', ctx.beber ? callados : []),
    columna('😇 Santos', santos, 'yn-santos', ctx.beber ? [] : callados),
  );
  const beben = ctx.beber ? [...siLoHan, ...callados] : siLoHan;
  if (!beben.length) ctx.mensaje(ctx.beber ? '😇 ¡Nadie bebe! Qué grupo más santo' : '😇 ¡Nadie! Qué grupo más santo');
  else ctx.mensaje(ctx.beber ? `🍺 Beben ${beben.length}` : `🙋 Lo ${beben.length === 1 ? 'ha hecho 1' : `han hecho ${beben.length}`}`);
  ctx.sonido(beben.length ? 'puntos' : 'tic');

  for (const j of jugadores) {
    if (!ctx.beber) {
      const callado = callados.includes(j);
      ctx.mandarPantalla(j.id, {
        tipo: 'espera',
        emoji: callado ? '🤐' : siLoHan.includes(j) ? '🙋' : '😇',
        texto: callado ? 'No has contestado…' : siLoHan.includes(j) ? `¡Pillado/a! +${PUNTOS_SI}` : 'Santo/a…',
      });
      continue;
    }
    const bebe = beben.includes(j);
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: bebe ? '🍺' : '😇',
      texto: bebe ? (callados.includes(j) ? '¡No has contestado! Bebes igual' : '¡A beber!') : 'Esta vez te libras',
    });
  }

  ctx.esperar(MS_RESULTADO, () => {
    ronda++;
    if (ronda < frases.length) empezarRonda();
    else ensenarFinal();
  });
}

// Al final: quién ha dicho "yo sí" más veces
function ensenarFinal() {
  fase = 'final';
  const maximo = Math.max(...Object.values(veces));
  const pecadores = jugadores.filter((j) => veces[j.id] === maximo);
  el.numero.textContent = '¡Fin!';
  el.intro.textContent = maximo > 0 ? `${pecadores.length > 1 ? 'Los más pecadores' : 'El más pecador'} de la noche…` : 'Sois todos unos santos…';
  el.frase.textContent = maximo > 0 ? `${unirNombres(pecadores.map((j) => j.nombre))} 😈` : '😇😇😇';
  aparecer(el.tarjeta);
  el.resultado.replaceChildren(maximo > 0 ? columna(`${maximo} de ${frases.length}`, pecadores, 'yn-beben') : '');
  ctx.mensaje('😈 ¡El más pecador!');
  ctx.sonido('fanfarria');
  if (maximo > 0) ctx.confeti({ colores: pecadores.map((j) => j.color) });
  ctx.esperar(MS_FINAL, () => {
    terminado = true;
  });
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  ctx.contenedor.innerHTML = `
    <style>
      .yn-caja { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
                 justify-content: center; gap: 3vh; padding: 10vh 4vw 4vh; box-sizing: border-box;
                 color: var(--tinta, #152f59); text-align: center; }
      .yn-tarjeta { background: #fff; border: var(--borde, 5px solid #152f59); border-radius: 3vh;
                    box-shadow: var(--relieve, 0 8px #152f59); padding: 3vh 4vw; max-width: 80vw; transform: rotate(-1deg); }
      .yn-intro { font: 4vh var(--titulo, sans-serif); color: #e63946; }
      .yn-frase { font: 6vh/1.1 var(--titulo, sans-serif); margin-top: 1vh; }
      .yn-esperando { display: flex; flex-wrap: wrap; justify-content: center; gap: 2vh 2vw; }
      .yn-esperando:empty { display: none; }
      /* Los que piensan se balancean; al contestar dan un salto y se quedan con su ✅ */
      .yn-esperando .yn-persona { position: relative; padding: 1vh 1.2vh; min-width: 11vh; background: #fff; border: .45vh solid var(--tinta, #152f59);
                          border-radius: 2.2vh; box-shadow: 0 .5vh var(--tinta, #152f59); transition: background .3s; }
      .yn-esperando .yn-persona img { animation: yn-piensa 1.6s ease-in-out infinite alternate; }
      .yn-esperando .yn-persona:nth-child(even) img { animation-delay: -.8s; }
      .yn-esperando .yn-listo { background: var(--sol, #ffda38); animation: yn-hop .45s ease-out; }
      .yn-esperando .yn-listo img { animation: none; }
      .yn-esperando .yn-listo::after { content: ''; width: 1.2em; height: 1.2em; background: ${imagenIcono('✅')} center / contain no-repeat; position: absolute; top: -1.6vh; right: -1.4vh; font-size: 3.4vh; }
      @keyframes yn-piensa { from { transform: rotate(-8deg); } to { transform: rotate(8deg) translateY(-.4vh); } }
      @keyframes yn-hop { 40% { transform: translateY(-3vh) scale(1.08); } }
      .yn-resultado { display: flex; gap: 3vw; justify-content: center; align-items: stretch; }
      .yn-columna { min-width: 28vw; padding: 2vh 2vw; border-radius: 3vh; border: .5vh solid var(--tinta, #152f59);
                    box-shadow: 0 .7vh var(--tinta, #152f59); animation: yn-entra .4s cubic-bezier(.3, 1.6, .5, 1); }
      .yn-beben { background: #ffd166; }
      .yn-santos { background: #caf0f8; }
      .yn-columna h2 { margin: 0 0 1.5vh; font: 4.2vh var(--titulo, sans-serif); }
      .yn-lista { display: flex; flex-wrap: wrap; gap: 1.5vh 1.5vw; justify-content: center; }
      .yn-persona { display: flex; flex-direction: column; align-items: center; gap: .5vh; font: 2.3vh var(--titulo, sans-serif); }
      .yn-persona img { width: 9vh; height: 9vh; border-radius: 50%; border: .6vh solid; background: #fff; }
      .yn-beben .yn-persona img { animation: yn-salta .5s ease-in-out infinite alternate; }
      .yn-callado { font-size: 1.8vh; opacity: .8; }
      .yn-nadie { font: 2.6vh var(--titulo, sans-serif); opacity: .6; }
      @keyframes yn-entra { from { transform: scale(.5); opacity: 0; } }
      @keyframes yn-salta { to { transform: translateY(-1vh) rotate(6deg); } }

      /* Tele en vertical */
      @media (max-aspect-ratio: 1/1) {
        .yn-caja { padding-top: 16vh; gap: 2.4vh; }
        .yn-tarjeta { max-width: 88vw; }
        .yn-intro { font-size: 2.8vh; }
        .yn-frase { font-size: min(3.8vh, 6.6vw); }
        .yn-resultado { flex-direction: column; gap: 2vh; width: 88vw; }
        .yn-persona img { width: 6.5vh; height: 6.5vh; }
        .yn-persona { font-size: 1.8vh; }
        .yn-esperando .yn-persona { min-width: 9vh; }
      }
    </style>
    <div class="yn-caja">
      <div class="yn-numero fj-pastilla"></div>
      <div class="yn-tarjeta">
        <div class="yn-intro">Yo nunca he…</div>
        <div class="yn-frase"></div>
      </div>
      <div class="yn-esperando"></div>
      <div class="yn-resultado"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#ff9ddb', '#b557ea'], dibujos: [ctx.beber ? 'jarra' : 'pregunta', 'halo', 'corazon'] });
  el.numero = ctx.contenedor.querySelector('.yn-numero');
  el.tarjeta = ctx.contenedor.querySelector('.yn-tarjeta');
  el.intro = ctx.contenedor.querySelector('.yn-intro');
  el.frase = ctx.contenedor.querySelector('.yn-frase');
  el.esperando = ctx.contenedor.querySelector('.yn-esperando');
  el.resultado = ctx.contenedor.querySelector('.yn-resultado');
}

// Mientras se contesta: las caras se encienden cuando alguien ya ha contestado
function pintarEsperando() {
  // La primera vez de cada frase creamos las tarjetitas; luego solo cambia quién está listo
  if (!el.esperando.children.length) {
    jugadores.forEach((j, i) => {
      const persona = document.createElement('div');
      const nombre = document.createElement('span');
      nombre.textContent = j.nombre;          // textContent: ¡nunca innerHTML con nombres!
      persona.append(imagenAvatar(j), nombre);
      el.esperando.append(persona);
      aparecer(persona, { retraso: 250 + i * 60 });
    });
  }
  jugadores.forEach((j, i) => {
    el.esperando.children[i].className = 'yn-persona' + (respuestas[j.id] !== undefined ? ' yn-listo' : '');
  });
}

// Una columna del resultado con un título y la gente que va en ella
function columna(titulo, gente, clase, callados = []) {
  const caja = document.createElement('div');
  caja.className = 'yn-columna ' + clase;
  const h2 = document.createElement('h2');
  h2.textContent = titulo;
  const lista = document.createElement('div');
  lista.className = 'yn-lista';
  for (const j of [...gente, ...callados]) {
    const persona = document.createElement('div');
    persona.className = 'yn-persona';
    const nombre = document.createElement('span');
    nombre.textContent = j.nombre;              // textContent: ¡nunca innerHTML con nombres!
    persona.append(imagenAvatar(j), nombre);
    if (callados.includes(j)) {
      const nota = document.createElement('span');
      nota.className = 'yn-callado';
      nota.textContent = '(no ha contestado)';
      persona.append(nota);
    }
    lista.append(persona);
  }
  if (gente.length + callados.length === 0) {
    const nadie = document.createElement('div');
    nadie.className = 'yn-nadie';
    nadie.textContent = 'Nadie';
    lista.append(nadie);
  }
  caja.append(h2, lista);
  return caja;
}

function imagenAvatar(j) {
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  img.style.borderColor = j.color;
  return img;
}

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
