// =============================================================
//  DUELO DEL OESTE  (juego de beber, individual, por duelos)
//
//  CÓMO SE JUEGA:
//    - Se baten dos. Los demás apuestan en el móvil quién ganará.
//    - Los dos bajan el brazo, con el móvil mirando al suelo.
//    - La tele grita palabras… y cuando dice «¡YA!», gana el primero
//      que levanta el móvil. Si alguien pica antes de tiempo, pierde.
//    - Con 4 o más jugadores es un torneo: quien pierde, cae.
//      Con 3 se baten todos contra todos y con 2, al mejor de tres.
//    - Beben el que pierde y los que habían apostado por él.
//
//  PUNTOS: torneo → 100 el campeón, 75 el finalista, 50 en semifinales y 25 antes.
//          2 o 3 jugadores → 20 y 40 más por duelo ganado.
//          Y 5 por cada apuesta acertada.
//
//  Si el móvil de uno no tiene sensor (o la página no va con HTTPS), ese duelo
//  va con botón para los dos: así nadie tiene ventaja.
//  El mando es public/movil/mandos/duelo.js y los dibujos están en dibujos.js.
// =============================================================

import { PUEBLO, vaquero } from './dibujos.js';
import { aparecer } from '../../comun/fondo-juego.js';

const SEGUNDOS_LISTOS = 25;     // para que todos toquen «¡Listo!»
const SEGUNDOS_APUESTA = 9;
const SEGUNDOS_BAJAR = 10;      // para bajar el brazo (o para volver, si se ha ido)
const SEGUNDOS_DORMIDOS = 4;    // si nadie dispara en este tiempo, se han dormido
const MS_RESULTADO = 5000;
const MS_FINAL = 6000;
const PUNTOS_APUESTA = 5;
const SENUELOS = ['¡YOGUR!', '¡YATE!', '¡YETI!', '¡YOGA!', '¡YEMA!', '¡YOYÓ!', '¡YUDO!', '¡YUNQUE!', '¡LLAMA!', '¡LLUVIA!', '¡LLAVE!', '¡YO!'];

const CAMPANA = new URL('./campana.wav', import.meta.url).href;
const DISPARO = new URL('./disparo.wav', import.meta.url).href;

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let conSensor = {};             // { j1: true/false } (se sabe al tocar «¡Listo!»)
let fase = 'listos';            // listos → [ apuestas → bajar → tension → ya (→ dormidos) → resultado ] … → final
let vez = 0;                    // cambia con cada fase: así lo que quedaba pendiente ya no salta
let cuenta = null;
let terminado = false;

let liga = false;               // true con 2 o 3 jugadores
let pendientes = [];            // duelos que faltan de esta ronda: [[a, b], …]
let siguientes = [];            // torneo: los que pasan a la próxima ronda
let nombreRonda = '';
let premioPerder = 0;           // torneo: puntos de quien cae en esta ronda
let duelo = null;               // { a, b, conBoton, abajo: Set, apuestas: {}, inicio, tiempos: {}, dormidos }
let ganados = {};               // duelos ganados por cada uno
let base = {};                  // puntos por el torneo
let aciertos = {};              // apuestas acertadas
let mejor = null;               // { jugador, ms }: el disparo más rápido
let el = {};

