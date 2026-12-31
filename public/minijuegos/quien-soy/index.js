// =============================================================
//  ¿QUIÉN SOY?
//
//  CÓMO SE JUEGA:
//    - Se vota la temática (animales, objetos, famosos…).
//    - «¡Aaron, no mires!»: Aaron se tapa los ojos y en la tele sale su
//      personaje, para que lo vean los demás. Así con todos.
//    - Por turnos, cada uno pregunta en voz alta «¿Soy…?». Los demás contestan
//      desde el móvil: «Sí» (sigue preguntando) o «No» (le toca a otro).
//    - Si lo adivina, pulsan «¡Lo ha acertado!».
//    - Se acaba cuando solo queda uno sin adivinarlo, o a los 6 minutos.
//
//  SI A ALGUIEN SE LE VA EL MÓVIL no pasa nada: la partida la lleva la tele. Se
//  salta su turno hasta que vuelva, y basta con que conteste uno de los demás.
//
//  PUNTOS: 100 el primero que lo adivina, 88 el segundo, 76 el tercero…
//
//  Los personajes están en personajes.js (y se pueden editar desde ⚙️ Configurar).
// =============================================================

import { PERSONAJES, TEMAS } from './personajes.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { sacarSinRepetir } from '../../comun/sin-repetir.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const SEGUNDOS_VOTAR = 12;
const SEGUNDOS_TAPARSE = 4;     // para darse la vuelta
const SEGUNDOS_VER = 5;         // lo que se ve su personaje en la tele
const MS_YA = 1800;             // «¡Ya puedes mirar!»
const SEGUNDOS_PREGUNTA = 35;   // para hacer una pregunta y que le contesten
const SEGUNDOS_TICTAC = 5;
const MAX_SEGUIDAS = 3;         // con tantos «sí» seguidos, le toca a otro
const SEGUNDOS_PARTIDA = 360;   // a los 6 minutos se acaba (al terminar el turno)
const MS_RESPUESTA = 1700;
const MS_ACERTADO = 4000;
const MS_VUELVE = 7000;         // lo que se espera a quien se desconecta en su turno
const MS_FINAL = 8000;
const TEMAS_A_VOTAR = 4;
const DE_TODO = { emoji: '🎲', nombre: 'De todo' };
const LOS_VUESTROS = '✨';      // la temática de los que no llevan emoji (los del editor)
const VERDE = '#35c987';
const ROJO = '#ff5d73';
const MORADO = '#8b6cff';

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let fase = 'votar';        // 'votar' → 'tema' → 'repartir' → 'turno' ⇄ 'respuesta' → 'final'
let mazos = new Map();     // { '🐔': ['Pingüino', …] }
let opciones = [];         // las temáticas que se votan
let votos = {};
let personajes = {};       // { j1: 'Pingüino' }
let orden = [];            // ids, en el orden en que juegan
let quien = null;          // id de a quien le toca (o a quien se le reparte)
let puesto = -1;           // por dónde vamos en "orden"
let seguidas = 0;          // «sí» seguidos en este turno
let preguntas = {};        // { j1: cuántas ha hecho }
let acertados = [];        // ids de los que ya saben quién son, en orden
let confirmando = new Set(); // ids que han pulsado «¡Lo ha acertado!» y falta el «¿seguro?»
let tiempo = 0;            // segundos que llevamos preguntando
let ultimoTic = 0;
let terminado = false;
let cuenta = null;
let paso = 0;              // sube cada vez que cambia algo (para no hacer caso a esperas viejas)
let el = {};


