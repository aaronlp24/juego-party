// =============================================================
//  NO LO SUELTES  (individual)  ·  Idea y juego: Ian
//
//  CÓMO SE JUEGA:
//    - Cada jugador lleva un plato encima de un palo, como en el circo,
//      con su personaje rodando por arriba.
//    - Inclinando el móvil se inclina el plato. ¡Que no se caiga!
//    - Hay unos segundos para prepararse. Luego empieza a soplar viento,
//      cada vez más fuerte y cambiando de lado: no vale quedarse quieto.
//    - Si el móvil no tiene sensor (o se juega sin HTTPS), el mando
//      enseña un joystick y se inclina con el dedo.
//
//  PUNTOS: 2 por cada segundo que aguantas (como mucho, 90).
//
//  La tele calcula el movimiento. El móvil solo manda la inclinación.
// =============================================================

import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const DURACION = 45;            // segundos de juego
const PREPARARSE = 5;           // segundos antes de que se mueva nada
const MS_FINAL = 3500;          // cuánto se ve quién ha ganado

// La física. El plato es un círculo de radio 1: fuera de ahí, se cae.
const FUERZA_PLATO = 2.8;       // cuánto empuja inclinar a tope
const RESBALA = 0.7;            // cuanto más cerca del borde, más tira hacia fuera
const VIENTO = 0.06;            // viento al empezar…
const VIENTO_MAS = 0.035;       // …y lo que sube cada segundo
const ROCE = 0.985;             // cuánto se frena sola

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let bolas = {};            // id → dónde está cada personaje en su plato
let jugando = false;       // false mientras se preparan
let acabado = false;       // ya se han caído todos (se ve el final)
let terminado = false;     // ya se puede pasar a los resultados
let tiempo = 0;
let viento = { angulo: 0, giro: 0 }; // el mismo para todos
let cuenta = null;
let el = {};


export default {
  nombre: 'No lo sueltes',
  autor: 'Ian',
  instrucciones: 'Inclina el móvil para que tu personaje no se caiga del plato. ¡Cuidado con el viento! 💨',
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    jugando = false;
    acabado = false;
    terminado = false;
    tiempo = 0;
    viento = { angulo: Math.random() * Math.PI * 2, giro: 0 };
    bolas = {};
    for (const j of jugadores) bolas[j.id] = { x: 0, y: 0, vx: 0, vy: 0, inclinaX: 0, inclinaY: 0, vivo: true, tiempo: 0 };

    dibujarEscena();
    ctx.mandarPantalla('todos', { tipo: 'equilibrio', titulo: '¡Que no se caiga!' });
    ctx.mensaje('📱 Preparad el móvil…');
    cuenta = ctx.cuentaAtras(PREPARARSE, arrancar);
  },

  alRecibirInput(id, datos) {
    const bola = bolas[id];
    if (!bola || !bola.vivo || datos.accion !== 'inclinacion') return;
    bola.inclinaX = limitar(datos.x);
    bola.inclinaY = limitar(datos.y);
  },

  actualizar(dt) {
    const paso = Math.min(dt, 0.05);
    if (jugando && !acabado) mover(paso);
    for (const j of jugadores) pintarPlato(bolas[j.id], el.platos[j.id]);
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    return Object.fromEntries(jugadores.map((j) => [j.id, Math.round(bolas[j.id].tiempo * 2)]));
  },

  limpiar() {
    if (cuenta) cuenta.parar();
    cuenta = null;
    window.removeEventListener('resize', colocarPlatos);
    el = {};
  },

  alDesconectarseJugador(id) {
    // Sin móvil no se puede inclinar: el viento lo tira solo
    if (bolas[id]) Object.assign(bolas[id], { inclinaX: 0, inclinaY: 0 });
  },
};


// =============================================================
//  EL JUEGO
// =============================================================

function arrancar() {
  jugando = true;
  ctx.mensaje('💨 ¡Aguantad!');
  ctx.sonido('go');
  el.viento.classList.add('nls-sopla');
  cuenta = ctx.cuentaAtras(DURACION, acabar);
}

function mover(paso) {
  tiempo += paso;

  // El viento va cambiando de lado poco a poco, y cada vez sopla más
  viento.giro = (viento.giro + (Math.random() - 0.5) * 18 * paso) * 0.98;
  viento.angulo += viento.giro * paso;
  const soplo = VIENTO + VIENTO_MAS * tiempo;
  const vientoX = Math.cos(viento.angulo) * soplo;
  const vientoY = Math.sin(viento.angulo) * soplo;
  el.flecha.style.transform = `rotate(${viento.angulo}rad) scale(${0.8 + soplo * 0.35})`;

  for (const j of jugadores) {
    const b = bolas[j.id];
    if (!b.vivo) continue;
    b.tiempo = Math.min(DURACION, tiempo);
    const freno = Math.pow(ROCE, paso * 60);
    b.vx = (b.vx + (b.inclinaX * FUERZA_PLATO + b.x * RESBALA + vientoX) * paso) * freno;
    b.vy = (b.vy + (b.inclinaY * FUERZA_PLATO + b.y * RESBALA + vientoY) * paso) * freno;
    b.x += b.vx * paso;
    b.y += b.vy * paso;
    if (Math.hypot(b.x, b.y) > 1) caer(j, b);
  }
  if (jugadores.every((j) => !bolas[j.id].vivo)) acabar();
}

