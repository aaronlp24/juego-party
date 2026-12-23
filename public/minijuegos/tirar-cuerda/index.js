// =============================================================
//  TIRAR LA CUERDA  (solo por equipos, de 2 a 4 equipos)
//
//  CÓMO SE JUEGA:
//    - Cada equipo tira de su cuerda. En el centro hay un nudo 🎀.
//    - Cada vez que alguien pulsa "¡TIRA!" en su móvil, el nudo se
//      mueve un poquito hacia su equipo.
//    - Gana el equipo que arrastre el nudo hasta su raya. Si se acaba
//      el tiempo, gana el que lo tenga más cerca (si van igualados, empate).
//
//  JUSTO PARA TODOS:
//    - Cada tirón se divide entre los jugadores del equipo. Así un equipo
//      de 3 no gana a uno de 2 solo por ser más: cuenta lo RÁPIDO que
//      pulsáis de media, no cuántos sois.
//    - Como mucho se cuentan unos 18 tirones por segundo por jugador
//      (para que nadie haga trampa con un programa que pulse solo).
//
//  CÓMO FUNCIONA POR DENTRO:
//    - El nudo tiene una posición (x, y) y una velocidad. (0, 0) es el centro.
//    - Cada equipo tira en una DIRECCIÓN: con 2 equipos, izquierda y derecha;
//      con 3 o 4, repartidas en círculo.
//    - Un tirón suma velocidad en la dirección de su equipo. Los tirones
//      de equipos contrarios se anulan entre sí.
//    - La velocidad se va frenando sola (rozamiento).
//    - "Cuánto ha avanzado un equipo" = cuánto se ha movido el nudo en su
//      dirección (se calcula con el producto escalar: x·dx + y·dy).
// =============================================================

import { aparecer } from '../../comun/fondo-juego.js';

const SEGUNDOS = 30;          // lo que dura el tira y afloja
const PREPARADOS_MS = 2500;   // "¡Preparados!" antes de empezar
const RAYA = 0.55;            // hasta dónde hay que arrastrar el nudo para ganar
const IMPULSO = 0.06;         // cuánto empuja un tirón (se divide entre los del equipo)
const FRENO = 3;              // rozamiento: cuanto más alto, antes se para el nudo
const MS_ENTRE_TIRONES = 55;  // tirones más seguidos que esto (de un mismo jugador) no cuentan
const PUNTOS_POR_PUESTO = [100, 40, 20, 0]; // 1º, 2º, 3º y 4º equipo
const PUNTOS_EMPATE = 50;     // si se acaba el tiempo y van empatados en cabeza
const EMPATE = 0.02;          // menos ventaja que esto al acabar el tiempo = empate

// El dibujo de la tele usa un "lienzo" SVG de 1600 x 900.
const ANCHO = 1600, ALTO = 900;
const CENTRO = { x: 800, y: 480 }; // con 2 equipos baja un poco (ver empezar)
// Cuántos píxeles mide "1" del juego. Con 2 equipos (izquierda y derecha)
// aprovechamos lo ancha que es la tele; con 3 o 4, igual en todas las
// direcciones, para que todas las rayas estén a la misma distancia del nudo.
let escala = { x: 640, y: 330 };
const SVG = 'http://www.w3.org/2000/svg';

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let equipos = [];        // [{ id, nombre, emoji, color, dir: {x, y}, ids: [...], activos, tirones, el: {...} }]
let equipoDe = {};       // { j1: (el equipo de j1), ... }
let ultimoTiron = {};    // { j1: momento del último tirón que contó }
let avatares = {};       // { j1: { cuerpo, manos, nombre, x, y } }: los personajes, para hacerlos "tirar"
let nudo = { x: 0, y: 0, vx: 0, vy: 0 };
let fase = 'preparados'; // 'preparados' → 'tirando' → 'final'
let terminado = false;
let ganador = null;
let cuenta = null;
let el = {};             // elementos de la tele que cambian (cuerdas, nudo, textos)