export default {
  nombre: '¿Quién soy?',
  autor: 'Aaron',
  instrucciones: 'Todos ven tu personaje menos tú. Haz preguntas de sí o no y adivina quién eres.',
  beber: 'Quien se quede sin adivinarlo, bebe 🍺.',
  jugadores: { min: 2, max: 8 },

  // Así sale el botón "✏️ Editar personajes" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=quien-soy', texto: '✏️ Editar personajes' },

  async empezar(lista, herramientas) {
    ctx = herramientas;
    const todos = await frasesGuardadas('quien-soy', PERSONAJES);
    if (ctx !== herramientas) return; // lo han cortado (Esc) mientras cargaba

    jugadores = lista;
    conectados = new Set(jugadores.map((j) => j.id));
    votos = {};
    personajes = {};
    orden = barajar(jugadores.map((j) => j.id));
    quien = null;
    puesto = -1;
    seguidas = 0;
    preguntas = Object.fromEntries(orden.map((id) => [id, 0]));
    acertados = [];
    confirmando = new Set();
    tiempo = 0;
    terminado = false;
    cuenta = null;
    paso = 0;
    prepararMazos(todos);
    dibujarEscena();
    votar();
  },

  alRecibirInput(id, datos) {
    if (datos?.accion !== 'boton') return;
    if (fase === 'votar') {
      if (votos[id] !== undefined || !opciones[datos.indice]) return;
      votos[id] = datos.indice;
      ctx.mandarPantalla(id, pantallaDe(id));
      pintarVotos();
      mirarSiHanVotado();
    } else if (fase === 'turno' && id !== quien) {
      contestar(id, datos.indice);
    }
  },

  actualizar(dt) {
    if (fase === 'turno' || fase === 'respuesta') tiempo += dt;
    if (fase !== 'turno' || !cuenta) return;
    const queda = Math.ceil(cuenta.restante());
    if (queda === ultimoTic || queda > SEGUNDOS_TICTAC || queda < 1) return;
    ultimoTic = queda;
    ctx.sonido('tic');
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    return Object.fromEntries(jugadores.map((j) => {
      const lugar = acertados.indexOf(j.id);
      return [j.id, lugar < 0 ? 0 : 100 - 12 * lugar];
    }));
  },

  limpiar() {
    cuenta?.parar();
    cuenta = null;
    ctx = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    confirmando.delete(id);
    pintarFichas();
    if (fase === 'votar') mirarSiHanVotado();
    if (fase === 'turno' && id === quien) {
      ctx.mensaje(`📵 Esperamos a ${datosDe(id).nombre}…`);
      const este = paso;
      ctx.esperar(MS_VUELVE, () => { if (paso === este && !conectados.has(id)) siguienteTurno(); });
    }
  },
  alVolverJugador(id) {
    conectados.add(id);
    pintarFichas();
    if (fase === 'turno' && id === quien) ctx.mensaje(mensajeTurno());
    ctx.mandarPantalla(id, pantallaDe(id));
  },
};


// =============================================================
//  LAS PANTALLAS DE LOS MÓVILES
//  Aquí se decide qué ve cada uno en cada momento.
// =============================================================

function pantallaDe(id) {
  const espera = (emoji, texto) => ({ tipo: 'espera', emoji, texto });
  const nombre = quien && datosDe(quien).nombre;

  if (fase === 'votar') {
    if (votos[id] !== undefined) return espera('✅', opciones[votos[id]].nombre);
    return { tipo: 'botones', titulo: '¿Qué vais a ser?', opciones: opciones.map((o) => `${o.emoji} ${o.nombre}`) };
  }
  if (fase === 'repartir') {
    return id === quien ? espera('🙈', '¡No mires la tele!\nTus amigos te avisan') : espera('🤫', `Mirad quién es ${nombre}\n¡y que no se entere!`);
  }
  if (fase === 'turno') {
    if (id === quien) return espera('🤔', '¡Te toca!\nPregunta en voz alta: «¿Soy…?»');
    if (confirmando.has(id)) {
      return {
        tipo: 'botones', titulo: `¿Seguro que ha dicho «${personajes[quien]}»?`,
        opciones: [{ texto: '🎉 ¡Sí, acertado!', color: MORADO }, { texto: '↩️ No, volver', color: '#8a97ad' }],
      };
    }
    return {
      tipo: 'botones', titulo: `${nombre} es: ${personajes[quien]}`,
      opciones: [{ texto: '✅ Sí', color: VERDE }, { texto: '❌ No', color: ROJO }, { texto: '🎉 ¡Lo ha acertado!', color: MORADO }],
    };
  }
  if (fase === 'final') {
    const lugar = acertados.indexOf(id);
    if (lugar >= 0) return espera('🎉', `¡Eras ${enFrase(personajes[id])}!\nLo has adivinado el ${lugar + 1}.º`);
    return espera(ctx.beber ? '🍺' : '😅', `Eras ${enFrase(personajes[id])}\n${ctx.beber ? '¡Te toca beber!' : '¡Otra vez será!'}`);
  }
  return espera('👀', '¡Mira la tele!');
}