export default {
  nombre: 'Duelo del oeste',
  autor: 'Aaron',
  instrucciones: 'Uno contra uno: baja el brazo con el móvil mirando al suelo y levántalo cuando la tele diga «¡YA!». ¡Ojo, que intentará engañarte!',
  beber: 'Quien pierde el duelo, bebe 🍺. ¡Y los que apostaron por él, también!', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    conectados = new Set(lista.map((j) => j.id));
    conSensor = {};
    ganados = Object.fromEntries(lista.map((j) => [j.id, 0]));
    base = Object.fromEntries(lista.map((j) => [j.id, 0]));
    aciertos = Object.fromEntries(lista.map((j) => [j.id, 0]));
    mejor = null;
    duelo = null;
    terminado = false;

    // Los duelos de la primera ronda (al azar)
    const orden = [...lista].sort(() => Math.random() - 0.5);
    liga = lista.length <= 3;
    siguientes = [];
    if (lista.length === 2) pendientes = [orden, orden, orden].map((par) => [...par]);
    else if (lista.length === 3) pendientes = [[orden[0], orden[1]], [orden[1], orden[2]], [orden[2], orden[0]]];
    else hacerRonda(orden);

    dibujarEscena();
    esperarListos();
  },

  alRecibirInput(id, datos) {
    if (datos.accion === 'listo') {
      conSensor[id] = datos.sensor === true;
      if (fase === 'listos') {
        ctx.sonido('tic');
        pintarListos();
        mirarListos();
      }
    } else if (datos.accion === 'boton' && fase === 'apuestas') apostar(id, datos.indice);
    else if (datos.accion === 'duelo' && esDuelista(id)) gesto(id, datos.gesto);
  },

  actualizar() {},
  haTerminado: () => terminado,
  puntos: () => Object.fromEntries(jugadores.map((j) => [j.id, base[j.id] + aciertos[j.id] * PUNTOS_APUESTA])),
  limpiar() {
    vez++;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    if (fase === 'listos') mirarListos();
    else if (fase === 'apuestas') mirarApuestas();
    // Si es uno de los que se baten, se para el duelo y se le espera un poco
    else if (esDuelista(id) && ['bajar', 'tension', 'ya'].includes(fase)) bajar();
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase === 'bajar' && esDuelista(id)) bajar();
    else mandarPantalla(id);
  },
};

const esDuelista = (id) => duelo && (duelo.a.id === id || duelo.b.id === id);
const rivalDe = (id) => (duelo.a.id === id ? duelo.b : duelo.a);
const estan = () => conectados.has(duelo.a.id) && conectados.has(duelo.b.id);

// Cambia de fase y cancela lo que quedaba pendiente de la anterior
function ponerFase(nueva) {
  fase = nueva;
  vez++;
  cuenta?.parar();
  cuenta = null;
  el.caja.dataset.fase = nueva;
}
function luego(ms, hacer) {
  const estaVez = vez;
  ctx.esperar(ms, () => { if (estaVez === vez) hacer(); });
}


// =============================================================
//  LO QUE SALE EN CADA MÓVIL (según la fase)
// =============================================================

function mandarPantalla(id) {
  const manda = (pantalla) => ctx.mandarPantalla(id, pantalla);
  if (fase === 'listos') {
    if (conSensor[id] === undefined) manda({ tipo: 'duelo', estado: 'preparar', titulo: 'Duelo del oeste' });
    else manda({ tipo: 'espera', emoji: '😎', texto: 'Esperando a los demás…' });
  } else if (fase === 'apuestas') {
    if (esDuelista(id)) manda({ tipo: 'espera', emoji: '⚡', texto: `¡Te toca!\nContra ${rivalDe(id).nombre}` });
    else if (duelo.apuestas[id] !== undefined) manda({ tipo: 'espera', emoji: '👍', texto: `Vas con ${[duelo.a, duelo.b][duelo.apuestas[id]].nombre}` });
    else manda({ tipo: 'botones', titulo: '¿Quién ganará?', opciones: [duelo.a, duelo.b].map((j) => ({ texto: j.nombre, color: j.color })) });
  } else if (['bajar', 'tension', 'ya'].includes(fase) && esDuelista(id)) {
    manda({ tipo: 'duelo', estado: fase === 'bajar' ? 'abajo' : 'atento', conBoton: duelo.conBoton, titulo: `Contra ${rivalDe(id).nombre}` });
  } else if (['bajar', 'tension', 'ya'].includes(fase)) manda({ tipo: 'espera', emoji: '🤫', texto: 'Silencio…\n¡Mira la tele!' });
  else manda({ tipo: 'espera', emoji: '👀', texto: 'Mira la tele' });
}
const mandarPantallas = () => jugadores.forEach((j) => mandarPantalla(j.id));


// =============================================================
//  ANTES DE EMPEZAR: todos tocan «¡Listo!» (para el permiso del sensor)
// =============================================================

function esperarListos() {
  ponerFase('listos');
  ctx.mensaje('😎 Tocad «¡Listo!» en el móvil');
  cartel('Este pueblo es demasiado pequeño para todos…');
  pintarListos();
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_LISTOS, presentar);
}