export default {
  nombre: 'Tirar la cuerda',
  autor: 'Aaron',
  instrucciones: '¡Pulsad TIRA sin parar para arrastrar el nudo hasta vuestra raya!',
  jugadores: { min: 2, max: 8 },
  equipos: 'solo',          // solo sale en partidas por equipos
  numEquipos: [2, 3, 4],

  empezar(jugadores, herramientas) {
    ctx = herramientas;
    equipoDe = {};
    ultimoTiron = {};
    avatares = {};
    nudo = { x: 0, y: 0, vx: 0, vy: 0 };
    fase = 'preparados';
    terminado = false;
    ganador = null;
    cuenta = null;

    // Cada equipo tira en una dirección, repartidas en círculo:
    // con 2 equipos, izquierda y derecha; con 3, izquierda y dos a la derecha;
    // con 4, en diagonal (así arriba en el centro queda sitio para la barra de la tele).
    const n = ctx.equipos.length;
    CENTRO.y = n === 2 ? 580 : n === 3 ? 420 : 450;
    escala = n === 2 ? { x: 640, y: 330 } : n === 3 ? { x: 310, y: 310 } : { x: 360, y: 360 };
    const inicio = n === 4 ? Math.PI + Math.PI / 4 : Math.PI;
    equipos = ctx.equipos.map((e, i) => {
      const angulo = inicio + (i * 2 * Math.PI) / n;
      const equipo = {
        id: e.id,
        nombre: e.nombre,
        emoji: e.emoji,
        color: e.color,
        dir: { x: Math.cos(angulo), y: Math.sin(angulo) },
        ids: [...e.jugadores],
        activos: e.jugadores.length, // jugadores conectados (para dividir los tirones)
        tirones: 0,                  // para enseñar cuántos lleva
      };
      for (const id of equipo.ids) equipoDe[id] = equipo;
      return equipo;
    });

    dibujarEscena(jugadores);
    pintar();

    // Mientras nos preparamos, los móviles esperan
    ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🪢', texto: '¡Prepárate para tirar!' });
    ctx.mensaje('🪢 ¡Preparados…!');

    ctx.esperar(PREPARADOS_MS, () => {
      fase = 'tirando';
      ponerAviso('¡YA!');
      ctx.esperar(800, () => ponerAviso(''));
      for (const { cuerpo, manos } of Object.values(avatares)) {
        cuerpo.classList.add('tc-tirando');
        manos.classList.add('tc-tirando');
      }
      ctx.sonido('go');
      ctx.mensaje('💪 ¡Pulsad TIRA sin parar!');
      // A cada jugador, un botón enorme del color de su equipo
      for (const equipo of equipos) {
        for (const id of equipo.ids) {
          ctx.mandarPantalla(id, {
            tipo: 'botones',
            titulo: `${equipo.emoji} ${equipo.nombre}`,
            opciones: [{ texto: '💪 ¡TIRA!', color: equipo.color }],
            unaVez: false,  // se puede pulsar todas las veces que quieras
          });
        }
      }
      cuenta = ctx.cuentaAtras(SEGUNDOS, () => acabar(ganadorPorTiempo()));
    });
  },

  alRecibirInput(idJugador, datos) {
    if (fase !== 'tirando' || datos.accion !== 'boton') return;
    const equipo = equipoDe[idJugador];
    if (!equipo) return;

    // Tirones demasiado seguidos no cuentan (anti-trampas)
    const ahora = performance.now();
    if (ahora - (ultimoTiron[idJugador] || 0) < MS_ENTRE_TIRONES) return;
    ultimoTiron[idJugador] = ahora;

    // El tirón empuja el nudo hacia su equipo, dividido entre los del equipo
    const fuerza = IMPULSO / Math.max(1, equipo.activos);
    nudo.vx += equipo.dir.x * fuerza;
    nudo.vy += equipo.dir.y * fuerza;
    equipo.tirones++;
    animarTiron(idJugador, equipo);
  },

  actualizar(dt) {
    if (fase !== 'tirando') return;

    // El nudo se mueve con su velocidad, y la velocidad se va frenando
    const freno = Math.exp(-FRENO * dt);
    nudo.vx *= freno;
    nudo.vy *= freno;
    nudo.x += nudo.vx * dt;
    nudo.y += nudo.vy * dt;

    pintar();

    // ¿Algún equipo ha llegado a su raya?
    const mejor = mejorEquipo();
    if (avance(mejor) >= RAYA) acabar(mejor);
  },

  haTerminado() {
    return terminado;
  },

  // Puntos por equipo (e1, e2…) según el puesto. Los jugadores ganan
  // lo mismo que su equipo (así también suman en su marcador personal).
  // Los equipos casi igualados comparten puesto.
  puntos() {
    const resultado = {};
    for (const equipo of equipos) {
      let puntos;
      if (equipo === ganador) {
        puntos = PUNTOS_POR_PUESTO[0];
      } else {
        // Puesto = cuántos equipos han quedado claramente por delante
        const delante = equipos.filter((e) => e !== equipo &&
          (e === ganador || avance(e) > avance(equipo) + EMPATE)).length;
        // Sin ganador (empate), los que comparten el primer puesto se llevan PUNTOS_EMPATE
        puntos = delante === 0 ? PUNTOS_EMPATE : (PUNTOS_POR_PUESTO[delante] ?? 0);
      }
      resultado[equipo.id] = puntos;
      for (const id of equipo.ids) resultado[id] = puntos;
    }
    return resultado;
  },

  limpiar() {
    // La tele ya vacía el contenedor y cancela cuentaAtras y esperar.
    el = {};
  },

  // Si alguien se va, su equipo divide los tirones entre menos gente
  alDesconectarseJugador(id) {
    const equipo = equipoDe[id];
    if (equipo) equipo.activos = Math.max(1, equipo.activos - 1);
  },
  alVolverJugador(id) {
    const equipo = equipoDe[id];
    if (equipo) equipo.activos = Math.min(equipo.ids.length, equipo.activos + 1);
  },
};


