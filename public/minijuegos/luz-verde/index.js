// =============================================================
//  LUZ VERDE, LUZ ROJA  (individual, agitando el móvil)
//
//  CÓMO SE JUEGA:
//    - Luz verde: el semáforo tiene los ojos cerrados. Agita el móvil y tu
//      muñeco corre hacia la meta. Cuanto más fuerte, más corre.
//    - Luz roja: abre los ojos. ¡Quieto! Si te mueves, estás eliminado.
//    - A veces hace un amago: abre un poco los ojos, pero sigue en verde.
//    - Son 2 carreras. En la segunda vuelven a correr todos.
//
//  PUNTOS (por carrera): de 50 a 20 según el puesto. Quien no llega gana unos
//  pocos por lo que ha avanzado.
//
//  El mando del móvil es "agitar" (public/movil/mandos/agitar.js). Si el móvil no
//  tiene sensor (sin HTTPS o sin permiso), se corre tocando la pantalla muy rápido.
// =============================================================

import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const CARRERAS = 2;
const SEGUNDOS_PREPARAR = 20;   // para que todos toquen «¡Listo!» (si no, se empieza igual)
const MS_SALIDA = 3000;         // «¡Preparados!»
const SEGUNDOS_CARRERA = 50;
const MS_RESULTADO = 6000;
const VELOCIDAD = 0.11;         // a tope, trozo de pista por segundo (1 = toda)
const VERDE_MS = [1600, 4300];  // lo que dura cada luz: entre… y…
const ROJA_MS = [1900, 3000];
const MS_PERDON = 800;          // al ponerse en rojo, el tiempo que hay para frenar
const FUERZA_PILLADO = 0.1;     // en rojo, moverse más que esto es que te pillen
const MS_SIN_NOTICIAS = 350;    // si un móvil no dice nada en este rato, está quieto
const PROBABILIDAD_AMAGO = 0.35;
const PUNTOS_PUESTO = [50, 42, 36, 30, 26, 23, 21, 20];
const PUNTOS_AVANCE = 15;       // no llegar: esto por el trozo de pista que has hecho

const archivo = (nombre) => new URL(nombre, import.meta.url).href;
const SONIDO = {
  verde: archivo('./verde.wav'), paso: archivo('./paso.wav'), roja: archivo('./roja.wav'),
  pillado: archivo('./pillado.wav'), llegada: archivo('./llegada.wav'),
};

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let corredores = [];     // [{ id, jugador, conectado, listo, estado, avance, fuerza, visto, puesto, el }]
                         // estado: 'corre' | 'llega' | 'pillado'
let carrera = 0;
let fase = 'preparar';   // 'preparar' → 'esperando' → 'salida' → 'carrera' → 'resultado' → 'salida' → …
let luz = 'rojo';
let cambio = 0;          // cuándo cambió la luz (en milisegundos)
let duracion = 0;        // cuánto durará
let proximoPaso = 0;     // cuándo suena el siguiente «toc» de la luz verde
let llegados = 0;
let puntos = {};
let ultimo = 0;          // para saber cuánto ha pasado entre dos actualizar()
let terminado = false;
let cuenta = null;
let el = {};