function caer(jugador, b) {
  b.vivo = false;
  const plato = el.platos[jugador.id];
  plato.tarjeta.classList.add('nls-caido');
  plato.tarjeta.style.setProperty('--hacia', b.x < 0 ? -1 : 1);
  plato.tiempo.textContent = `💥 ${b.tiempo.toFixed(1)} s`;
  ctx.sonido('tic', { velocidad: 0.5 });
  ctx.mandarPantalla(jugador.id, { tipo: 'espera', emoji: '💥', texto: `¡Se ha caído!\nHas aguantado ${b.tiempo.toFixed(1)} s` });
}

function acabar() {
  if (acabado) return;
  acabado = true;
  if (cuenta) cuenta.parar();
  el.viento.classList.remove('nls-sopla');

  // Gana quien más ha aguantado (si llegan varios al final, ganan todos)
  const mejor = Math.max(...jugadores.map((j) => bolas[j.id].tiempo));
  const ganadores = jugadores.filter((j) => bolas[j.id].tiempo === mejor);
  for (const j of ganadores) {
    const plato = el.platos[j.id];
    plato.tarjeta.classList.add('nls-gana');
    plato.tiempo.textContent = `🏆 ${mejor.toFixed(1)} s`;
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: '🏆', texto: `¡Quien más ha aguantado!\n${mejor.toFixed(1)} s` });
  }
  ctx.mensaje(ganadores.length === 1 ? `🏆 ¡${ganadores[0].nombre} es quien más aguanta!` : '🏆 ¡Empate en lo más alto!');
  ctx.confeti({ colores: [...ganadores.map((j) => j.color), '#ffda38'] });
  ctx.esperar(MS_FINAL, () => { terminado = true; });
}