function mandarPantallas() {
  for (const id of conectados) ctx.mandarPantalla(id, pantallaDe(id));
}


// =============================================================
//  1. LA TEMÁTICA
// =============================================================

function prepararMazos(todos) {
  mazos = new Map();
  for (const entero of todos) {
    const emoji = Object.keys(TEMAS).find((e) => entero.startsWith(e));
    const tema = emoji || LOS_VUESTROS;
    if (!mazos.has(tema)) mazos.set(tema, []);
    mazos.get(tema).push(emoji ? entero.slice(emoji.length).trim() : entero.trim());
  }
}

function votar() {
  fase = 'votar';
  // Solo temáticas con personajes para todos. La última opción, siempre «De todo».
  const posibles = [...mazos.keys()].filter((e) => mazos.get(e).length >= jugadores.length);
  opciones = sacarSinRepetir(posibles, TEMAS_A_VOTAR).map((emoji) => ({ emoji, nombre: TEMAS[emoji] || 'Los vuestros' }));
  opciones.push(DE_TODO);

  el.pastilla.textContent = '🤔 ¿Quién soy?';
  el.titulo.textContent = '¿Qué vais a ser?';
  aparecer(el.titulo);
  el.temas.replaceChildren(...opciones.map((o, i) => {
    const caja = crear('div', 'qs-tema');
    caja.append(crear('span', 'qs-emoji', o.emoji), crear('span', '', o.nombre), crear('div', 'qs-votos'));
    aparecer(caja, { retraso: i * 90 });
    return caja;
  }));
  ctx.mensaje('🗳️ Votad en el móvil');
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_VOTAR, elegirTema);
}

function pintarVotos() {
  opciones.forEach((_, i) => {
    const caras = jugadores.filter((j) => votos[j.id] === i).map((j) => cara(j));
    el.temas.children[i].lastChild.replaceChildren(...caras);
  });
}

function mirarSiHanVotado() {
  if (Object.keys(votos).length && [...conectados].every((id) => votos[id] !== undefined)) elegirTema();
}

function elegirTema() {
  if (fase !== 'votar') return;
  cuenta?.parar();
  fase = 'tema';
  const total = opciones.map((_, i) => Object.values(votos).filter((v) => v === i).length);
  const ganadoras = opciones.filter((_, i) => total[i] === Math.max(...total));
  const tema = barajar(ganadoras)[0]; // si empatan, una al azar

  const mazo = tema === DE_TODO ? [...mazos.values()].flat() : mazos.get(tema.emoji);
  const elegidos = sacarSinRepetir([...new Set(mazo)], jugadores.length);
  orden.forEach((id, i) => { personajes[id] = elegidos[i % elegidos.length]; });

  [...el.temas.children].forEach((caja, i) => caja.classList.add(opciones[i] === tema ? 'qs-elegido' : 'qs-apagado'));
  el.titulo.textContent = `${tema.emoji} ¡${tema.nombre}!`;
  el.pastilla.textContent = `${tema.emoji} ${tema.nombre}`;
  aparecer(el.titulo);
  ctx.sonido('puntos');
  ctx.mensaje('');
  mandarPantallas();
  ctx.esperar(2300, repartir);
}


// =============================================================
//  2. ¡NO MIRES!
// =============================================================

function repartir() {
  puesto++;
  // A quien se ha ido no hace falta enseñarlo: si vuelve, a los demás les sale en el móvil
  while (puesto < orden.length && !conectados.has(orden[puesto])) puesto++;
  if (puesto >= orden.length) {
    puesto = -1;
    return siguienteTurno();
  }
  fase = 'repartir';
  quien = orden[puesto];
  const j = datosDe(quien);
  el.caja.className = 'qs qs-tapado';
  el.caja.style.setProperty('--suyo', j.color);
  el.avatar.src = j.avatar;
  el.cartel.textContent = '🙈';
  el.titulo.textContent = `¡${j.nombre}, no mires!`;
  aparecer(el.titulo);
  aparecer(el.persona);
  ctx.mensaje('🙈 Date la vuelta o tápate los ojos');
  ctx.sonido('tic', { velocidad: 0.7 });
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_TAPARSE, ensenar);
}

