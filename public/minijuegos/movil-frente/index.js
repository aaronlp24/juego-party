// =============================================================
//  MÓVIL EN LA FRENTE  (mejor por equipos)
//
//  CÓMO SE JUEGA:
//    - Le toca a un equipo. Uno se pone el móvil en la frente: en la pantalla
//      sale una palabra que él no ve, y su equipo le da pistas sin decirla.
//    - ¿La acierta? Agacha la cabeza. ¿Pasa? Mira al techo. Sale otra.
//    - A los 45 segundos le toca al otro equipo. Gana quien acierte más.
//
//  ¿QUIÉN JUEGA CONTRA QUIÉN? (aquí los llamamos «bandos»)
//    - Partida por equipos: los equipos de la partida.
//    - Individual con 4 o más: dos equipos al azar, solo para este juego.
//    - Individual con 2 o 3: cada uno por su cuenta, y los demás le dan pistas.
//
//  SI EL MÓVIL NO NOTA QUE SE INCLINA (sin HTTPS o sin permiso), a los que dan
//  pistas les salen los botones «Acertada» y «Pasar».
//
//  PUNTOS: 12 por acierto. Si un bando juega dos turnos, la media de los dos.
//
//  Las palabras están en palabras.js (y se pueden editar desde ⚙️ Configurar).
//  El mando del móvil es "frente" (public/movil/mandos/frente.js).
// =============================================================

import { PALABRAS, MAZOS } from './palabras.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const SEGUNDOS = 45;            // lo que dura un turno
const SEGUNDOS_MAZO = 12;       // para elegir el mazo (si no, uno al azar)
const SEGUNDOS_LISTO = 25;      // para tocar «¡Listo!» (si no, se empieza igual)
const SEGUNDOS_COLOCAR = 4;     // para ponerse el móvil en la frente
const SEGUNDOS_TICTAC = 8;      // los últimos, con tictac
const MS_PRESENTAR = 5000;
const MS_FIN_TURNO = 6000;
const MS_FINAL = 5500;
const MS_ENTRE_PALABRAS = 600;  // por si dos pulsan «Acertada» a la vez
const MAZOS_A_ELEGIR = 4;
const PUNTOS_ACIERTO = 12;
const MAZO_PROPIO = '✨';        // el de las palabras sin emoji (las del editor)

const archivo = (nombre) => new URL(nombre, import.meta.url).href;
const SONIDO = { bien: archivo('./acierto.wav'), paso: archivo('./paso.wav'), tic: archivo('./tic.wav'), tiempo: archivo('./tiempo.wav') };

// Los dos equipos que hacemos nosotros si la partida es individual
const EQUIPOS_AL_AZAR = [
  { id: 'estrella', nombre: 'Equipo Estrella', emoji: '⭐', color: '#ff9f1c' },
  { id: 'rayo', nombre: 'Equipo Rayo', emoji: '⚡', color: '#12a88f' },
];

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let bandos = [];           // [{ id, nombre, emoji, color, ids, aciertos, jugados, deLaTele }]
let turnos = [];           // los bandos, en el orden en que juegan
let turno = -1;
let bando = null;          // el que juega ahora
let quien = null;          // id del que tiene el móvil en la frente
let veces = {};            // { j1: cuántas veces lo ha tenido }, para que vaya rotando
let mazos = new Map();     // { '🎬': ['Titanic', …] } con las palabras que quedan
let mazo = '';             // el emoji del mazo de este turno
let opciones = [];         // los mazos que se pueden elegir
let fase = 'presentar';    // 'presentar' → 'mazo' → 'preparar' → 'colocar' → 'jugar' → 'fin' → … → 'final'
let sensor = false;        // ¿el móvil de la frente nota que se inclina?
let palabra = '';
let n = 0;                 // número de la palabra (sube con cada una)
let hechas = [];           // las de este turno: [{ palabra, bien }]
let ultimoCambio = 0;
let ultimoTic = 0;
let terminado = false;
let cuenta = null;
let el = {};