// =============================================================
//  FUNCIONES DE AYUDA
// =============================================================

// Cuánto se ha movido el nudo hacia un equipo (0 = centro, RAYA = ha ganado)
function avance(equipo) {
  return nudo.x * equipo.dir.x + nudo.y * equipo.dir.y;
}

// El equipo que va ganando (el que tiene el nudo más cerca)
function mejorEquipo() {
  return equipos.reduce((mejor, e) => (avance(e) > avance(mejor) ? e : mejor), equipos[0]);
}

// Al acabarse el tiempo: gana el que va primero, si le saca algo de ventaja
// al segundo. Si no (p. ej. nadie ha tirado), es empate y devuelve null.
function ganadorPorTiempo() {
  const ordenados = [...equipos].sort((a, b) => avance(b) - avance(a));
  return avance(ordenados[0]) - avance(ordenados[1]) >= EMPATE ? ordenados[0] : null;
}

// Pasa una posición "de juego" (el nudo en el centro = 0,0) a un punto del dibujo
function aPantalla(x, y) {
  return { x: CENTRO.x + x * escala.x, y: CENTRO.y + y * escala.y };
}

// Se acaba: enseñamos quién ha ganado y, 3,5 s después, terminamos.
// equipo = null → empate.
function acabar(equipo) {
  if (fase === 'final') return;
  fase = 'final';
  ganador = equipo;
  cuenta?.parar();

  if (!equipo) {
    ponerAviso('¡Empate!');
    ctx.mensaje('🤝 ¡Empate!');
    ctx.sonido('puntos');
    ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🤝', texto: '¡Empate!' });
    ctx.esperar(3500, () => { terminado = true; });
    return;
  }

  ponerAviso(`¡Gana el ${equipo.nombre}!`, equipo.color);
  celebrar(equipo);
  ctx.mensaje(`🏆 ¡Gana el ${equipo.nombre}!`);
  ctx.sonido('fanfarria');
  // Confeti saliendo desde donde está el equipo ganador
  const punto = aPantalla(equipo.dir.x, equipo.dir.y);
  ctx.confeti({ colores: [equipo.color, '#ffffff'], x: punto.x / ANCHO, y: punto.y / ALTO });

  for (const e of equipos) {
    const gana = e === equipo;
    for (const id of e.ids) {
      ctx.mandarPantalla(id, {
        tipo: 'espera',
        emoji: gana ? '🏆' : '😮‍💨',
        texto: gana ? '¡Habéis ganado!' : `Ha ganado el ${equipo.nombre}`,
      });
    }
  }
  ctx.esperar(3500, () => {
    terminado = true;
  });
}

// Crea una etiqueta SVG con sus atributos
function crear(etiqueta, atributos = {}) {
  const elemento = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) elemento.setAttribute(nombre, valor);
  return elemento;
}

// Un grupo SVG con un dibujo FIJO dentro (nunca con textos de los jugadores)
function dibujo(contenido, atributos = {}) {
  const grupo = crear('g', atributos);
  grupo.innerHTML = contenido;
  return grupo;
}