function mirarListos() {
  if (conectados.size && [...conectados].every((id) => conSensor[id] !== undefined)) luego(700, presentar);
}

function pintarListos() {
  el.listos.replaceChildren(...jugadores.map((j) => {
    const ficha = persona(j);
    ficha.classList.toggle('dw-ok', conSensor[j.id] !== undefined);
    return ficha;
  }));
}


// =============================================================
//  UN DUELO
// =============================================================

// Torneo: empareja a los que quedan. Si son impares, uno pasa sin batirse
// (y se pone el primero, para que en la ronda siguiente no se vuelva a librar).
function hacerRonda(vivos) {
  nombreRonda = vivos.length === 2 ? '🏆 Final' : vivos.length <= 4 ? 'Semifinal' : 'Primera ronda';
  const lista = [...vivos];
  siguientes = lista.length % 2 ? [lista.pop()] : [];
  pendientes = [];
  while (lista.length) pendientes.push(lista.splice(0, 2));
  // Lo que se lleva quien caiga en esta ronda
  premioPerder = vivos.length === 2 ? 75 : vivos.length <= 4 ? 50 : 25;
}

function presentar() {
  const [a, b] = pendientes.shift();
  duelo = { a, b, conBoton: !(conSensor[a.id] && conSensor[b.id]), abajo: new Set(), apuestas: {}, tiempos: {}, dormidos: false };
  ponerFase('apuestas');
  el.listos.replaceChildren();
  el.ronda.textContent = liga ? `Duelo ${jugadores.reduce((n, j) => n + ganados[j.id], 0) + 1}` : nombreRonda;
  el.ronda.hidden = false;
  ponerDuelistas();
  cartel('VS');
  ctx.sonido('go');
  mandarPantallas();
  if (publico().length) {
    ctx.mensaje('🎲 ¿Quién ganará? ¡Apostad!');
    cuenta = ctx.cuentaAtras(SEGUNDOS_APUESTA, bajar);
  } else {
    ctx.mensaje(`⚡ ${a.nombre} contra ${b.nombre}`);
    luego(3000, bajar);
  }
}

const publico = () => jugadores.filter((j) => !esDuelista(j.id) && conectados.has(j.id));

function apostar(id, indice) {
  if (esDuelista(id) || duelo.apuestas[id] !== undefined || (indice !== 0 && indice !== 1)) return;
  duelo.apuestas[id] = indice;
  ctx.sonido('tic');
  const cara = imagen(jugadores.find((j) => j.id === id));
  el.lados[indice].apuestas.append(cara);
  aparecer(cara);
  mandarPantalla(id);
  mirarApuestas();
}

function mirarApuestas() {
  const gente = publico();
  if (gente.length && gente.every((j) => duelo.apuestas[j.id] !== undefined)) luego(900, bajar);
}

// Los dos tienen que bajar el brazo (y estar conectados)
function bajar() {
  ponerFase('bajar');
  duelo.abajo = new Set();
  duelo.tiempos = {};
  ctx.musicaDeFondo(false);
  mandarPantallas();
  pintarPosturas();
  if (!estan()) {
    const falta = conectados.has(duelo.a.id) ? duelo.b : duelo.a;
    ctx.mensaje(`📵 Esperando a ${falta.nombre}…`);
    cartel('…');
  } else if (duelo.conBoton) {
    ctx.mensaje('👉 Este duelo va con el botón del móvil');
    cartel('Preparados…');
    luego(2200, tension);
    return;
  } else {
    ctx.mensaje('⬇️ Bajad el brazo: el móvil, mirando al suelo');
    cartel('Bajad el brazo');
  }
  cuenta = ctx.cuentaAtras(SEGUNDOS_BAJAR, () => {
    if (!estan()) {
      // Quien no está pierde (si no está ninguno, a suertes)
      const queda = [duelo.a, duelo.b].filter((j) => conectados.has(j.id));
      acabar(queda[0] || [duelo.a, duelo.b][Math.floor(Math.random() * 2)], '📵 ¡Se ha ido del pueblo!');
    } else {
      duelo.conBoton = true;    // algo pasa con su sensor: este duelo, con el botón
      bajar();
    }
  });
}