// Las que ya han salido, para que no se repitan si volvéis a jugar en la misma noche
const usadas = new Set();


export default {
  nombre: 'Móvil en la frente',
  autor: 'Aaron',
  instrucciones: 'Uno se pone el móvil en la frente y su equipo le da pistas, sin decir la palabra. ¡Quien acierte más, gana!',
  jugadores: { min: 2, max: 8 },
  equipos: 'si',
  numEquipos: [2, 3, 4],

  // Así sale el botón "✏️ Editar palabras" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=movil-frente', texto: '✏️ Editar palabras' },

  async empezar(lista, herramientas) {
    ctx = herramientas;
    const todas = await frasesGuardadas('movil-frente', PALABRAS);
    if (ctx !== herramientas) return; // lo han cortado (Esc) mientras cargaba

    jugadores = lista;
    conectados = new Set(jugadores.map((j) => j.id));
    veces = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    turno = -1;
    bando = null;
    quien = null;
    hechas = [];
    n = 0;
    terminado = false;
    prepararMazos(todas);
    prepararBandos();
    dibujarEscena();
    presentar();
  },

  alRecibirInput(id, datos) {
    if (!datos) return;
    if (id === quien) {
      if (fase === 'mazo' && datos.accion === 'boton' && opciones[datos.indice]) elegirMazo(opciones[datos.indice]);
      if (datos.accion === 'listo') alEstarListo(Boolean(datos.sensor));
      if (fase === 'jugar' && datos.accion === 'gesto' && datos.n === n) resolver(datos.gesto === 'abajo');
    } else if (fase === 'jugar' && !sensor && datos.accion === 'boton' && ayudantes().includes(id)) {
      if (performance.now() - ultimoCambio > MS_ENTRE_PALABRAS) resolver(datos.indice === 0);
    }
  },

  actualizar() {
    if (fase !== 'jugar') return;
    const queda = Math.ceil(cuenta.restante());
    if (queda === ultimoTic || queda > SEGUNDOS_TICTAC || queda < 1) return;
    ultimoTic = queda;
    ctx.sonido(SONIDO.tic, { velocidad: 1 + (SEGUNDOS_TICTAC - queda) * 0.05 });
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    const puntos = {};
    for (const b of bandos) {
      const ganados = Math.round((b.aciertos * PUNTOS_ACIERTO) / Math.max(1, b.jugados));
      // Si es un equipo de la partida, los puntos son del equipo; si no, de cada uno
      if (b.deLaTele) puntos[b.id] = ganados;
      else for (const id of b.ids) puntos[id] = ganados;
    }
    return puntos;
  },

  limpiar() {
    ctx = null;
    cuenta = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    if (id === quien && (fase === 'mazo' || fase === 'preparar') && delBando().length > 0) {
      cuenta?.parar();
      elegirQuien(); // que se lo ponga otro
      return;
    }
    if (id === quien) sensor = false; // si se corta a medias, siguen con los botones
    mandarPantallas((otro) => otro !== quien);
  },
  alVolverJugador(id) {
    conectados.add(id);
    mandarPantallas((otro) => otro === id || (fase === 'jugar' && otro !== quien));
  },
};


// =============================================================
//  PREPARAR
// =============================================================

function prepararMazos(todas) {
  let nuevas = todas.filter((p) => !usadas.has(p));
  if (nuevas.length < 80) { // quedan pocas: se empieza otra vez
    usadas.clear();
    nuevas = todas;
  }
  mazos = new Map();
  for (const entera of barajar(nuevas)) {
    const emoji = Object.keys(MAZOS).find((e) => entera.startsWith(e)) || MAZO_PROPIO;
    if (!mazos.has(emoji)) mazos.set(emoji, []);
    mazos.get(emoji).push(entera);
  }
}

const nombreMazo = (emoji) => MAZOS[emoji] || 'Las vuestras';
// "🎬 Titanic" → "Titanic"
const sinEmoji = (entera) => (mazo !== MAZO_PROPIO && entera.startsWith(mazo) ? entera.slice(mazo.length) : entera).trim();