export default {
  nombre: 'Luz verde, luz roja',
  autor: 'Aaron',
  instrucciones: 'Luz verde: agita el móvil para correr a la meta. Luz roja: ¡ni te muevas o estás eliminado!',
  beber: 'Si te pillan o no llegas a la meta, bebes 🍺', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(jugadores, herramientas) {
    ctx = herramientas;
    corredores = jugadores.map((j) => ({
      id: j.id, jugador: j, conectado: true, listo: false, estado: 'corre', avance: 0, fuerza: 0, visto: 0, puesto: 0, el: null,
    }));
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    carrera = 0;
    llegados = 0;
    terminado = false;
    ultimo = performance.now();
    dibujarEscena();
    preparar();
  },

  alRecibirInput(id, datos) {
    const c = corredores.find((otro) => otro.id === id);
    if (!c || !datos) return;
    if (datos.accion === 'listo' && fase === 'preparar' && !c.listo) {
      c.listo = true;
      c.el.calle.classList.add('lv-listo');
      ctx.sonido('tic');
      mirarSiEstanListos();
    }
    if (datos.accion === 'agitar' && fase === 'carrera' && c.estado === 'corre') {
      const fuerza = Number(datos.fuerza);
      if (!(fuerza >= 0)) return; // no es un número
      const ahora = performance.now();
      c.fuerza = Math.min(1, fuerza);
      c.visto = ahora;
      if (luz === 'rojo' && ahora - cambio > MS_PERDON && c.fuerza > FUERZA_PILLADO) pillar(c);
    }
  },

  actualizar() {
    const ahora = performance.now();
    const dt = Math.min(0.25, (ahora - ultimo) / 1000);
    ultimo = ahora;
    if (fase !== 'carrera') return;

    for (const c of corredores) {
      const corre = luz === 'verde' && c.estado === 'corre' && c.conectado && ahora - c.visto < MS_SIN_NOTICIAS && c.fuerza > 0.03;
      c.el.muneco.classList.toggle('lv-corre', corre);
      if (!corre) continue;
      c.avance = Math.min(1, c.avance + VELOCIDAD * Math.pow(c.fuerza, 0.7) * dt);
      colocar(c);
      if (c.avance >= 1) llegar(c);
    }
    // El «toc, toc» de la luz verde, cada vez más deprisa
    if (fase === 'carrera' && luz === 'verde' && ahora > proximoPaso) {
      const parte = Math.min(1, (ahora - cambio) / duracion);
      ctx.sonido(SONIDO.paso, { volumen: 0.6, velocidad: 1 + parte * 0.5 });
      proximoPaso = ahora + 420 - parte * 270;
    }
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    return Object.fromEntries(Object.entries(puntos).map(([id, p]) => [id, Math.round(p)]));
  },

  limpiar() {
    ctx = null;
    cuenta = null;
    corredores = [];
    el = {};
  },

  alDesconectarseJugador(id) {
    const c = corredores.find((otro) => otro.id === id);
    if (!c) return;
    c.conectado = false;
    c.el.calle.classList.add('lv-fuera');
    if (fase === 'preparar') mirarSiEstanListos();
    if (fase === 'carrera') mirarSiAcaba();
  },
  alVolverJugador(id) {
    const c = corredores.find((otro) => otro.id === id);
    if (!c) return;
    c.conectado = true;
    c.el.calle.classList.remove('lv-fuera');
    ctx.mandarPantalla(id, pantallaDe(c));
  },
};


// =============================================================
//  LOS MÓVILES
// =============================================================

function pantallaDe(c) {
  const espera = (emoji, texto) => ({ tipo: 'espera', emoji, texto });
  if (fase === 'preparar' || fase === 'esperando') return { tipo: 'agitar', estado: 'preparar', titulo: '🚦 Luz verde, luz roja' };
  if (fase === 'salida') return { tipo: 'agitar', estado: 'rojo', titulo: '¡Preparados!' };
  if (c.estado === 'llega') return espera(c.puesto === 1 ? '🏆' : '🏁', `¡Has llegado!\nPuesto ${c.puesto}`);
  if (c.estado === 'pillado') return espera(ctx.beber ? '🍺' : '😵', `¡Te has movido!\n${ctx.beber ? '¡Bebes!' : 'Eliminado'}`);
  if (fase === 'carrera') return { tipo: 'agitar', estado: luz, titulo: 'Mira la tele' };
  return espera(ctx.beber ? '🍺' : '⏱️', `No has llegado${ctx.beber ? '\n¡Bebes!' : ''}`);
}

function mandarPantallas(lista = corredores) {
  for (const c of lista) if (c.conectado) ctx.mandarPantalla(c.id, pantallaDe(c));
}


// =============================================================
//  UNA CARRERA
// =============================================================

function preparar() {
  fase = 'preparar';
  ponerLuz('verde');
  el.numero.textContent = `${CARRERAS} carreras`;
  el.titulo.textContent = '📱 Tocad «¡Listo!» en el móvil';
  ctx.mensaje('📱 Mirad el móvil');
  mandarPantallas();
  cuenta = ctx.cuentaAtras(SEGUNDOS_PREPARAR, salida);
}

function mirarSiEstanListos() {
  const dentro = corredores.filter((c) => c.conectado);
  if (!dentro.length || !dentro.every((c) => c.listo)) return;
  cuenta?.parar();
  cuenta = null;
  fase = 'esperando'; // para no entrar aquí dos veces
  ctx.esperar(700, salida);
}

function salida() {
  fase = 'salida';
  carrera++;
  llegados = 0;
  for (const c of corredores) {
    Object.assign(c, { estado: 'corre', avance: 0, fuerza: 0, visto: 0, puesto: 0 });
    c.el.calle.className = `lv-calle${c.conectado ? '' : ' lv-fuera'}`;
    c.el.sello.textContent = '';
    colocar(c);
  }
  ponerLuz('rojo');
  el.pie.textContent = '';
  el.numero.textContent = `Carrera ${carrera} de ${CARRERAS}`;
  el.titulo.textContent = '¡Preparados!';
  aparecer(el.titulo);
  ctx.mensaje('🚦 Con luz roja, ¡quietos!');
  mandarPantallas();
  ctx.esperar(MS_SALIDA, () => {
    fase = 'carrera';
    ultimo = performance.now();
    cuenta = ctx.cuentaAtras(SEGUNDOS_CARRERA, acabarCarrera);
    cambiarLuz('verde');
  });
}