function ensenar() {
  const j = datosDe(quien);
  el.caja.className = 'qs qs-secreto';
  el.titulo.textContent = `${j.nombre} es…`;
  el.cartel.textContent = personajes[quien];
  aparecer(el.cartel);
  ctx.mensaje('🤫 ¡Que no se entere!');
  cuenta = ctx.cuentaAtras(SEGUNDOS_VER, () => {
    el.caja.className = 'qs qs-tapado';
    el.cartel.textContent = '?';
    el.titulo.textContent = `¡${j.nombre}, ya puedes mirar!`;
    aparecer(el.titulo);
    ctx.mensaje('👀 ¡Ya!');
    ctx.sonido('go');
    ctx.esperar(MS_YA, repartir);
  });
}


// =============================================================
//  3. LAS PREGUNTAS
// =============================================================

const pendientes = () => orden.filter((id) => conectados.has(id) && !acertados.includes(id));
const mensajeTurno = () => `🤔 ${datosDe(quien).nombre} pregunta: «¿Soy…?»`;

function siguienteTurno() {
  paso++;
  cuenta?.parar();
  const quedan = pendientes();
  const seAcaba = quedan.length === 0 || conectados.size < 2 || tiempo > SEGUNDOS_PARTIDA
    || (quedan.length === 1 && acertados.length > 0);
  if (seAcaba) return ensenarFinal();

  do puesto = (puesto + 1) % orden.length; while (!quedan.includes(orden[puesto]));
  quien = orden[puesto];
  seguidas = 0;
  const j = datosDe(quien);
  el.caja.className = 'qs qs-turno';
  el.caja.style.setProperty('--suyo', j.color);
  el.avatar.src = j.avatar;
  aparecer(el.persona);
  preguntar();
}

function preguntar() {
  paso++;
  fase = 'turno';
  confirmando.clear();
  ultimoTic = 0;
  el.cartel.className = 'qs-cartel';
  el.cartel.textContent = '?';
  el.titulo.textContent = seguidas ? '¡Sigue preguntando!' : `¡Le toca a ${datosDe(quien).nombre}!`;
  aparecer(el.titulo);
  el.barra.classList.remove('qs-parada');
  el.barra.replaceChildren(crear('i')); // la barra se vacía sola (animación)
  ctx.mensaje(mensajeTurno());
  pintarFichas();
  mandarPantallas();
  const este = paso;
  cuenta = ctx.cuentaAtras(SEGUNDOS_PREGUNTA, () => {
    if (paso !== este) return;
    fase = 'respuesta';
    el.titulo.textContent = '⏱️ ¡Tiempo!';
    ctx.sonido('tic', { velocidad: 0.5 });
    mandarPantallas();
    ctx.esperar(MS_RESPUESTA, siguienteTurno);
  });
}

// Alguien de los demás ha pulsado un botón (vale con que conteste uno)
function contestar(id, indice) {
  if (confirmando.has(id)) {
    if (indice === 0) return acertar();
    confirmando.delete(id);
    ctx.mandarPantalla(id, pantallaDe(id));
    return;
  }
  if (indice === 2) {
    confirmando.add(id); // por si lo ha pulsado sin querer, se pregunta otra vez
    ctx.mandarPantalla(id, pantallaDe(id));
    return;
  }
  if (indice !== 0 && indice !== 1) return;

  const si = indice === 0;
  fase = 'respuesta';
  paso++;
  cuenta?.parar();
  preguntas[quien]++;
  seguidas = si ? seguidas + 1 : 0;
  const cambia = !si || seguidas >= MAX_SEGUIDAS;
  el.barra.classList.add('qs-parada');
  el.cartel.className = `qs-cartel ${si ? 'qs-si' : 'qs-no'}`;
  el.cartel.textContent = si ? '¡SÍ!' : 'NO';
  aparecer(el.cartel);
  el.titulo.textContent = !si ? '¡Turno para otro!' : cambia ? `¡${MAX_SEGUIDAS} seguidas! Le toca a otro` : '¡Otra pregunta!';
  ctx.sonido(si ? 'puntos' : 'tic', si ? {} : { velocidad: 0.5 });
  mandarPantallas();
  ctx.esperar(MS_RESPUESTA, cambia ? siguienteTurno : preguntar);
}