function prepararBandos() {
  const nuevo = (datos, ids, deLaTele) => ({ ...datos, ids, deLaTele, aciertos: 0, jugados: 0 });
  if (ctx.equipos) {
    bandos = ctx.equipos.filter((e) => e.jugadores.length > 0).map((e) => nuevo(e, [...e.jugadores], true));
  } else if (jugadores.length >= 4) {
    const orden = barajar(jugadores);
    bandos = EQUIPOS_AL_AZAR.map((e, i) => nuevo(e, orden.filter((_, k) => k % 2 === i).map((j) => j.id), false));
  } else {
    bandos = jugadores.map((j) => nuevo({ id: j.id, nombre: j.nombre, emoji: '', color: j.color }, [j.id], false));
  }
  // Con dos bandos da tiempo a dos turnos cada uno: primero uno, después el otro, y otra vez
  const orden = barajar(bandos);
  turnos = bandos.length === 2 ? [...orden, ...orden] : orden;
}

const datosDe = (id) => jugadores.find((j) => j.id === id);
const delBando = () => bando.ids.filter((id) => conectados.has(id));

// Los que dan pistas: los de su equipo. Si está solo, todos los demás.
function ayudantes() {
  const suyos = delBando().filter((id) => id !== quien);
  return suyos.length > 0 ? suyos : [...conectados].filter((id) => id !== quien);
}


// =============================================================
//  LAS PANTALLAS DE LOS MÓVILES
//  Aquí se decide qué ve cada uno en cada momento.
// =============================================================

function pantallaDe(id) {
  const nombre = quien && datosDe(quien).nombre;
  const espera = (emoji, texto) => ({ tipo: 'espera', emoji, texto });

  if (fase === 'presentar') {
    const mio = bandos.find((b) => b.ids.includes(id));
    const con = mio.ids.filter((otro) => otro !== id).map((otro) => datosDe(otro).nombre);
    return con.length ? espera(mio.emoji, `${mio.nombre}\nVas con ${unirNombres(con)}`) : espera('📱', '¡Mira la tele!');
  }

  if (id === quien) {
    if (fase === 'mazo') {
      return { tipo: 'botones', titulo: '¡Te toca! ¿De qué va?', opciones: opciones.map((e) => ({ texto: `${e} ${nombreMazo(e)}` })) };
    }
    if (fase === 'preparar') return { tipo: 'frente', estado: 'preparar', titulo: '📱 ¡Móvil a la frente!', color: bando.color };
    if (fase === 'colocar') return { tipo: 'frente', estado: 'colocar', color: bando.color };
    if (fase === 'jugar') return { tipo: 'frente', estado: 'jugar', palabra, n, color: bando.color };
  }

  const ayuda = quien && ayudantes().includes(id);
  if (fase === 'mazo') return espera('👀', `${nombre} está eligiendo mazo`);
  if (fase === 'preparar' || fase === 'colocar') {
    if (!ayuda) return espera('👀', `Vigilad: no pueden decir la palabra`);
    return espera(mazo === '🤫' ? '🤫' : '💡', mazo === '🤫' ? `Dale pistas a ${nombre}\n¡Sin hablar!` : `Dale pistas a ${nombre}\nsin decir la palabra`);
  }
  if (fase === 'jugar') {
    if (ayuda && !sensor) {
      return { tipo: 'botones', titulo: palabra, opciones: [{ texto: '✅ ¡Acertada!', color: '#35c987' }, { texto: '❌ Pasar', color: '#ff9f1c' }] };
    }
    return espera(ayuda ? (mazo === '🤫' ? '🤫' : '💡') : '👀', palabra);
  }
  return espera('👏', '¡Mira la tele!');
}

// Manda su pantalla a todos (o solo a los que digas)
function mandarPantallas(aQuien = () => true) {
  for (const id of conectados) if (aQuien(id)) ctx.mandarPantalla(id, pantallaDe(id));
}


// =============================================================
//  UN TURNO
// =============================================================