// Cambia la luz y deja preparado el siguiente cambio
function cambiarLuz(nueva) {
  luz = nueva;
  cambio = performance.now();
  const [min, max] = luz === 'verde' ? VERDE_MS : ROJA_MS;
  duracion = min + Math.random() * (max - min);
  proximoPaso = cambio + 350;
  ponerLuz(luz);
  el.titulo.textContent = luz === 'verde' ? '¡LUZ VERDE!' : '¡LUZ ROJA!';
  aparecer(el.titulo);
  ctx.sonido(luz === 'verde' ? SONIDO.verde : SONIDO.roja);
  mandarPantallas(corredores.filter((c) => c.estado === 'corre'));

  const esta = carrera;
  const siCorre = (fn) => () => { if (fase === 'carrera' && carrera === esta) fn(); };
  if (luz === 'verde' && duracion > 2300 && Math.random() < PROBABILIDAD_AMAGO) {
    ctx.esperar(duracion * 0.5, siCorre(amago));
  }
  ctx.esperar(duracion, siCorre(() => cambiarLuz(luz === 'verde' ? 'rojo' : 'verde')));
}

// Abre un poco los ojos… y los vuelve a cerrar
function amago() {
  el.semaforo.classList.add('lv-amago');
  ctx.esperar(500, () => el.semaforo?.classList.remove('lv-amago'));
}

function pillar(c) {
  c.estado = 'pillado';
  c.el.calle.classList.add('lv-pillado');
  c.el.sello.textContent = '❌';
  ctx.sonido(SONIDO.pillado);
  ctx.mensaje(`😵 ¡${c.jugador.nombre} se ha movido!`);
  mandarPantallas([c]);
  mirarSiAcaba();
}

function llegar(c) {
  c.estado = 'llega';
  c.puesto = ++llegados;
  puntos[c.id] += PUNTOS_PUESTO[Math.min(c.puesto, PUNTOS_PUESTO.length) - 1];
  c.el.muneco.classList.remove('lv-corre');
  c.el.calle.classList.add('lv-llega');
  c.el.sello.textContent = ['🥇', '🥈', '🥉'][c.puesto - 1] || '🏁';
  ctx.sonido(SONIDO.llegada);
  ctx.confeti({ colores: [c.jugador.color, '#ffffff', '#ffda38'], cantidad: 50, x: 0.72, y: 0.5 });
  ctx.mensaje(`🏁 ¡Llega ${c.jugador.nombre}!`);
  mandarPantallas([c]);
  mirarSiAcaba();
}

// Se acaba cuando ya no queda nadie corriendo
function mirarSiAcaba() {
  if (fase === 'carrera' && !corredores.some((c) => c.estado === 'corre' && c.conectado)) acabarCarrera();
}

function acabarCarrera() {
  if (fase !== 'carrera') return;
  fase = 'resultado';
  cuenta?.parar();
  for (const c of corredores) {
    c.el.muneco.classList.remove('lv-corre');
    if (c.estado !== 'llega') puntos[c.id] += PUNTOS_AVANCE * c.avance;
  }
  ponerLuz('verde');
  const primero = corredores.find((c) => c.puesto === 1);
  el.titulo.textContent = primero ? `🏆 ¡Gana ${primero.jugador.nombre}!` : '😮 ¡No ha llegado nadie!';
  aparecer(el.titulo);
  ctx.mensaje('🏁 ¡Fin de la carrera!');
  if (primero) ctx.sonido('fanfarria');

  const pierden = corredores.filter((c) => c.conectado && c.estado !== 'llega').map((c) => c.jugador.nombre);
  if (ctx.beber) {
    el.pie.textContent = pierden.length ? `🍺 ${pierden.length === 1 ? 'Bebe' : 'Beben'} ${unirNombres(pierden)}` : '😇 ¡Esta vez no bebe nadie!';
    aparecer(el.pie);
  }
  mandarPantallas(corredores.filter((c) => c.estado === 'corre'));
  ctx.esperar(MS_RESULTADO, () => {
    if (carrera < CARRERAS) salida();
    else terminado = true;
  });
}


