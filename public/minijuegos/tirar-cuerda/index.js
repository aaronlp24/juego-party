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
const CENTRO = { x: 800, y: 480 };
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
let avatares = {};       // { j1: <image> } para hacerlos "tirar"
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
    escala = n === 2 ? { x: 640, y: 330 } : n === 3 ? { x: 340, y: 340 } : { x: 400, y: 400 };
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
      el.aviso.textContent = '¡YA!';
      ctx.esperar(800, () => { el.aviso.textContent = ''; });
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
    el.aviso.textContent = '¡Empate!';
    ctx.mensaje('🤝 ¡Empate!');
    ctx.sonido('puntos');
    ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🤝', texto: '¡Empate!' });
    ctx.esperar(3500, () => { terminado = true; });
    return;
  }

  el.aviso.textContent = `¡Gana el ${equipo.nombre}!`;
  el.aviso.setAttribute('fill', equipo.color);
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

// Dibuja todo lo que no se mueve (y guarda lo que sí, en "el")
function dibujarEscena(jugadores) {
  ctx.contenedor.innerHTML = `
    <style>
      .tc-caja { position: absolute; inset: 0; background: radial-gradient(circle at 50% 55%, #3b8b4a, #1f4d2b 75%); }
      .tc-caja svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; font-family: sans-serif; }
      .tc-marcador { position: absolute; left: 0; right: 0; bottom: 3vh; z-index: 1; display: flex; justify-content: center; gap: 1.5vw; flex-wrap: wrap; }
      .tc-ficha { display: flex; gap: 0.8vw; align-items: center; padding: 0.6vh 1.4vw; border: 4px solid; border-radius: 99px;
                  background: #0009; color: #fff; white-space: nowrap; font: 900 clamp(14px, min(2.4vh, 1.6vw), 30px) sans-serif; }
      .tc-tiron { transition: transform 0.08s; }
    </style>
    <div class="tc-caja"><div class="tc-marcador"></div></div>
  `;
  const svg = crear('svg', { viewBox: `0 0 ${ANCHO} ${ALTO}`, preserveAspectRatio: 'xMidYMid meet' });
  ctx.contenedor.querySelector('.tc-caja').append(svg);

  // Círculo de tierra en el centro
  svg.append(crear('ellipse', {
    cx: CENTRO.x, cy: CENTRO.y, rx: escala.x * RAYA, ry: escala.y * RAYA,
    fill: '#8a6a3f', opacity: 0.35,
  }));

  el.cuerdas = {};
  el.marcadores = {};
  const porId = Object.fromEntries(jugadores.map((j) => [j.id, j]));

  for (const equipo of equipos) {
    const { dir } = equipo;
    const perpendicular = { x: -dir.y, y: dir.x };

    // La RAYA de este equipo: una línea de su color atravesada en su camino
    const centroRaya = aPantalla(dir.x * RAYA, dir.y * RAYA);
    const largo = 90;
    svg.append(crear('line', {
      x1: centroRaya.x + perpendicular.x * largo, y1: centroRaya.y + perpendicular.y * largo,
      x2: centroRaya.x - perpendicular.x * largo, y2: centroRaya.y - perpendicular.y * largo,
      stroke: equipo.color, 'stroke-width': 10, 'stroke-dasharray': '22 14', 'stroke-linecap': 'round',
    }));

    // La cuerda: del nudo hasta el equipo (se actualiza en pintar)
    const cuerda = crear('line', { stroke: '#d9b77a', 'stroke-width': 16, 'stroke-linecap': 'round' });
    const trenzado = crear('line', { stroke: '#9c7a45', 'stroke-width': 16, 'stroke-dasharray': '6 12' });
    svg.append(cuerda, trenzado);
    el.cuerdas[equipo.id] = [cuerda, trenzado];

    // Los jugadores del equipo, en fila agarrando la cuerda, uno detrás de otro
    // (más apretados si son muchos, para que no se salgan de la pantalla)
    const extremo = aPantalla(dir.x * 0.7, dir.y * 0.7);
    const separacion = Math.min(90, (equipos.length === 2 ? 300 : 150) / Math.max(1, equipo.ids.length - 1));
    // La cuerda llega hasta el último de la fila
    const largoFila = separacion * Math.max(0, equipo.ids.length - 1) + 50;
    equipo.finCuerda = { x: extremo.x + dir.x * largoFila, y: extremo.y + dir.y * largoFila };
    equipo.ids.forEach((id, i) => {
      const j = porId[id];
      if (!j) return;
      // Un poco en zigzag a los lados de la cuerda
      const lado = i % 2 === 0 ? 1 : -1;
      const px = extremo.x + dir.x * separacion * i + perpendicular.x * 22 * lado;
      const py = extremo.y + dir.y * separacion * i + perpendicular.y * 22 * lado;
      const grupo = crear('g', { class: 'tc-tiron' });
      grupo.append(crear('circle', { cx: px, cy: py, r: 40, fill: equipo.color }));
      const recorte = crear('clipPath', { id: `tc-recorte-${id}` });
      recorte.append(crear('circle', { cx: px, cy: py, r: 34 }));
      grupo.append(recorte);
      grupo.append(crear('image', {
        href: j.avatar, x: px - 34, y: py - 34, width: 68, height: 68,
        'clip-path': `url(#tc-recorte-${id})`,
      }));
      const nombre = crear('text', {
        x: px, y: py + 64, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 'bold',
        fill: '#fff', stroke: '#0008', 'stroke-width': 4, 'paint-order': 'stroke',
      });
      nombre.textContent = j.nombre; // textContent: ¡nunca innerHTML con nombres!
      grupo.append(nombre);
      svg.append(grupo);
      avatares[id] = grupo;
    });

    // Abajo, una ficha por equipo con su nombre y cuántos tirones lleva
    const ficha = document.createElement('div');
    ficha.className = 'tc-ficha';
    ficha.style.borderColor = equipo.color;
    const nombreEquipo = document.createElement('span');
    nombreEquipo.textContent = `${equipo.emoji} ${equipo.nombre}`;
    nombreEquipo.style.color = equipo.color;
    const contador = document.createElement('b');
    ficha.append(nombreEquipo, contador);
    ctx.contenedor.querySelector('.tc-marcador').append(ficha);
    el.marcadores[equipo.id] = contador;
  }

  // El nudo (un lazo rojo), por encima de las cuerdas
  el.nudo = crear('g');
  el.nudo.append(
    crear('circle', { r: 30, fill: '#e8364a', stroke: '#fff', 'stroke-width': 6 }),
    crear('circle', { r: 10, fill: '#fff' }),
  );
  svg.append(el.nudo);

  // Texto grande en el centro ("¡Preparados!", "¡YA!", "¡Gana…!")
  el.aviso = crear('text', {
    x: CENTRO.x, y: CENTRO.y - 70, 'text-anchor': 'middle', 'font-size': 80, 'font-weight': 900,
    fill: '#fff', stroke: '#000a', 'stroke-width': 10, 'paint-order': 'stroke',
  });
  el.aviso.textContent = '¡Preparados!';
  svg.append(el.aviso);
}

// Mueve lo que cambia: el nudo, las cuerdas y los contadores
function pintar() {
  if (!el.nudo) return;
  const n = aPantalla(nudo.x, nudo.y);
  el.nudo.setAttribute('transform', `translate(${n.x} ${n.y})`);
  for (const equipo of equipos) {
    const extremo = equipo.finCuerda;
    for (const linea of el.cuerdas[equipo.id]) {
      linea.setAttribute('x1', n.x);
      linea.setAttribute('y1', n.y);
      linea.setAttribute('x2', extremo.x);
      linea.setAttribute('y2', extremo.y);
    }
    el.marcadores[equipo.id].textContent = `💪 ${equipo.tirones}`;
  }
}

// El avatar del que tira da un tirón hacia atrás un momento
function animarTiron(id, equipo) {
  const grupo = avatares[id];
  if (!grupo) return;
  grupo.style.transform = `translate(${equipo.dir.x * 14}px, ${equipo.dir.y * 14}px)`;
  setTimeout(() => { grupo.style.transform = ''; }, 90);
}