function presentar() {
  fase = 'presentar';
  pintarMarcador();
  const porEquipos = bandos.some((b) => b.ids.length > 1);
  el.titulo.textContent = porEquipos ? '¡Por equipos!' : '¡Por turnos!';
  el.turno.textContent = '📱 Móvil en la frente';
  pintarPasos();
  aparecer(el.panel);
  ctx.mensaje(porEquipos ? '🤝 Primero un equipo y después el otro' : '📱 Uno detrás de otro');
  mandarPantallas();
  ctx.esperar(MS_PRESENTAR, siguienteTurno);
}

function siguienteTurno() {
  do turno++; while (turno < turnos.length && !turnos[turno].ids.some((id) => conectados.has(id)));
  if (turno >= turnos.length) return enseñarFinal();
  bando = turnos[turno];
  bando.jugados++;
  hechas = [];
  el.turno.textContent = `Turno ${turno + 1} de ${turnos.length}`;
  pintarMarcador();
  elegirQuien();
}

function elegirQuien() {
  // El que menos veces lo haya tenido (si empatan, al azar)
  quien = barajar(delBando()).sort((a, b) => veces[a] - veces[b])[0];
  veces[quien]++;
  sensor = false;
  fase = 'mazo';
  opciones = barajar([...mazos.keys()].filter((e) => mazos.get(e).length >= 12)).slice(0, MAZOS_A_ELEGIR);
  if (!opciones.length) opciones = [...mazos.keys()].slice(0, MAZOS_A_ELEGIR);

  const j = datosDe(quien);
  el.caja.style.setProperty('--suyo', bando.color);
  el.caja.className = 'mf mf-turno';
  el.titulo.textContent = `¡Le toca a ${j.nombre}!`;
  el.avatar.src = j.avatar;
  el.pantalla.textContent = '?';
  pintarPasos();
  aparecer(el.persona);
  ctx.sonido('go');
  ctx.mensaje(`📱 ${j.nombre} elige el mazo`);
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_MAZO, () => elegirMazo(opciones[Math.floor(Math.random() * opciones.length)]));
}

function elegirMazo(emoji) {
  if (fase !== 'mazo') return;
  cuenta?.parar();
  mazo = emoji;
  fase = 'preparar';
  el.titulo.textContent = `${mazo} ${nombreMazo(mazo)}`;
  aparecer(el.titulo);
  ctx.mensaje(`📱 ${datosDe(quien).nombre}, toca «¡Listo!»`);
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_LISTO, colocar);
}

function alEstarListo(tieneSensor) {
  const cambia = sensor !== tieneSensor;
  sensor = tieneSensor;
  if (fase === 'preparar') colocar();
  else if (fase === 'jugar' && cambia) mandarPantallas((id) => id !== quien); // ha recargado la página
}

function colocar() {
  if (fase !== 'preparar') return;
  cuenta?.parar();
  fase = 'colocar';
  ctx.mensaje('📱 ¡Móvil a la frente!');
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_COLOCAR, jugar);
}

function jugar() {
  fase = 'jugar';
  ultimoTic = 0;
  el.caja.className = 'mf mf-turno mf-jugando';
  el.barra.replaceChildren(document.createElement('i')); // la barra se vacía sola (animación)
  ctx.mensaje(mazo === '🤫' ? '🤫 ¡Pistas sin hablar!' : '💡 ¡Dadle pistas!');
  ctx.sonido('go');
  pintarHechas();
  cuenta = ctx.cuentaAtras(SEGUNDOS, acabarTurno);
  otraPalabra();
}

function otraPalabra() {
  // Si se acaba el mazo, seguimos con el que más palabras tenga
  let restantes = mazos.get(mazo);
  if (!restantes.length) restantes = [...mazos.values()].sort((a, b) => b.length - a.length)[0];
  const entera = restantes.pop() || '✨ ¡Mazo acabado!';
  usadas.add(entera);
  const emoji = Object.keys(MAZOS).find((e) => entera.startsWith(e));
  palabra = emoji ? entera.slice(emoji.length).trim() : sinEmoji(entera);
  n++;
  ultimoCambio = performance.now();
  mandarPantallas();
}