// Lo que hace el móvil de los que se baten: 'abajo' o 'arriba'
function gesto(id, postura) {
  if (fase === 'bajar' && !duelo.conBoton) {
    if (postura === 'abajo') duelo.abajo.add(id);
    else duelo.abajo.delete(id);
    pintarPosturas();
    if (duelo.abajo.size === 2 && estan()) luego(900, () => { if (duelo.abajo.size === 2) tension(); });
  } else if (postura !== 'arriba') return;
  else if (fase === 'tension') {
    // Ha picado antes de tiempo
    disparar(id);
    const tramposo = duelo.a.id === id ? duelo.a : duelo.b;
    acabar(rivalDe(id), `😅 ¡${tramposo.nombre} se ha adelantado!`);
  } else if (fase === 'ya' && duelo.tiempos[id] === undefined) {
    duelo.tiempos[id] = performance.now() - duelo.inicio;
    disparar(id);
    // Al otro le damos un momento, para enseñar también su tiempo
    if (Object.keys(duelo.tiempos).length === 2) luego(150, elMasRapido);
    else luego(900, elMasRapido);
  }
}

// La espera: puede salir algún señuelo antes del «¡YA!»
function tension() {
  ponerFase('tension');
  ctx.mensaje('🤫 Quietos…');
  cartel('…');
  pintarPosturas();
  mandarPantallas();
  const palabras = [...SENUELOS].sort(() => Math.random() - 0.5).slice(0, [0, 1, 1, 2, 2, 3][Math.floor(Math.random() * 6)]);
  const siguiente = () => {
    luego(1300 + Math.random() * 2200, () => {
      const palabra = palabras.pop();
      if (!palabra) { ya(); return; }
      cartel(palabra, 'dw-senuelo');
      ctx.sonido('tic');
      luego(850, () => {
        cartel('…');
        siguiente();
      });
    });
  };
  siguiente();
}

function ya() {
  ponerFase('ya');
  duelo.inicio = performance.now();
  cartel('¡YA!', 'dw-ya');
  ctx.sonido(CAMPANA);
  luego(SEGUNDOS_DORMIDOS * 1000, () => {
    if (Object.keys(duelo.tiempos).length) return;   // justo acaba de disparar uno
    ponerFase('dormidos');
    if (duelo.dormidos) {
      acabar([duelo.a, duelo.b][Math.floor(Math.random() * 2)], '🎲 ¡Dormidos otra vez! A cara o cruz');
      return;
    }
    duelo.dormidos = true;
    ctx.mensaje(ctx.beber ? '😴 ¿Os habéis dormido? ¡Bebéis los dos y se repite!' : '😴 ¿Os habéis dormido? ¡Se repite!');
    cartel('Zzz…');
    luego(3000, bajar);
  });
}

function elMasRapido() {
  const [id, ms] = Object.entries(duelo.tiempos).sort((x, y) => x[1] - y[1])[0];
  const ganador = duelo.a.id === id ? duelo.a : duelo.b;
  if (!mejor || ms < mejor.ms) mejor = { jugador: ganador, ms };
  acabar(ganador, `💥 ¡Gana ${ganador.nombre}!`);
}