// Dibuja todo lo que no se mueve (y guarda lo que sí, en "el")
function dibujarEscena(jugadores) {
  ctx.contenedor.innerHTML = `
    <style>
      .tc-caja { position: absolute; inset: 0; overflow: hidden; background: #7ed957; }
      .tc-caja svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }

      /* Abajo: una ficha por equipo */
      .tc-marcador { position: absolute; left: 0; right: 0; bottom: 3vh; z-index: 1; display: flex; justify-content: center; gap: 1.5vh 2vw; flex-wrap: wrap; }
      .tc-ficha { display: flex; gap: 1.4vh; align-items: center; padding: .7vh 1vh .7vh 2.2vh; border: .5vh solid var(--tinta); border-radius: 99vh;
                  background: var(--suyo); box-shadow: 0 .7vh 0 var(--tinta); color: #fff; white-space: nowrap; font: 400 min(3.4vh, 4.2vw) var(--titulo);
                  -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .tc-ficha b { min-width: 2.6em; padding: .1em .5em; text-align: center; font-weight: 400; color: var(--tinta); -webkit-text-stroke: 0; background: #fff; border-radius: 99vh; }

      /* Los personajes. Cada animación va en un grupo distinto para que no se pisen */
      .tc-tiron { transition: transform .09s ease-out; }
      .tc-esfuerzo { animation: tc-esfuerzo .16s linear infinite alternate; animation-play-state: paused; }
      .tc-tirando .tc-esfuerzo { animation-play-state: running; }
      @keyframes tc-esfuerzo { from { transform: translateX(-1.5px); } to { transform: translateX(1.5px) rotate(1deg); } }
      .tc-gana .tc-esfuerzo { animation: tc-celebra .45s ease-in-out infinite alternate; animation-play-state: running; }
      @keyframes tc-celebra { from { transform: none; } to { transform: translateY(-46px); } }
      .tc-pierde { transition: transform .7s cubic-bezier(.5, 0, .8, .6); }
      .tc-nombre { font: 400 24px var(--titulo); text-anchor: middle; fill: #fff; stroke: var(--tinta); stroke-width: 7px; paint-order: stroke; stroke-linejoin: round; }

      .tc-fan { animation: tc-bote .5s ease-in-out infinite alternate; }
      .tc-gana-fans .tc-fan { animation-duration: .22s; }
      @keyframes tc-bote { from { transform: translateY(6px); } to { transform: translateY(-14px); } }
      .tc-nube { animation: tc-nube 60s linear infinite alternate; }
      @keyframes tc-nube { from { transform: translateX(-160px); } to { transform: translateX(160px); } }
      .tc-tela { animation: tc-tela 1s ease-in-out infinite alternate; }
      @keyframes tc-tela { from { transform: skewY(-7deg); } to { transform: skewY(7deg) scaleX(.92); } }
      .tc-lazo { animation: tc-lazo .7s ease-in-out infinite alternate; }
      @keyframes tc-lazo { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
      .tc-aviso { transform-box: fill-box; transform-origin: center; }
    </style>
    <div class="tc-caja"><div class="tc-marcador"></div></div>
  `;
  // Con 3 o 4 equipos solo se usa el centro del dibujo: con un "viewBox" más estrecho
  // se ve igual en la tele y más grande en una pantalla en vertical.
  const anchoUtil = equipos.length === 2 ? ANCHO : 1000;
  const lienzo = crear('svg', {
    viewBox: `0 0 ${anchoUtil} ${ALTO}`, preserveAspectRatio: 'xMidYMid meet',
    stroke: '#152f59', 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
  });
  const svg = crear('g', { transform: `translate(${(anchoUtil - ANCHO) / 2} 0)` });
  lienzo.append(svg);
  ctx.contenedor.querySelector('.tc-caja').append(lienzo);
  svg.append(paisaje());

  // El charco de barro del centro
  const barro = { x: Math.min(300, escala.x * RAYA - 45), y: equipos.length === 2 ? 92 : escala.y * RAYA - 45 };
  svg.append(dibujo(`
    <ellipse rx="${barro.x}" ry="${barro.y}" fill="#8a5a33"/>
    <ellipse cy="8" rx="${barro.x - 22}" ry="${barro.y - 22}" fill="#a66f42" stroke="none"/>
    <path d="M${-barro.x * 0.6} ${-barro.y * 0.25}q40-16 84-6M${barro.x * 0.2} ${barro.y * 0.45}q50 12 96-6" fill="none" stroke="#c99462"/>
    <circle cx="${barro.x * 0.45}" cy="${-barro.y * 0.35}" r="13" fill="#c99462" stroke-width="4"/>
    <circle cx="${-barro.x * 0.3}" cy="${barro.y * 0.5}" r="9" fill="#c99462" stroke-width="4"/>
  `, { transform: `translate(${CENTRO.x} ${CENTRO.y + (equipos.length === 2 ? 70 : 0)})` }));

  el.cuerdas = {};
  el.marcadores = {};
  const porId = Object.fromEntries(jugadores.map((j) => [j.id, j]));
  const personajes = [];                // para dibujarlos de atrás hacia delante
  const capaCuerdas = crear('g');
  const capaManos = crear('g');         // las manos, siempre por delante de la cuerda
  const capaNombres = crear('g');       // y los nombres, por delante de todo

  for (const equipo of equipos) {
    const { dir } = equipo;
    const dosEquipos = equipos.length === 2;
    const perpendicular = { x: -dir.y, y: dir.x };

    // La RAYA de este equipo, pintada en la hierba, con una bandera de su color
    const raya = aPantalla(dir.x * RAYA, dir.y * RAYA);
    const largo = 90;
    const puntas = [
      { x: raya.x + perpendicular.x * largo, y: raya.y + perpendicular.y * largo },
      { x: raya.x - perpendicular.x * largo, y: raya.y - perpendicular.y * largo },
    ];
    const deLado = { x1: puntas[0].x, y1: puntas[0].y, x2: puntas[1].x, y2: puntas[1].y };
    svg.append(crear('line', { ...deLado, 'stroke-width': 26 }), crear('line', { ...deLado, stroke: '#fff', 'stroke-width': 15 }),
      crear('line', { ...deLado, stroke: equipo.color, 'stroke-width': 15, 'stroke-dasharray': '26 34' }));
    const atras = puntas[0].y < puntas[1].y ? puntas[0] : puntas[1]; // la punta que queda más lejos
    const bandera = dibujo('<path d="M0 0v-92" stroke-width="9"/><path class="tc-tela" d="M4-92q22-12 58 4v34q-34-14-58-2z"/>',
      { transform: `translate(${atras.x} ${atras.y})`, fill: equipo.color });
    svg.append(bandera);

    // La cuerda: del nudo hasta el equipo (se actualiza en pintar)
    const cuerda = [
      crear('line', { 'stroke-width': 25 }),
      crear('line', { stroke: '#f0c983', 'stroke-width': 14 }),
      crear('line', { stroke: '#b98443', 'stroke-width': 14, 'stroke-dasharray': '7 15', 'stroke-linecap': 'butt' }),
    ];
    capaCuerdas.append(...cuerda);
    el.cuerdas[equipo.id] = cuerda;

    // Los jugadores del equipo, en fila agarrando la cuerda, uno detrás de otro
    // (más apretados si son muchos, para que no se salgan de la pantalla)
    const extremo = aPantalla(dir.x * (dosEquipos ? 0.6 : 0.7), dir.y * 0.7);
    const separacion = Math.min(dosEquipos ? 120 : 90, (dosEquipos ? 240 : 125) / Math.max(1, equipo.ids.length - 1));
    const tamano = dosEquipos ? Math.min(1.35, Math.max(1, separacion / 80)) : 0.9;
    // La cuerda llega un poco más allá del último de la fila
    const largoFila = separacion * Math.max(0, equipo.ids.length - 1) + 60;
    equipo.finCuerda = { x: extremo.x + dir.x * largoFila, y: extremo.y + dir.y * largoFila };

    equipo.ids.forEach((id, i) => {
      const j = porId[id];
      if (!j) return;
      const x = extremo.x + dir.x * separacion * i;
      const y = extremo.y + dir.y * separacion * i;
      const { cuerpo, manos, nombre } = crearPersonaje(j, equipo, tamano, i % 2 === 1);
      personajes.push({ y, cuerpo });
      capaManos.append(manos);
      capaNombres.append(nombre);
      avatares[id] = { cuerpo, manos, nombre, x, y };
    });

    // Abajo, una ficha por equipo con su nombre y cuántos tirones lleva
    const ficha = document.createElement('div');
    ficha.className = 'tc-ficha';
    ficha.style.setProperty('--suyo', equipo.color);
    const nombreEquipo = document.createElement('span');
    nombreEquipo.textContent = equipo.nombre;
    const contador = document.createElement('b');
    ficha.append(nombreEquipo, contador);
    ctx.contenedor.querySelector('.tc-marcador').append(ficha);
    el.marcadores[equipo.id] = contador;
  }

  // Los de más arriba están más lejos: se dibujan primero
  personajes.sort((a, b) => a.y - b.y);
  const cuerpos = personajes.map((p) => p.cuerpo);
  // Con 2 equipos la cuerda pasa por delante de los cuerpos. Con más va en diagonal
  // y taparía las caras, así que pasa por detrás.
  if (equipos.length === 2) svg.append(...cuerpos, capaCuerdas, capaManos, capaNombres);
  else svg.append(capaCuerdas, ...cuerpos, capaManos, capaNombres);

  // El nudo: un lazo rojo, por encima de las cuerdas
  el.nudo = dibujo(`<g class="tc-lazo" fill="#ff4f5e">
    <path d="M-8 8l-20 52 22-8 8 20 10-60zM8 8l22 50-22-6-6 20-12-60z" fill="#d93348"/>
    <path d="M0 0q-30-38-56-24-10 24 0 46 26 12 56-22zM0 0q30-38 56-24 10 24 0 46-26 12-56-22z"/>
    <rect x="-15" y="-17" width="30" height="34" rx="11" fill="#ff7d88"/>
  </g>`);
  svg.append(el.nudo);

  // Texto grande en el centro ("¡Preparados!", "¡YA!", "¡Gana…!")
  el.aviso = crear('text', {
    class: 'tc-aviso', x: CENTRO.x, y: equipos.length === 2 ? 440 : CENTRO.y - 70, 'text-anchor': 'middle', fill: '#fff', 'stroke-width': 20, 'paint-order': 'stroke',
    style: `font: 400 ${equipos.length === 2 ? 112 : 78}px var(--titulo)`,
  });
  svg.append(el.aviso);
  ponerAviso('¡Preparados!');
}