function resolver(bien) {
  hechas.push({ palabra, bien });
  if (bien) bando.aciertos++;
  ctx.sonido(bien ? SONIDO.bien : SONIDO.paso);
  pintarHechas();
  pintarMarcador();
  const cara = el.persona;
  cara.classList.remove('mf-bien', 'mf-paso');
  void cara.offsetWidth; // para que la animación empiece otra vez
  cara.classList.add(bien ? 'mf-bien' : 'mf-paso');
  otraPalabra();
}

function acabarTurno() {
  fase = 'fin';
  const aciertos = hechas.filter((h) => h.bien).length;
  hechas.push({ palabra, bien: false }); // la que se ha quedado a medias
  el.caja.className = 'mf mf-turno';
  el.titulo.textContent = `¡Tiempo! ${aciertos} ${aciertos === 1 ? 'acierto' : 'aciertos'}`;
  aparecer(el.titulo);
  ctx.sonido(SONIDO.tiempo);
  ctx.mensaje('⏱️ ¡Tiempo!');
  pintarHechas();
  mandarPantallas();
  ctx.esperar(MS_FIN_TURNO, siguienteTurno);
}

function enseñarFinal() {
  fase = 'final';
  quien = null;
  const media = (b) => b.aciertos / Math.max(1, b.jugados);
  const maximo = Math.max(...bandos.map(media));
  const ganan = bandos.filter((b) => maximo > 0 && media(b) === maximo);
  el.caja.className = 'mf mf-final';
  bando = null;
  pintarMarcador(ganan);
  el.turno.textContent = '🏆 Resultado';
  el.titulo.textContent = !ganan.length ? '😮 ¡No ha acertado nadie!'
    : ganan.length > 1 ? '🤝 ¡Empate!' : `¡Gana ${ganan[0].nombre}!`;
  aparecer(el.titulo);
  ctx.mensaje('🏆 ¡Se acabó!');
  if (ganan.length) {
    ctx.sonido('fanfarria');
    ctx.confeti({ colores: [...ganan.map((b) => b.color), '#ffffff', '#ffda38'] });
  }
  for (const id of conectados) {
    const mio = bandos.find((b) => b.ids.includes(id));
    const gana = ganan.includes(mio);
    ctx.mandarPantalla(id, { tipo: 'espera', emoji: gana ? '🏆' : '👏', texto: `${gana ? '¡Ganáis!' : 'Se acabó'}\n${mio.aciertos} ${mio.aciertos === 1 ? 'acierto' : 'aciertos'}`.replace('Ganáis', mio.ids.length > 1 ? 'Ganáis' : 'Ganas') });
  }
  ctx.esperar(MS_FINAL, () => { terminado = true; });
}