function acabar(ganador, texto) {
  const perdedor = rivalDe(ganador.id);
  ponerFase('resultado');
  ganados[ganador.id]++;
  if (!liga) {
    base[perdedor.id] = premioPerder;
    siguientes.push(ganador);
  }
  const ganaA = ganador === duelo.a;
  el.lados.forEach((lado, i) => {
    const gana = (i === 0) === ganaA;
    const jugador = i ? duelo.b : duelo.a;
    const ms = duelo.tiempos[jugador.id];
    lado.caja.classList.toggle('dw-cae', !gana);
    lado.tiempo.textContent = ms === undefined ? '' : segundos(ms);
  });

  const acertaron = [], fallaron = [];
  for (const j of jugadores) {
    const apuesta = duelo.apuestas[j.id];
    if (apuesta === undefined) continue;
    if ((apuesta === 0) === ganaA) { aciertos[j.id]++; acertaron.push(j); } else fallaron.push(j);
  }
  cartel(texto);
  const beben = [perdedor, ...fallaron];
  ctx.mensaje(ctx.beber ? `🍺 ${beben.length > 1 ? 'Beben' : 'Bebe'} ${unirNombres(beben.map((j) => j.nombre))}` : `🏆 Gana ${ganador.nombre}`);
  luego(500, () => ctx.sonido('puntos'));
  ctx.musicaDeFondo(true);

  for (const j of jugadores) {
    const bebe = ctx.beber && beben.includes(j);
    let emoji = '👀', frase = 'Mira la tele';
    if (j === ganador) [emoji, frase] = ['😎', '¡Has ganado el duelo!'];
    else if (j === perdedor) [emoji, frase] = [bebe ? '🍺' : '😵', `Has perdido el duelo${bebe ? '\n¡A beber!' : ''}`];
    else if (acertaron.includes(j)) [emoji, frase] = ['✅', `¡Has acertado!\n+${PUNTOS_APUESTA}`];
    else if (fallaron.includes(j)) [emoji, frase] = [bebe ? '🍺' : '❌', `Has apostado mal${bebe ? '\n¡A beber!' : ''}`];
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji, texto: frase });
  }
  luego(MS_RESULTADO, siguienteDuelo);
}

function siguienteDuelo() {
  // Al mejor de tres: si alguien ya lleva dos, se acabó
  if (jugadores.length === 2 && jugadores.some((j) => ganados[j.id] === 2)) pendientes = [];
  if (!pendientes.length && !liga && siguientes.length > 1) hacerRonda(siguientes);
  if (pendientes.length) presentar();
  else final();
}


// =============================================================
//  FINAL
// =============================================================

function final() {
  let campeones;
  if (liga) {
    for (const j of jugadores) base[j.id] = 20 + 40 * ganados[j.id];
    const maximo = Math.max(...Object.values(ganados));
    campeones = jugadores.filter((j) => ganados[j.id] === maximo);
  } else {
    campeones = siguientes;
    base[campeones[0].id] = 100;
  }
  duelo = null;
  ponerFase('final');
  el.ronda.hidden = true;
  el.lados.forEach((lado) => { lado.caja.hidden = true; });
  cartel(campeones.length > 1 ? '¡Empate de pistoleros!' : 'El más rápido del oeste');
  el.listos.replaceChildren(...campeones.map(persona));
  if (mejor) {
    const nota = document.createElement('div');
    nota.className = 'dw-mejor';
    nota.textContent = `⚡ Mejor disparo: ${mejor.jugador.nombre}, ${segundos(mejor.ms)}`;
    el.listos.append(nota);
  }
  ctx.mensaje(`🏆 ¡${unirNombres(campeones.map((j) => j.nombre))}!`);
  ctx.sonido('fanfarria');
  ctx.confeti({ colores: campeones.map((j) => j.color) });
  for (const j of jugadores) {
    const gana = campeones.includes(j);
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: gana ? '🏆' : '😎', texto: gana ? '¡El más rápido del oeste!' : 'Otra vez será, forastero' });
  }
  luego(MS_FINAL, () => { terminado = true; });
}


// =============================================================
//  DIBUJO
// =============================================================