// El texto grande del centro, entrando con un salto
function ponerAviso(texto, color = '#fff') {
  el.aviso.textContent = texto;
  el.aviso.setAttribute('fill', color);
  if (texto) aparecer(el.aviso);
}

// El fondo: cielo, montes, el público detrás de la valla y la hierba.
// Se sale mucho del lienzo por todos lados: así también llena una pantalla en vertical.
function paisaje() {
  const horizonte = equipos.length === 2 ? 330 : 150; // con 3 o 4 equipos hace falta más campo
  // Franjas de césped que se abren desde el centro (abajo, 5 veces más anchas)
  const abajo = (x) => 800 + (x - 800) * 5;
  let hierba = '';
  for (let x = -1700; x < 3300; x += 200) {
    hierba += `<path d="M${x} ${horizonte}H${x + 100}L${abajo(x + 100)} ${horizonte + 2600}H${abajo(x)}z" fill="#8fe366"/>`;
  }
  let banderines = '';
  const colores = ['#ff4f5e', '#ffda38', '#3d8bff', '#35d97c', '#ff8bd0'];
  for (let i = 0; i < 21; i++) {
    // La cuerda de los banderines hace dos curvas
    const vaiven = (i % 10.5) / 10.5;
    const y = 22 + Math.sin(vaiven * Math.PI) * 60;
    banderines += `<path d="M${i * 78 - 6} ${y}h50l-25 44z" fill="${colores[i % 5]}" stroke-width="5"/>`;
  }
  let publico = '';
  for (let i = 0; i < 24; i++) {
    const x = i * 72 - 30 + (i % 2) * 14;
    publico += `<g transform="translate(${x} ${horizonte - 34 - (i % 3) * 16})"><g class="tc-fan" style="animation-delay:-${(i * 0.37) % 1}s" fill="${colores[(i * 3) % 5]}" stroke-width="5">
      <path d="M-24 8l-13-34M24 8l13-34" fill="none" stroke-width="10"/><path d="M-27 60V0a27 27 0 0 1 54 0v60z"/>
      <circle cx="-9" cy="-2" r="4" fill="#152f59" stroke="none"/><circle cx="9" cy="-2" r="4" fill="#152f59" stroke="none"/><path d="M-8 10q8 10 16 0" fill="none" stroke-width="4"/></g></g>`;
  }
  let valla = '';
  for (let i = -20; i < 60; i++) valla += `<path d="M${i * 44} ${horizonte + 22}v-46l14-14 14 14v46z" fill="#fff" stroke-width="5"/>`;
  let flores = '';
  for (let i = 0; i < 26; i++) {
    const x = (i * 613) % 1600, y = horizonte + 90 + ((i * 337) % 1100);
    if (Math.abs(y - CENTRO.y) < 150 && equipos.length === 2) continue; // que no molesten en la pista
    flores += `<g transform="translate(${x} ${y})" stroke="none"><circle r="16" fill="#fff"/><circle r="7" fill="#ffb92e"/></g>`;
  }
  const nube = '<path d="M-90 30q-34 0-34-28t36-28q8-40 52-40 34 0 46 30 40-10 50 24 34 4 30 26-2 16-30 16z" fill="#fff" stroke="none" opacity=".9"/>';
  return dibujo(`
    <rect x="-3000" y="-3000" width="7600" height="6000" fill="#7fd3ff" stroke="none"/>
    <rect x="-3000" y="${horizonte - 260}" width="7600" height="400" fill="#c4eeff" stroke="none" opacity=".6"/>
    ${[[180, -420], [1240, -640], [700, -190], [1400, 120], [260, 150]].map(([x, y]) => `<g transform="translate(${x} ${y})"><g class="tc-nube">${nube}</g></g>`).join('')}
    <path d="M-3000 ${horizonte}V${horizonte - 90}H-200Q100 ${horizonte - 230} 420 ${horizonte - 110}T1000 ${horizonte - 130}T1800 ${horizonte - 100}H4600V${horizonte + 20}z" fill="#5cc98a" stroke="none"/>
    <path d="M-20 16Q400 160 800 22 1200 160 1620 16" fill="none"/>${banderines}
    ${publico}
    <rect x="-3000" y="${horizonte}" width="7600" height="4000" fill="#7ed957" stroke="none"/>
    <g stroke="none">${hierba}</g>
    <path d="M-900 ${horizonte - 8}h3400" stroke-width="16"/>${valla}
    ${flores}
  `, { class: 'tc-paisaje' });
}