const limitar = (valor) => Math.max(-1, Math.min(1, Number(valor) || 0));


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  // Solo estructura fija; los nombres se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      .nls { position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 2vw 3vh; display: flex; flex-direction: column; align-items: center;
             gap: 1.5vh; color: var(--tinta); overflow: hidden; }

      /* El viento: una flecha que gira hacia donde empuja */
      .nls-viento { flex: none; display: flex; align-items: center; gap: 1.4vh; opacity: .55; }
      .nls-viento.nls-sopla { opacity: 1; }
      .nls-viento svg { width: 6.5vh; height: 6.5vh; overflow: visible; }

      .nls-platos { flex: 1; min-height: 0; width: 100%; display: grid; gap: 1vh 1vw;
                    grid-template-columns: repeat(var(--columnas), minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); }
      .nls-tarjeta { container-type: size; position: relative; display: grid; place-items: center; }
      .nls-escena { --lado: min(94cqw, 100cqh, 62vh); position: relative; width: var(--lado); height: var(--lado); }

      /* El palo y el plato. El plato gira sobre la punta del palo */
      .nls-palo { position: absolute; left: 50%; top: 42%; width: 4.5%; height: 40%; translate: -50% 0; box-sizing: border-box; background: #e9a45c;
                  border: .45vh solid var(--tinta); border-radius: 99vh; }
      .nls-plato { position: absolute; left: 3%; top: 15%; width: 94%; height: 50%; will-change: transform; }
      .nls-plato > div { position: absolute; inset: 0; box-sizing: border-box; border-radius: 50%; border: .5vh solid var(--tinta); }
      .nls-canto { translate: 0 6%; background: var(--suyo); }
      .nls-arriba { background: radial-gradient(closest-side, #fff 0 44%, #e4ecfb 45% 47%, #fff 48% 76%, #ffc7cf 77%); }
      .nls-peligro .nls-arriba { animation: nls-peligro .3s linear infinite alternate; }
      @keyframes nls-peligro { to { background-color: #ff5d73; box-shadow: inset 0 0 0 1.4vh #ff5d73; } }

      .nls-bola { position: absolute; left: 50%; top: 50%; width: 0; height: 0; will-change: transform; }
      .nls-bola::before { content: ''; position: absolute; width: calc(var(--lado) * .2); height: calc(var(--lado) * .07); translate: -50% -50%;
                          border-radius: 50%; background: #152f5944; }
      .nls-bola img { position: absolute; width: calc(var(--lado) * .25); height: calc(var(--lado) * .25); left: calc(var(--lado) * -.125);
                      top: calc(var(--lado) * -.235); box-sizing: border-box; border-radius: 50%; background: #fff; border: .6vh solid var(--suyo); outline: .45vh solid var(--tinta); }

      /* Al caerse, sale rodando por un lado del plato */
      .nls-caido .nls-bola { animation: nls-caer .9s ease-in forwards; }
      .nls-caido .nls-bola::before { opacity: 0; }
      @keyframes nls-caer { 25% { translate: calc(var(--hacia) * var(--lado) * .1) calc(var(--lado) * -.08); }
                            to { translate: calc(var(--hacia) * var(--lado) * .2) calc(var(--lado) * .7); rotate: calc(var(--hacia) * 320deg); opacity: 0; } }
      .nls-caido .nls-plato, .nls-caido .nls-palo { filter: grayscale(.85) brightness(.82); }
      .nls-gana .nls-escena { animation: nls-bote .5s ease-in-out infinite alternate; }
      @keyframes nls-bote { to { transform: translateY(-3%); } }

      /* El nombre y el tiempo, en una etiqueta delante del palo */
      .nls-etiqueta { position: absolute; left: 50%; bottom: 2%; translate: -50% 0; max-width: 100%; box-sizing: border-box; padding: .5vh 2vh .7vh; text-align: center;
                      background: #fff; border: .45vh solid var(--tinta); border-radius: 2vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .nls-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 calc(var(--lado) * .085)/1.2 var(--titulo); }
      .nls-tiempo { white-space: nowrap; font: 900 calc(var(--lado) * .075)/1.2 Nunito, sans-serif; font-variant-numeric: tabular-nums; }
      .nls-caido .nls-etiqueta { background: #ffd9dd; }
      .nls-gana .nls-etiqueta { background: var(--sol); }
    </style>
    <div class="nls">
      <div class="nls-viento fj-pastilla"><span>Viento</span>
        <svg viewBox="0 0 64 64" stroke="#152f59" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="32" cy="32" r="29" fill="#fff" stroke-width="5"/>
          <path class="nls-flecha" d="M14 26h18V15l20 17-20 17V38H14z" fill="#3b82f6" stroke-width="5"/>
        </svg>
      </div>
      <div class="nls-platos"></div>
    </div>
  `;
  const buscar = (selector) => ctx.contenedor.querySelector(selector);
  ponerFondo(ctx.contenedor, { colores: ['#d98bff', '#8a35d6'], dibujos: ['estrella', 'rombo'] });
  el = { viento: buscar('.nls-viento'), flecha: buscar('.nls-flecha'), caja: buscar('.nls-platos'), platos: {} };
  el.flecha.style.transformOrigin = '32px 32px';

  jugadores.forEach((j, i) => {
    const tarjeta = crear('nls-tarjeta');
    tarjeta.style.setProperty('--suyo', j.color);
    const escena = crear('nls-escena');
    const plato = crear('nls-plato');
    const bola = document.createElement('span');
    bola.className = 'nls-bola';
    const cara = document.createElement('img');
    cara.src = j.avatar;
    cara.alt = '';
    bola.append(cara);
    plato.append(crear('nls-canto'), crear('nls-arriba'), bola);

    const etiqueta = crear('nls-etiqueta');
    const tiempoEl = crear('nls-tiempo', '0.0 s');
    etiqueta.append(crear('nls-nombre', j.nombre), tiempoEl);
    escena.append(crear('nls-palo'), plato, etiqueta);
    tarjeta.append(escena);
    el.caja.append(tarjeta);
    el.platos[j.id] = { tarjeta, plato, bola, tiempo: tiempoEl };
    aparecer(escena, { retraso: i * 80 });
  });

  colocarPlatos();
  window.addEventListener('resize', colocarPlatos);
}

function crear(clase, texto) {
  const caja = document.createElement('div');
  caja.className = clase;
  if (texto) caja.textContent = texto; // textContent: ¡nunca innerHTML con nombres!
  return caja;
}

// Cuántos platos por fila: los que salgan más grandes
function colocarPlatos() {
  const n = jugadores.length;
  let mejor = 1;
  let lado = 0;
  for (let columnas = 1; columnas <= n; columnas++) {
    const cabe = Math.min(innerWidth / columnas, (innerHeight * 0.78) / Math.ceil(n / columnas));
    if (cabe > lado) { lado = cabe; mejor = columnas; }
  }
  el.caja.style.setProperty('--columnas', mejor);
}

function pintarPlato(b, plato) {
  if (!b.vivo || acabado) return; // caído: ya lo mueve la animación del CSS
  // Inclinar a los lados gira el plato; hacia delante o atrás lo aplasta o lo abre
  plato.plato.style.transform = `rotate(${b.inclinaX * 13}deg) scaleY(${1 + b.inclinaY * 0.14})`;
  plato.bola.style.transform = `translate(calc(var(--lado) * ${b.x * 0.45}), calc(var(--lado) * ${b.y * 0.23}))`;
  plato.tarjeta.classList.toggle('nls-peligro', Math.hypot(b.x, b.y) > 0.7);
  if (jugando) plato.tiempo.textContent = `${b.tiempo.toFixed(1)} s`;
}