// =============================================================
//  AYUDAS
// =============================================================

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
  // Solo estructura fija; los nombres y las palabras se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      /* --u: como vh, pero en una tele vertical es más pequeña */
      .mf { --u: min(1vh, 1.15vw); --suyo: var(--azul); position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 3vw 3vh; display: flex; flex-direction: column; align-items: center; gap: 2vh; color: var(--tinta); text-align: center; overflow: hidden; }
      .mf-turnos, .mf-titulo, .mf-marcador { flex: none; }
      .mf-titulo { max-width: 92vw; font: 400 calc(8 * var(--u))/1.08 var(--titulo); color: var(--sol); -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; text-wrap: balance; }
      .mf-centro { flex: 1; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; gap: calc(5 * var(--u)); }

      /* Quien tiene el móvil en la frente */
      .mf-persona { flex: none; position: relative; display: none; width: calc(36 * var(--u)); aspect-ratio: 1; }
      .mf-turno .mf-persona { display: block; }
      .mf-avatar { position: absolute; inset: 14% 8% 0; width: 84%; aspect-ratio: 1; box-sizing: border-box; border-radius: 50%; background: #fff; border: calc(.9 * var(--u)) solid var(--tinta); box-shadow: 0 0 0 calc(1.2 * var(--u)) var(--suyo), 0 0 0 calc(2 * var(--u)) var(--tinta); }
      .mf-movil { position: absolute; left: 9%; top: 6%; width: 82%; height: 34%; box-sizing: border-box; display: grid; place-items: center; background: var(--suyo); border: calc(1.6 * var(--u)) solid #fff; outline: calc(.6 * var(--u)) solid var(--tinta); border-radius: calc(2.6 * var(--u)); rotate: -4deg;
        font: 400 calc(9 * var(--u))/1 var(--titulo); color: #fff; -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .mf-jugando .mf-persona { animation: mf-mece 1.1s ease-in-out infinite alternate; }
      @keyframes mf-mece { from { transform: rotate(-2deg); } to { transform: rotate(2deg); } }
      .mf-bien .mf-movil { animation: mf-abajo .5s ease-out; }
      .mf-paso .mf-movil { animation: mf-arriba .5s ease-out; }
      @keyframes mf-abajo { 40% { transform: translateY(35%); background: #2fc46b; } }
      @keyframes mf-arriba { 40% { transform: translateY(-30%); background: #ff9d2e; } }

      /* La tarjeta: cómo se juega y, después, las palabras que van saliendo */
      .mf-panel { flex: 0 1 calc(76 * var(--u)); min-width: 0; max-height: 100%; box-sizing: border-box; padding: calc(2.6 * var(--u)); display: flex; flex-wrap: wrap; align-content: safe center; justify-content: center; gap: calc(1.4 * var(--u)); overflow: hidden; background: #fff; border: calc(.6 * var(--u)) solid var(--tinta); border-radius: calc(3.4 * var(--u)); box-shadow: 0 calc(1 * var(--u)) 0 var(--tinta); }
      .mf-final .mf-centro { display: none; }
      .mf-paso-explicado { width: 100%; font: 400 calc(4 * var(--u))/1.2 var(--titulo); text-wrap: balance; }
      .mf-numero { width: 100%; font: 400 calc(6 * var(--u))/1 var(--titulo); }
      .mf-palabra { padding: calc(.7 * var(--u)) calc(2 * var(--u)) calc(.9 * var(--u)); font: 400 calc(3.3 * var(--u))/1.15 var(--titulo); border: calc(.45 * var(--u)) solid var(--tinta); border-radius: calc(2.4 * var(--u)); background: #e6ecf5; }
      .mf-palabra.mf-si { background: #7fe3a8; }
      .mf-palabra.mf-nueva { animation: mf-salto .35s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes mf-salto { from { transform: scale(.4); } }

      /* La barra del tiempo: de verde a rojo */
      .mf-barra { flex: none; display: none; width: min(94vw, 100vh); height: 3vh; box-sizing: border-box; overflow: hidden; background: #fff; border: .5vh solid var(--tinta); border-radius: 99vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .mf-jugando .mf-barra { display: block; }
      .mf-barra i { display: block; height: 100%; border-radius: 99vh; animation: mf-vaciar ${SEGUNDOS}s linear forwards; }
      @keyframes mf-vaciar { 0%, 50% { background: #37d67a; } 70% { background: #ffc928; } 84% { background: #ff4d5e; } to { background: #ff4d5e; transform: translateX(-100%); } }

      /* El marcador, abajo: una tarjeta por equipo */
      .mf-marcador { display: flex; flex-wrap: wrap; justify-content: center; gap: calc(2 * var(--u)); max-width: 100%; }
      .mf-bando { display: flex; align-items: center; gap: calc(1.6 * var(--u)); padding: calc(1 * var(--u)) calc(2 * var(--u)); background: #fff; border: calc(.55 * var(--u)) solid var(--tinta); border-radius: calc(2.6 * var(--u)); box-shadow: 0 calc(.8 * var(--u)) 0 var(--tinta); transition: transform .3s; }
      .mf-bando.mf-activo { background: var(--sol); transform: scale(1.06); }
      .mf-nombre { font: 400 calc(3 * var(--u))/1.1 var(--titulo); text-align: left; }
      .mf-caras { display: flex; margin-top: calc(.4 * var(--u)); }
      .mf-caras img { width: calc(4.6 * var(--u)); aspect-ratio: 1; margin-right: calc(-.8 * var(--u)); box-sizing: border-box; border-radius: 50%; background: #fff; border: calc(.4 * var(--u)) solid var(--suyo); }
      .mf-total { min-width: 1.6em; padding: 0 .25em .06em; font: 400 calc(6 * var(--u))/1.15 var(--titulo); color: #fff; background: var(--suyo); border: calc(.5 * var(--u)) solid var(--tinta); border-radius: calc(1.8 * var(--u)); -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .mf-final .mf-marcador { flex: 1; align-content: center; zoom: 1.5; }

      /* Tele en vertical: la tarjeta, debajo */
      @media (max-aspect-ratio: 1/1) {
        .mf-centro { flex-direction: column; }
        .mf-panel { flex: 0 1 auto; width: 100%; }
        .mf-persona { width: calc(44 * var(--u)); }
        .mf-final .mf-marcador { zoom: 1.2; }
      }
    </style>
    <div class="mf">
      <div class="mf-turnos fj-pastilla"></div>
      <div class="mf-titulo"></div>
      <div class="mf-barra"></div>
      <div class="mf-centro">
        <div class="mf-persona"><img class="mf-avatar" alt=""><div class="mf-movil"></div></div>
        <div class="mf-panel"></div>
      </div>
      <div class="mf-marcador"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#b48cff', '#5a34ad'], dibujos: ['pregunta', 'bombilla'] });
  const buscar = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    caja: buscar('.mf'), turno: buscar('.mf-turnos'), titulo: buscar('.mf-titulo'), barra: buscar('.mf-barra'),
    persona: buscar('.mf-persona'), avatar: buscar('.mf-avatar'), pantalla: buscar('.mf-movil'),
    panel: buscar('.mf-panel'), marcador: buscar('.mf-marcador'),
  };
}

function pintarPasos() {
  const pasos = ['📱 Móvil tumbado en la frente', '✅ ¿La sabes? Agacha la cabeza', '❌ ¿Pasas? Mira al techo'];
  el.panel.replaceChildren(...pasos.map((t) => crear('div', 'mf-paso-explicado', t)));
}

// Las palabras de este turno, la más nueva la primera
function pintarHechas() {
  const aciertos = hechas.filter((h) => h.bien).length;
  const lista = [...hechas].reverse().map((h, i) =>
    crear('div', `mf-palabra${h.bien ? ' mf-si' : ''}${i === 0 ? ' mf-nueva' : ''}`, `${h.bien ? '✅' : '❌'} ${h.palabra}`));
  el.panel.replaceChildren(crear('div', 'mf-numero', `${aciertos} ${aciertos === 1 ? 'acierto' : 'aciertos'}`), ...lista);
  // Si no caben todas, fuera las más viejas
  while (lista.length > 1 && el.panel.scrollHeight > el.panel.clientHeight + 2) lista.pop().remove();
}

function pintarMarcador(ganan = []) {
  el.marcador.replaceChildren(...bandos.map((b) => {
    const caja = crear('div', `mf-bando${b === bando || ganan.includes(b) ? ' mf-activo' : ''}`);
    caja.style.setProperty('--suyo', b.color);
    const lado = crear('div');
    const caras = crear('div', 'mf-caras');
    caras.append(...b.ids.map((id) => {
      const img = crear('img');
      img.src = datosDe(id).avatar;
      img.alt = '';
      return img;
    }));
    lado.append(crear('div', 'mf-nombre', `${ganan.includes(b) ? '👑 ' : ''}${b.emoji} ${b.nombre}`.trim()), caras);
    caja.append(lado, crear('div', 'mf-total', String(b.aciertos)));
    return caja;
  }));
}

function crear(etiqueta, clase = '', texto = '') {
  const e = document.createElement(etiqueta);
  e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}