function dibujarEscena() {
  ctx.contenedor.innerHTML = `
    <style>
      .dw-caja { position: absolute; inset: 0; overflow: hidden; color: var(--tinta); text-align: center; }
      .dw-caja [hidden] { display: none; }
      .dw-pueblo { position: absolute; inset: 0; width: 100%; height: 100%; }
      /* El matojo que cruza rodando */
      .dw-matojo { position: absolute; bottom: 21vh; left: -14vh; width: 9vh; animation: dw-rueda 13s linear infinite; }
      @keyframes dw-rueda {
        from { transform: translateX(0) rotate(0); }
        60%, to { transform: translateX(calc(100vw + 28vh)) rotate(1440deg); }
      }
      .dw-ronda { position: absolute; top: 10.5vh; left: 50%; translate: -50% 0; white-space: nowrap; }

      /* El cartel del centro */
      .dw-cartel { position: absolute; left: 50%; top: 34vh; translate: -50% -50%; box-sizing: border-box; max-width: 84vw;
                   padding: 2vh 4vh; font: 400 7vh/1.1 var(--titulo); background: #fff3d6; border: var(--borde);
                   border-radius: 3vh; box-shadow: var(--relieve); text-wrap: balance; }
      .dw-senuelo { background: #ffb14a; font-size: 10vh; rotate: -4deg; }
      .dw-ya { background: #ff4d5e; color: #fff; font-size: 19vh; -webkit-text-stroke: .1em var(--tinta); paint-order: stroke fill; padding: 1vh 6vh 2vh; }
      [data-fase="ya"] .dw-pueblo { filter: brightness(1.12) saturate(1.2); }
      [data-fase="tension"] .dw-pueblo { filter: brightness(.82); }
      .dw-pueblo { transition: filter .25s; }

      /* Los dos vaqueros: el de la derecha, dado la vuelta */
      .dw-lado { position: absolute; bottom: 4vh; left: 9vw; width: 42vh; display: flex; flex-direction: column; align-items: center; }
      .dw-lado + .dw-lado { left: auto; right: 9vw; }
      .dw-vaquero { width: 100%; height: auto; display: block; overflow: visible; }
      .dw-lado + .dw-lado .dw-vaquero { transform: scaleX(-1); }
      .dw-nombre { position: relative; z-index: 1; padding: .5vh 2.2vh .7vh; font: 400 3.8vh/1.1 var(--titulo); color: #fff; background: var(--dw-color); border: .5vh solid var(--tinta);
                   border-radius: 99vh; box-shadow: 0 .5vh var(--tinta); -webkit-text-stroke: .16em var(--tinta); paint-order: stroke fill; white-space: nowrap; }
      .dw-apuestas { position: absolute; bottom: 100%; display: flex; flex-wrap: wrap; justify-content: center; gap: .6vh; margin-bottom: -2vh; }
      .dw-apuestas img { width: 6vh; height: 6vh; border-radius: 50%; border: .5vh solid; background: #fff; box-sizing: border-box; }
      .dw-tiempo { position: absolute; z-index: 1; bottom: 9vh; padding: .4vh 1.6vh; font: 400 4.4vh var(--titulo); background: var(--sol);
                   border: .5vh solid var(--tinta); border-radius: 2vh; }
      .dw-tiempo:empty { display: none; }

      .dw-cuerpo { transform-origin: 112px 306px; animation: dw-respira 1.4s ease-in-out infinite alternate; }
      @keyframes dw-respira { from { transform: none; } to { transform: scaleY(.975) rotate(-.8deg); } }
      .dw-brazo { transform-origin: 136px 168px; transform: rotate(-150deg); transition: transform .3s; }
      .dw-fogonazo { opacity: 0; }
      .dw-bajado .dw-brazo { transform: none; }
      .dw-dispara .dw-brazo { transform: rotate(-90deg); transition: transform .06s; }
      .dw-dispara .dw-fogonazo { animation: dw-fogonazo .35s ease-out; }
      @keyframes dw-fogonazo { 0%, 60% { opacity: 1; } to { opacity: 0; } }
      .dw-cae .dw-cuerpo { animation: dw-cae .7s .1s cubic-bezier(.5, 0, .7, 1.3) forwards; }
      @keyframes dw-cae { to { transform: translate(125px, -14px) rotate(-86deg); } }
      .dw-cae .dw-sombrero { transform-origin: 110px 60px; animation: dw-vuela .9s ease-out forwards; }
      @keyframes dw-vuela { 45% { transform: translate(60px, -40px) rotate(150deg); } to { transform: translate(10px, -34px) rotate(24deg); } }

      /* Al principio y al final: las caras de la gente */
      .dw-listos { position: absolute; left: 5vw; right: 5vw; top: 50vh; display: flex; flex-wrap: wrap; justify-content: center; gap: 2vh; }
      .dw-persona { display: flex; flex-direction: column; align-items: center; gap: .5vh; padding: 1.2vh 1.8vh; font: 400 2.6vh var(--titulo);
                    background: #fff; border: .5vh solid var(--tinta); border-radius: 2.4vh; box-shadow: 0 .6vh var(--tinta); }
      .dw-persona img { width: 11vh; height: 11vh; border-radius: 50%; border: .6vh solid; background: #fff; box-sizing: border-box; }
      .dw-ok { background: var(--sol); }
      [data-fase="final"] .dw-persona { font-size: 4vh; }
      [data-fase="final"] .dw-persona img { width: 20vh; height: 20vh; }
      .dw-mejor { flex-basis: 100%; font: 400 3.6vh var(--titulo); color: #fff; -webkit-text-stroke: .18em var(--tinta); paint-order: stroke fill; }

      /* Tele en vertical */
      @media (max-aspect-ratio: 1/1) {
        .dw-ronda { top: 13vh; }
        .dw-cartel { top: 32vh; font-size: min(5vh, 8vw); width: max-content; }
        .dw-senuelo { font-size: min(8vh, 13vw); }
        .dw-ya { font-size: min(16vh, 26vw); }
        .dw-lado { width: 42vw; left: 4vw; bottom: 9vh; }
        .dw-lado + .dw-lado { right: 4vw; }
        .dw-nombre { font-size: min(3vh, 5vw); }
        .dw-persona img { width: 8vh; height: 8vh; }
        .dw-persona { font-size: 2vh; }
      }
    </style>
    <div class="dw-caja">
      ${PUEBLO}
      <div class="dw-ronda fj-pastilla" hidden></div>
      <div class="dw-lado" hidden></div>
      <div class="dw-lado" hidden></div>
      <div class="dw-cartel"></div>
      <div class="dw-listos"></div>
    </div>
  `;
  const uno = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    caja: uno('.dw-caja'), ronda: uno('.dw-ronda'), cartel: uno('.dw-cartel'), listos: uno('.dw-listos'),
    lados: [...ctx.contenedor.querySelectorAll('.dw-lado')].map((caja) => ({ caja })),
  };
}