function acertar() {
  fase = 'respuesta';
  paso++;
  cuenta?.parar();
  preguntas[quien]++;
  acertados.push(quien);
  const j = datosDe(quien);
  el.caja.className = 'qs qs-secreto';
  el.titulo.textContent = `🎉 ¡${j.nombre} lo ha adivinado!`;
  el.cartel.className = 'qs-cartel';
  el.cartel.textContent = personajes[quien];
  aparecer(el.cartel);
  ctx.mensaje(`🎉 Con ${preguntas[quien]} ${preguntas[quien] === 1 ? 'pregunta' : 'preguntas'}`);
  ctx.sonido('fanfarria');
  ctx.confeti({ colores: [j.color, '#ffda38', '#ffffff'] });
  pintarFichas();
  mandarPantallas();
  ctx.esperar(MS_ACERTADO, siguienteTurno);
}


// =============================================================
//  4. EL FINAL
// =============================================================

function ensenarFinal() {
  fase = 'final';
  quien = null;
  const sinAcertar = pendientes().map((id) => datosDe(id).nombre);
  el.caja.className = 'qs qs-final';
  el.pastilla.textContent = '🏆 ¡Se acabó!';
  el.titulo.textContent = !sinAcertar.length ? '👏 ¡Lo habéis adivinado todos!'
    : ctx.beber ? `🍺 ${sinAcertar.length > 1 ? 'Beben' : 'Bebe'} ${unirNombres(sinAcertar)}`
      : `😅 Sin adivinar: ${unirNombres(sinAcertar)}`;
  aparecer(el.titulo);
  ctx.mensaje('🏆 ¡Estos erais!');
  ctx.sonido('fanfarria');
  pintarFichas();
  [...el.fichas.children].forEach((ficha, i) => aparecer(ficha, { retraso: i * 120 }));
  mandarPantallas();
  ctx.esperar(MS_FINAL, () => { terminado = true; });
}


// =============================================================
//  AYUDAS
// =============================================================

const datosDe = (id) => jugadores.find((j) => j.id === id);

// "Un karaoke" → "un karaoke", para ponerlo en mitad de una frase
const enFrase = (texto) => texto.replace(/^(El|La|Los|Las|Un|Una) /, (articulo) => articulo.toLowerCase());

function barajar(lista) {
  const nueva = [...lista];
  for (let i = nueva.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [nueva[i], nueva[k]] = [nueva[k], nueva[i]];
  }
  return nueva;
}