// Un personaje: la cabeza es el avatar y el cuerpo, del color de su equipo.
// El punto (0, 0) es donde agarra la cuerda. Las manos van aparte, por delante de la cuerda.
function crearPersonaje(j, equipo, tamano, nombreAbajo) {
  const lado = equipo.dir.x < 0 ? -1 : 1;      // hacia dónde tira
  const inclinado = 13 * Math.abs(equipo.dir.x) * lado;

  // Tres grupos, uno dentro de otro: posición → tirón → temblor
  const montar = (contenido) => {
    const fuera = crear('g', { class: 'tc-personaje' });
    const tiron = crear('g', { class: 'tc-tiron' });
    const esfuerzo = crear('g', { class: 'tc-esfuerzo' });
    esfuerzo.append(contenido);
    tiron.append(esfuerzo);
    fuera.append(tiron);
    return fuera;
  };
  const postura = `scale(${tamano}) rotate(${inclinado} 0 78)`;

  const figura = dibujo(`
    <g fill="none">
      <path d="M-12 50L${-12 - lado * 24} 84M12 50L${12 - lado * 24} 84" stroke-width="22"/>
      <path d="M-12 50L${-12 - lado * 24} 82M12 50L${12 - lado * 24} 82" stroke="#40548c" stroke-width="10"/>
    </g>
    <path d="M${-22 - lado * 24} 86h${26}M${2 - lado * 24} 86h${26}" stroke-width="15"/>
    <rect x="-29" y="-22" width="58" height="80" rx="25" fill="${equipo.color}"/>
    <path d="M-18 34h36" stroke="#fff" stroke-width="9" opacity=".75"/>
    <circle cy="-50" r="40" fill="${equipo.color}"/>
    <circle cy="-50" r="33" fill="#fff" stroke="none"/>
  `, { transform: postura });
  const recorte = crear('clipPath', { id: `tc-recorte-${j.id}` });
  recorte.append(crear('circle', { cx: 0, cy: -50, r: 33 }));
  figura.append(recorte, crear('image', { href: j.avatar, x: -33, y: -83, width: 66, height: 66, 'clip-path': `url(#tc-recorte-${j.id})` }));
  const cuerpo = montar(figura);

  // El nombre, sin moverse. Si la fila va en horizontal, a los pies (en dos alturas para
  // que no se pisen). Si va en diagonal, al lado.
  const enDiagonal = Math.abs(equipo.dir.y) > 0.1;
  const nombre = crear('text', enDiagonal
    ? { class: 'tc-nombre', x: lado * 52, y: 24, style: `text-anchor: ${lado < 0 ? 'end' : 'start'}` }
    : { class: 'tc-nombre', y: 122 * tamano + (nombreAbajo ? 28 : 0) });
  nombre.textContent = j.nombre; // textContent: ¡nunca innerHTML con nombres!

  const manos = montar(dibujo(`
    <path d="M${lado * 18}-8Q${-lado * 6} 14 ${-lado * 26} 2" fill="none" stroke-width="24"/>
    <path d="M${lado * 18}-8Q${-lado * 6} 14 ${-lado * 26} 2" fill="none" stroke="${equipo.color}" stroke-width="12"/>
    <circle cx="${-lado * 28}" r="13" fill="#fff"/><circle cx="${lado * 4}" cy="3" r="13" fill="#fff"/>
  `, { transform: postura }));
  return { cuerpo, manos, nombre };
}