// =============================================================
//  AYUDAS Y DIBUJO (HTML)
// =============================================================

// "Ana, Luis y Eva" (y "Jan e Ian")
function unirNombres(nombres) {
  if (nombres.length < 2) return nombres.join('');
  const y = /^h?i(?!e)/i.test(nombres.at(-1)) ? 'e' : 'y';
  return `${nombres.slice(0, -1).join(', ')} ${y} ${nombres.at(-1)}`;
}

const colocar = (c) => c.el.muneco.style.setProperty('--avance', c.avance);

function ponerLuz(color) {
  luz = color;
  el.caja.dataset.luz = color;
  el.semaforo.classList.remove('lv-amago');
}

// El semáforo: con luz verde duerme y con la roja abre los ojos
const SEMAFORO = `
  <svg class="lv-semaforo" viewBox="0 0 200 300" stroke="#152f59" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M100 235v55M62 290h76" stroke-width="16"/>
    <rect x="35" y="12" width="130" height="226" rx="46" fill="#3f5688"/>
    <circle class="lv-roja" cx="100" cy="82" r="50"/>
    <circle class="lv-verde" cx="100" cy="184" r="38"/>
    <g class="lv-ojos">
      <circle cx="80" cy="80" r="15" fill="#fff" stroke-width="7"/><circle cx="120" cy="80" r="15" fill="#fff" stroke-width="7"/>
      <g class="lv-pupilas" fill="#152f59" stroke="none"><circle cx="77" cy="82" r="6.5"/><circle cx="117" cy="82" r="6.5"/></g>
      <path d="M62 54l26 9M138 54l-26 9"/>
    </g>
    <path class="lv-parpados" d="M66 80q14 13 28 0M106 80q14 13 28 0"/>
    <path class="lv-boca-seria" d="M86 110h28" stroke-width="7"/>
    <path class="lv-boca-feliz" d="M88 105q12 10 24 0" stroke-width="7"/>
  </svg>`;