// "Ana, Luis y Eva" (y "Jan e Ian")
function unirNombres(nombres) {
  if (nombres.length < 2) return nombres.join('');
  const y = /^h?i(?!e)/i.test(nombres.at(-1)) ? 'e' : 'y';
  return `${nombres.slice(0, -1).join(', ')} ${y} ${nombres.at(-1)}`;
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  // Solo estructura fija; los nombres y los personajes se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      /* --u: como vh, pero en una tele vertical es más pequeña */
      .qs { --u: min(1vh, 1.15vw); --suyo: var(--azul); position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 3vw 3vh; display: flex; flex-direction: column; align-items: center; gap: 2vh; color: var(--tinta); text-align: center; overflow: hidden; }
      .qs-pastilla, .qs-titulo, .qs-fichas, .qs-barra { flex: none; }
      .qs-titulo { max-width: 94vw; font: 400 calc(8 * var(--u))/1.08 var(--titulo); color: var(--sol); -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; text-wrap: balance; overflow-wrap: anywhere; }

      /* Votar la temática */
      .qs-temas { flex: 1; min-height: 0; width: min(94vw, calc(130 * var(--u))); display: none; flex-wrap: wrap; align-content: center; justify-content: center; gap: calc(3 * var(--u)); }
      .qs-votar .qs-temas { display: flex; }
      .qs-tema { position: relative; flex: 0 1 calc(56 * var(--u)); box-sizing: border-box; min-height: calc(17 * var(--u)); padding: calc(1.6 * var(--u)) calc(2.4 * var(--u)); display: flex; align-items: center; gap: calc(2 * var(--u)); text-align: left; font: 400 calc(5 * var(--u))/1.1 var(--titulo); background: #fff; border: calc(.6 * var(--u)) solid var(--tinta); border-radius: calc(3.4 * var(--u)); box-shadow: 0 calc(1 * var(--u)) 0 var(--tinta); transition: opacity .3s, scale .3s; }
      .qs-emoji { font-size: calc(9 * var(--u)); line-height: 1; }
      .qs-votos { position: absolute; right: calc(1.5 * var(--u)); bottom: calc(-2.4 * var(--u)); display: flex; }
      .qs-elegido { background: var(--sol); scale: 1.07; }
      .qs-apagado { opacity: .35; }
      .qs-cara { width: calc(6 * var(--u)); aspect-ratio: 1; box-sizing: border-box; margin-left: calc(-1 * var(--u)); border-radius: 50%; background: #fff; border: calc(.6 * var(--u)) solid var(--suyo); outline: calc(.35 * var(--u)) solid var(--tinta); }

      /* Quien juega: su cara y, encima, el cartel con el personaje (que él no ve) */
      .qs-centro { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
      .qs-votar .qs-centro, .qs-final .qs-centro { display: none; }
      .qs-persona { display: flex; flex-direction: column; align-items: center; }
      .qs-avatar { width: calc(27 * var(--u)); aspect-ratio: 1; box-sizing: border-box; border-radius: 50%; background: #fff; border: calc(.9 * var(--u)) solid var(--tinta); box-shadow: 0 0 0 calc(1.2 * var(--u)) var(--suyo), 0 0 0 calc(2 * var(--u)) var(--tinta); }
      .qs-cartel { position: relative; z-index: 1; min-width: calc(24 * var(--u)); max-width: 92vw; box-sizing: border-box; padding: calc(1.5 * var(--u)) calc(4 * var(--u)) calc(2 * var(--u)); margin-bottom: calc(-4 * var(--u)); rotate: -2deg; font: 400 calc(11 * var(--u))/1.05 var(--titulo); text-wrap: balance; background: #fff; border: calc(.7 * var(--u)) solid var(--tinta); border-radius: calc(3 * var(--u)); box-shadow: 0 calc(1 * var(--u)) 0 var(--tinta); }
      .qs-secreto .qs-cartel { background: var(--sol); font-size: calc(14 * var(--u)); }
      .qs-si { background: ${VERDE}; color: #fff; -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .qs-no { background: ${ROJO}; color: #fff; -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .qs-turno .qs-avatar { animation: qs-pensar 2.4s ease-in-out infinite; }
      @keyframes qs-pensar { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg) translateY(-3%); } }

      /* La barra del tiempo: de verde a rojo */
      .qs-barra { display: none; width: min(94vw, 90vh); height: 3vh; box-sizing: border-box; overflow: hidden; background: #fff; border: .5vh solid var(--tinta); border-radius: 99vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .qs-turno .qs-barra { display: block; }
      .qs-barra i { display: block; height: 100%; border-radius: 99vh; animation: qs-vaciar ${SEGUNDOS_PREGUNTA}s linear forwards; }
      .qs-parada i { animation-play-state: paused; }
      @keyframes qs-vaciar { 0%, 50% { background: #37d67a; } 70% { background: #ffc928; } 84% { background: #ff4d5e; } to { background: #ff4d5e; transform: translateX(-100%); } }

      /* Abajo, todos: quién lo sabe ya y quién no */
      .qs-fichas { display: flex; flex-wrap: wrap; justify-content: center; gap: calc(1.6 * var(--u)); max-width: 100%; }
      .qs-votar .qs-fichas, .qs-tapado .qs-fichas { display: none; }
      .qs-ficha { display: flex; align-items: center; gap: calc(1.4 * var(--u)); max-width: calc(44 * var(--u)); box-sizing: border-box; padding: calc(.9 * var(--u)) calc(2 * var(--u)) calc(.9 * var(--u)) calc(1.4 * var(--u)); text-align: left; background: #fff; border: calc(.5 * var(--u)) solid var(--tinta); border-radius: calc(2.6 * var(--u)); box-shadow: 0 calc(.8 * var(--u)) 0 var(--tinta); transition: scale .3s; }
      .qs-ficha .qs-cara { flex: none; margin: 0; }
      .qs-ficha b { display: block; font: 400 calc(2.7 * var(--u))/1.15 var(--titulo); }
      .qs-ficha span { display: block; font: 800 calc(2.5 * var(--u))/1.15 Nunito, sans-serif; overflow-wrap: anywhere; }
      .qs-lesabe { background: #bff3d3; }
      .qs-letoca { background: var(--sol); scale: 1.06; }
      .qs-ido { opacity: .45; filter: grayscale(1); }
      .qs-final .qs-fichas { flex: 1; min-height: 0; align-content: center; gap: calc(2.6 * var(--u)); }
      .qs-final .qs-ficha { flex: 0 1 calc(60 * var(--u)); max-width: none; }
      .qs-final .qs-cara { width: calc(11 * var(--u)); }
      .qs-final .qs-ficha b { font-size: calc(3.6 * var(--u)); }
      .qs-final .qs-ficha span { font: 400 calc(5 * var(--u))/1.1 var(--titulo); }

      @media (max-aspect-ratio: 1/1) {
        .qs { padding-top: 11.5vh; } /* la barra de mensajes ocupa dos líneas */
        .qs-tema { flex-basis: calc(76 * var(--u)); }
        .qs-final .qs-ficha { flex-basis: calc(76 * var(--u)); }
      }
    </style>
    <div class="qs qs-votar">
      <div class="qs-pastilla fj-pastilla"></div>
      <div class="qs-titulo"></div>
      <div class="qs-barra"></div>
      <div class="qs-temas"></div>
      <div class="qs-centro"><div class="qs-persona"><div class="qs-cartel"></div><img class="qs-avatar" alt=""></div></div>
      <div class="qs-fichas"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#e0559a', '#7a1c58'], dibujos: ['pregunta', 'halo'] });
  const buscar = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    caja: buscar('.qs'), pastilla: buscar('.qs-pastilla'), titulo: buscar('.qs-titulo'), barra: buscar('.qs-barra'),
    temas: buscar('.qs-temas'), persona: buscar('.qs-persona'), cartel: buscar('.qs-cartel'), avatar: buscar('.qs-avatar'),
    fichas: buscar('.qs-fichas'),
  };
}

function pintarFichas() {
  if (!el.fichas) return;
  // Al final, primero los que lo han adivinado, en orden
  const lista = fase === 'final' ? [...acertados, ...orden.filter((id) => !acertados.includes(id))] : orden;
  el.fichas.replaceChildren(...lista.map((id) => {
    const j = datosDe(id);
    const lugar = acertados.indexOf(id);
    const ficha = crear('div', 'qs-ficha');
    ficha.classList.toggle('qs-lesabe', lugar >= 0);
    ficha.classList.toggle('qs-letoca', id === quien && fase !== 'final');
    ficha.classList.toggle('qs-ido', !conectados.has(id));
    const textos = crear('div');
    textos.append(crear('b', '', `${['🥇 ', '🥈 ', '🥉 '][lugar] || ''}${j.nombre}`),
      crear('span', '', lugar >= 0 || fase === 'final' ? personajes[id] : '¿Quién soy?'));
    ficha.append(cara(j), textos);
    return ficha;
  }));
}

function cara(j) {
  const img = crear('img', 'qs-cara');
  img.src = j.avatar;
  img.alt = '';
  img.style.setProperty('--suyo', j.color);
  return img;
}

function crear(etiqueta, clase = '', texto = '') {
  const e = document.createElement(etiqueta);
  e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}