// El texto grande del centro. clase = 'dw-senuelo' o 'dw-ya'
function cartel(texto, clase = '') {
  el.cartel.className = 'dw-cartel ' + clase;
  el.cartel.textContent = texto;
  if (texto !== '…') aparecer(el.cartel);
}

function ponerDuelistas() {
  [duelo.a, duelo.b].forEach((j, i) => {
    const lado = el.lados[i];
    lado.caja.hidden = false;
    lado.caja.className = 'dw-lado';
    lado.caja.style.setProperty('--dw-color', j.color);
    lado.caja.innerHTML = `<div class="dw-apuestas"></div>${vaquero(j.color)}<div class="dw-tiempo"></div><div class="dw-nombre"></div>`;
    lado.caja.querySelector('.dw-cara').setAttribute('href', j.avatar);
    lado.caja.querySelector('.dw-nombre').textContent = j.nombre;   // textContent: ¡nunca innerHTML con nombres!
    lado.apuestas = lado.caja.querySelector('.dw-apuestas');
    lado.tiempo = lado.caja.querySelector('.dw-tiempo');
    aparecer(lado.caja, { desde: 'abajo', retraso: i * 200 });
  });
}

// El vaquero de la tele baja el brazo cuando lo baja el jugador
function pintarPosturas() {
  [duelo.a, duelo.b].forEach((j, i) => {
    const bajado = conectados.has(j.id) && (duelo.conBoton || fase !== 'bajar' || duelo.abajo.has(j.id));
    el.lados[i].caja.classList.toggle('dw-bajado', bajado);
    el.lados[i].caja.classList.remove('dw-dispara');
  });
}

function disparar(id) {
  el.lados[duelo.a.id === id ? 0 : 1].caja.classList.add('dw-dispara');
  ctx.sonido(DISPARO);
}

function persona(j) {
  const caja = document.createElement('div');
  caja.className = 'dw-persona';
  const nombre = document.createElement('span');
  nombre.textContent = j.nombre;
  caja.append(imagen(j), nombre);
  return caja;
}

function imagen(j) {
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  img.style.borderColor = j.color;
  return img;
}

// 412 → '0,41 s'
const segundos = (ms) => (ms / 1000).toFixed(2).replace('.', ',') + ' s';

// ['Ana', 'Jan', 'Ian'] → 'Ana, Jan y Ian'
function unirNombres(nombres) {
  return nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres.at(-1) : nombres[0] || '';
}