function dibujarEscena() {
  // Solo estructura fija; los nombres se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      /* --u: como vh, pero en una tele vertical es más pequeña */
      .lv { --u: min(1vh, 1.15vw); position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 3vw 3vh; display: flex; flex-direction: column; align-items: center; gap: 1.8vh; color: var(--tinta); text-align: center; overflow: hidden; }
      .lv::before { content: ""; position: absolute; inset: 0; background: radial-gradient(#ff4d5e55, #ff2540cc); opacity: 0; transition: opacity .25s; }
      .lv[data-luz="rojo"]::before { opacity: 1; }
      .lv > * { position: relative; }
      .lv-numero, .lv-titulo, .lv-pie { flex: none; }
      .lv-titulo { max-width: 92vw; font: 400 calc(9 * var(--u))/1.08 var(--titulo); color: #7dffb5; -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; text-wrap: balance; }
      .lv[data-luz="rojo"] .lv-titulo { color: #ff8c96; }
      .lv-pie { max-width: 92vw; padding: .5vh 2.6vh .8vh; font: 400 min(3.8vh, 5vw)/1.15 var(--titulo); background: #fff; border: .5vh solid var(--tinta); border-radius: 3vh; box-shadow: 0 .6vh 0 var(--tinta); }
      .lv-pie:empty { display: none; }

      .lv-campo { flex: 1; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; gap: calc(3 * var(--u)); }
      .lv-pista { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: center; gap: calc(1.1 * var(--u)); }

      /* Una calle por jugador. El muñeco mide lo que la calle (cqh = su altura) */
      .lv-calle { flex: 1; min-height: 0; max-height: 15vh; container-type: size; position: relative; box-sizing: border-box; background: #ffe9b8; border: calc(.55 * var(--u)) solid var(--tinta); border-radius: calc(2.4 * var(--u)); box-shadow: 0 calc(.7 * var(--u)) 0 var(--tinta); }
      .lv-calle::before { content: ""; position: absolute; inset: 0 0 0 auto; width: 100cqh; border-radius: 0 calc(1.8 * var(--u)) calc(1.8 * var(--u)) 0; background: repeating-conic-gradient(#fff 0 25%, #152f59 0 50%) 0 0 / 34cqh 34cqh; opacity: .55; }
      .lv-nombre { position: absolute; inset: 0 auto 0 4cqh; display: flex; align-items: center; padding-left: 100cqh; font: 400 min(44cqh, calc(3.6 * var(--u)))/1 var(--titulo); opacity: .55; white-space: nowrap; }
      .lv-muneco { position: absolute; top: 4cqh; left: calc(var(--avance, 0) * (100% - 96cqh) + 2cqh); height: 92cqh; aspect-ratio: 1; }
      .lv-muneco img { width: 100%; height: 100%; box-sizing: border-box; border-radius: 50%; background: #fff; border: calc(.55 * var(--u)) solid var(--suyo); outline: calc(.4 * var(--u)) solid var(--tinta); }
      .lv-corre img { animation: lv-trota .22s ease-in-out infinite alternate; }
      @keyframes lv-trota { from { transform: rotate(-9deg); } to { transform: translateY(-9%) rotate(9deg); } }
      .lv-sello { position: absolute; right: -16%; bottom: -6%; font-size: 48cqh; line-height: 1; }
      .lv-listo .lv-sello::before { content: "✓"; display: grid; place-items: center; width: 1em; height: 1em; font: 400 .8em/1 var(--titulo); color: #fff; background: #2fc46b; border: calc(.45 * var(--u)) solid var(--tinta); border-radius: 50%; }
      .lv-llega { background: #b8f5cf; }
      .lv-pillado { background: #ffb3ba; animation: lv-tiembla .4s linear; }
      .lv-pillado .lv-muneco img { filter: grayscale(1); transform: rotate(80deg); transition: transform .4s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes lv-tiembla { 20%, 60% { transform: translateX(-1%); } 40%, 80% { transform: translateX(1%); } }
      .lv-fuera { opacity: .4; }

      /* El semáforo */
      .lv-semaforo { flex: none; height: min(62vh, 100%); max-width: 24vw; overflow: visible; }
      .lv-roja { fill: #7c3850; transition: fill .15s; } .lv-verde { fill: #235e55; transition: fill .15s; }
      [data-luz="rojo"] .lv-roja { fill: #ff4d5e; } [data-luz="verde"] .lv-verde { fill: #3df08f; }
      .lv-ojos, .lv-boca-seria { opacity: 0; }
      [data-luz="rojo"] :is(.lv-ojos, .lv-boca-seria) { opacity: 1; }
      [data-luz="rojo"] :is(.lv-parpados, .lv-boca-feliz) { opacity: 0; }
      [data-luz="rojo"] .lv-ojos { animation: lv-abre .3s cubic-bezier(.3, 1.7, .5, 1); transform-origin: 100px 80px; }
      @keyframes lv-abre { from { transform: scaleY(.1); } }
      [data-luz="rojo"] .lv-pupilas { animation: lv-vigila 1.1s .5s ease-in-out infinite alternate; }
      @keyframes lv-vigila { from { transform: translateY(-7px); } to { transform: translateY(7px); } }
      [data-luz="verde"] .lv-semaforo { animation: lv-duerme 1s ease-in-out infinite alternate; transform-origin: 50% 97%; }
      @keyframes lv-duerme { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
      .lv-amago .lv-ojos { opacity: 1; transform: scaleY(.45); transform-origin: 100px 80px; }
      .lv-amago .lv-parpados { opacity: 0; }

      /* Tele en vertical: el semáforo, arriba */
      @media (max-aspect-ratio: 1/1) {
        .lv-campo { flex-direction: column-reverse; }
        .lv-pista { width: 100%; }
        .lv-calle { max-height: 8vh; }
        .lv-semaforo { height: 24vh; max-width: none; }
      }
    </style>
    <div class="lv">
      <div class="lv-numero fj-pastilla"></div>
      <div class="lv-titulo"></div>
      <div class="lv-campo"><div class="lv-pista"></div>${SEMAFORO}</div>
      <div class="lv-pie"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#8fdcff', '#2f7fd0'], dibujos: ['bandera', 'reloj'] });
  const buscar = (clase) => ctx.contenedor.querySelector(clase);
  el = { caja: buscar('.lv'), numero: buscar('.lv-numero'), titulo: buscar('.lv-titulo'), pie: buscar('.lv-pie'), semaforo: buscar('.lv-semaforo') };

  buscar('.lv-pista').replaceChildren(...corredores.map((c) => {
    const calle = crear('div', 'lv-calle');
    calle.style.setProperty('--suyo', c.jugador.color);
    const muneco = crear('div', 'lv-muneco');
    const cara = crear('img', '');
    cara.src = c.jugador.avatar;
    cara.alt = '';
    const sello = crear('div', 'lv-sello');
    muneco.append(cara, sello);
    calle.append(crear('div', 'lv-nombre', c.jugador.nombre), muneco);
    c.el = { calle, muneco, sello };
    return calle;
  }));
}

function crear(etiqueta, clase, texto = '') {
  const e = document.createElement(etiqueta);
  e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}