// Mueve lo que cambia: el nudo, las cuerdas, los personajes y los contadores
function pintar() {
  if (!el.nudo) return;
  const n = aPantalla(nudo.x, nudo.y);
  el.nudo.setAttribute('transform', `translate(${n.x} ${n.y})`);
  // Los equipos también se mueven un poco con la cuerda
  const arrastre = { x: (n.x - CENTRO.x) * 0.16, y: (n.y - CENTRO.y) * 0.16 };
  for (const equipo of equipos) {
    const extremo = equipo.finCuerda;
    for (const linea of el.cuerdas[equipo.id]) {
      linea.setAttribute('x1', n.x);
      linea.setAttribute('y1', n.y);
      linea.setAttribute('x2', extremo.x + arrastre.x);
      linea.setAttribute('y2', extremo.y + arrastre.y);
    }
    for (const id of equipo.ids) {
      const personaje = avatares[id];
      if (!personaje) continue;
      const sitio = `translate(${personaje.x + arrastre.x} ${personaje.y + arrastre.y})`;
      personaje.cuerpo.setAttribute('transform', sitio);
      personaje.manos.setAttribute('transform', sitio);
      personaje.nombre.setAttribute('transform', sitio);
    }
    const texto = `💪 ${equipo.tirones}`;
    if (el.marcadores[equipo.id].textContent !== texto) el.marcadores[equipo.id].textContent = texto;
  }
}

// El que tira se echa hacia atrás un momento y levanta polvo
function animarTiron(id, equipo) {
  const personaje = avatares[id];
  if (!personaje) return;
  const partes = [personaje.cuerpo, personaje.manos].map((g) => g.firstChild);
  for (const parte of partes) parte.style.transform = `translate(${equipo.dir.x * 16}px, ${equipo.dir.y * 12}px) rotate(${equipo.dir.x * 5}deg)`;
  setTimeout(() => { for (const parte of partes) parte.style.transform = ''; }, 90);

  // Una nubecita de polvo en los pies (de una en una)
  if (personaje.polvo) return;
  personaje.polvo = true;
  const polvo = crear('circle', { cx: -equipo.dir.x * 34, cy: 88, r: 13, fill: '#fff', stroke: 'none' });
  personaje.cuerpo.prepend(polvo);
  polvo.animate([{ opacity: 0.9 }, { opacity: 0, transform: `translate(${-equipo.dir.x * 46}px, -26px)` }], { duration: 380 }).onfinish = () => {
    polvo.remove();
    personaje.polvo = false;
  };
}

// Al final: los que ganan saltan y los demás se van de cara al barro
function celebrar(equipoGanador) {
  ctx.contenedor.querySelector('.tc-paisaje').classList.add('tc-gana-fans');
  for (const equipo of equipos) {
    equipo.ids.forEach((id, i) => {
      const personaje = avatares[id];
      if (!personaje) return;
      for (const parte of [personaje.cuerpo, personaje.manos]) {
        parte.classList.remove('tc-tirando');
        parte.classList.add('tc-final');
        if (equipo === equipoGanador) {
          parte.classList.add('tc-gana');
          parte.querySelector('.tc-esfuerzo').style.animationDelay = `${-i * 0.15}s`;
        } else {
          const tiron = parte.firstChild;
          tiron.classList.add('tc-pierde');
          const lado = equipo.dir.x < 0 ? 1 : -1; // se caen hacia el centro
          // (después de que se acabe el último tirón, que también cambia el transform)
          ctx.esperar(120, () => {
            tiron.style.transform = `translate(${-equipo.dir.x * 170}px, ${85 - equipo.dir.y * 90}px) rotate(${lado * 82}deg)`;
          });
        }
      }
    });
  }
}
