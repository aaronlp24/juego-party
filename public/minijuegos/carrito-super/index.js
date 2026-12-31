// =============================================================
//  CARRITO DE SUPERMERCADO  (individual)  ·  Idea y juego: Ian
//
//  CÓMO SE JUEGA:
//    - Una carrera de carritos. Cada jugador tiene su pasillo del súper.
//    - Joystick: ARRIBA para correr y a los lados para moverse.
//      Sin tocar nada, el carrito avanza despacio.
//    - Hay que recoger comida y esquivar las cajas (si chocas, frenas).
//    - Todos los pasillos tienen las mismas cosas en el mismo sitio,
//      pero cambian en cada partida.
//
//  PUNTOS: 5 por producto, hasta 25 por lo lejos que llegues,
//          25 más si cruzas la meta y -2 por cada caja.
//
//  La tele lo calcula todo. Los móviles solo mandan el joystick.
// =============================================================

const DURACION = 55;            // segundos de carrera
const META = 1800;              // distancia hasta la meta
const DESPACIO = 18;            // velocidad sin tocar el joystick
const CORRIENDO = 58;           // velocidad a tope
const MS_FINAL = 3000;          // cuánto se ve la meta antes de los resultados

const CADA_CUANTO = 68;         // distancia entre una cosa y la siguiente
const SE_VE = 330;              // cuánta distancia de pasillo cabe por delante
const CERCA_LARGO = 14;         // para chocar: distancia a lo largo…
const CERCA_ANCHO = 0.42;       // …y a lo ancho (el pasillo va de -1 a 1)
const BORDE = 0.64;             // hasta dónde puede ir el carrito

const COMIDAS = ['🍎', '🥛', '🍞', '🧀', '🍓', '🥕', '🍪'];

// En la pantalla: el carrito está al 78 % de alto y lo de delante sube desde ahí
const Y_CARRITO = 78;                     // % del alto del pasillo
const PASO = Y_CARRITO / SE_VE;           // cuánto ocupa una unidad de distancia (%)
const LOSETA = 24;                        // cada cuánto se repite el dibujo del suelo (%)

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let cosas = [];            // [{ distancia, x, tipo }] lo que hay por el pasillo
let carros = {};           // id → cómo va cada carrito
let llegados = 0;          // cuántos han cruzado la meta
let acabado = false;       // la carrera ha terminado (se ve el final)
let terminado = false;     // ya se puede pasar a los resultados
let cuenta = null;
let el = {};


export default {
  nombre: 'Carrito de supermercado',
  autor: 'Ian',
  instrucciones: '¡Carrera por el súper! Joystick arriba para correr. Recoge comida y esquiva las cajas 📦',
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    cosas = llenarPasillo();
    llegados = 0;
    acabado = false;
    terminado = false;
    carros = {};
    for (const j of jugadores) {
      carros[j.id] = {
        x: 0, entradaX: 0, entradaY: 0, distancia: 0, velocidad: 0,
        productos: 0, choques: 0, tocadas: new Set(), puesto: 0, conectado: true,
      };
    }

    dibujarEscena();
    window.addEventListener('resize', colocarPasillos);
    ctx.mandarPantalla('todos', { tipo: 'joystick', titulo: '⬆️ ¡Corre! Coge comida y esquiva las cajas' });
    ctx.mensaje('🛒 ¡A por la compra!');
    ctx.sonido('go');
    cuenta = ctx.cuentaAtras(DURACION, acabar);
  },

  alRecibirInput(id, datos) {
    const c = carros[id];
    if (!c || datos.accion !== 'joystick') return;
    c.entradaX = limitar(datos.x);
    c.entradaY = limitar(datos.y);
  },

  actualizar(dt) {
    const paso = Math.min(dt, 0.05);
    for (const j of jugadores) {
      const c = carros[j.id];
      if (!acabado && !c.puesto) mover(j, c, paso);
      pintarCarro(j.id, c);
    }
    pintarCarrera();
    // Se acaba cuando han llegado todos (sin esperar a quien se ha ido)
    if (jugadores.every((j) => carros[j.id].puesto || !carros[j.id].conectado)) acabar();
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    const puntos = {};
    for (const j of jugadores) {
      const c = carros[j.id];
      const total = c.productos * 5 + Math.round((c.distancia / META) * 25) + (c.puesto ? 25 : 0) - c.choques * 2;
      puntos[j.id] = Math.max(0, total);
    }
    return puntos;
  },

  limpiar() {
    window.removeEventListener('resize', colocarPasillos);
    if (cuenta) cuenta.parar();
    cuenta = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    if (!carros[id]) return;
    Object.assign(carros[id], { conectado: false, entradaX: 0, entradaY: 0 });
    el.pasillos[id].pasillo.classList.add('cs-ido'); // que no se quede su carro ahí parado
    el.pasillos[id].bolita.hidden = true;
  },
  alVolverJugador(id) {
    if (!carros[id]) return;
    carros[id].conectado = true;
    el.pasillos[id].pasillo.classList.remove('cs-ido');
    el.pasillos[id].bolita.hidden = false;
  },
};


// =============================================================
//  LA CARRERA
// =============================================================

// Reparte cajas y comida por el pasillo: una de cada, a la izquierda, al centro o a la derecha
function llenarPasillo() {
  const lista = [];
  let antes = null;
  for (let distancia = 120, i = 0; distancia < META - 60; distancia += CADA_CUANTO, i++) {
    // Nunca dos cosas seguidas en el mismo lado
    const x = azar([-0.55, 0, 0.55].filter((lado) => lado !== antes));
    antes = x;
    lista.push({ distancia, x, tipo: i % 2 ? azar(COMIDAS) : '📦' });
  }
  return lista;
}

function mover(jugador, c, paso) {
  // La velocidad se va acercando a la que pide el joystick (solo cuenta hacia arriba)
  const quiere = DESPACIO + Math.max(0, -c.entradaY) * (CORRIENDO - DESPACIO);
  c.velocidad += (quiere - c.velocidad) * Math.min(1, 1.8 * paso);
  c.x += c.entradaX * paso * (0.9 + c.velocidad / 90);
  c.x = Math.max(-BORDE, Math.min(BORDE, c.x));
  c.distancia += c.velocidad * paso;

  cosas.forEach((cosa, i) => {
    if (c.tocadas.has(i)) return;
    if (Math.abs(cosa.distancia - c.distancia) > CERCA_LARGO || Math.abs(cosa.x - c.x) > CERCA_ANCHO) return;
    c.tocadas.add(i);
    if (cosa.tipo === '📦') {
      c.choques++;
      c.velocidad *= 0.35;
      ctx.sonido('tic', { velocidad: 0.5 });
      animar(jugador.id, i, 'cs-choca', '💥');
    } else {
      c.productos++;
      ctx.sonido('puntos', { volumen: 0.25, velocidad: 1.3 });
      animar(jugador.id, i, 'cs-coge', '+1');
    }
  });

  if (c.distancia >= META) {
    c.distancia = META;
    c.puesto = ++llegados;
    const caja = el.pasillos[jugador.id];
    caja.llegada.textContent = `🏁 ${c.puesto}º`;
    caja.pasillo.classList.add('cs-llega');
    ctx.sonido('entrar');
    if (c.puesto === 1) ctx.confeti({ colores: [jugador.color, '#ffda38', '#ffffff'] });
    ctx.mandarPantalla(jugador.id, { tipo: 'espera', emoji: '🏁', texto: `¡Has llegado el ${c.puesto}º!\n${productos(c)}` });
  }
}

function acabar() {
  if (acabado) return;
  acabado = true;
  if (cuenta) cuenta.parar();
  ctx.mensaje('🏁 ¡Fin de la carrera!');
  for (const j of jugadores) {
    const c = carros[j.id];
    if (c.puesto) continue; // a los que han llegado ya se lo hemos dicho
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: '🛒', texto: `No has llegado a la meta\n${productos(c)}` });
  }
  ctx.esperar(MS_FINAL, () => { terminado = true; });
}

const productos = (c) => `Llevas ${c.productos} ${c.productos === 1 ? 'producto' : 'productos'}`;
const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
const limitar = (valor) => Math.max(-1, Math.min(1, Number(valor) || 0));


// =============================================================
//  DIBUJO (HTML)
//  Cada pasillo es una caja con su propio tamaño: dentro, "cqh" es el 1 %
//  de su alto y "cqw" el 1 % de su ancho. Así sirve para 2 o para 8.
// =============================================================

// Un SVG convertido en imagen para el CSS
const fondoSvg = (ancho, alto, dentro) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" stroke="#152f59" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${dentro}</svg>`)}")`;

// Una estantería vista desde arriba: se repite hacia abajo sin que se note el corte
const ESTANTERIA = fondoSvg(60, 240, `
  <path d="M-6-6h72v252H-6z" fill="#e9b872"/>
  <path d="M-6 80h72M-6 160h72" stroke-width="5"/>
  <rect x="9" y="8" width="42" height="28" rx="5" fill="#ff5d73"/><path d="M17 22h26" stroke="#fff" stroke-width="5"/>
  <circle cx="20" cy="58" r="13" fill="#ffda38"/><circle cx="43" cy="58" r="11" fill="#fff"/>
  <circle cx="21" cy="102" r="13" fill="#3ec6ff"/><circle cx="21" cy="102" r="5" fill="#fff" stroke="none"/>
  <circle cx="21" cy="138" r="13" fill="#3ec6ff"/><circle cx="21" cy="138" r="5" fill="#fff" stroke="none"/>
  <rect x="39" y="92" width="14" height="58" rx="5" fill="#ff9f1c"/>
  <rect x="8" y="170" width="19" height="59" rx="5" fill="#8b6cff"/><rect x="33" y="170" width="19" height="26" rx="5" fill="#35c987"/>
  <rect x="33" y="203" width="19" height="26" rx="5" fill="#ff82a5"/>`);

// El carrito visto desde atrás. El color es el del jugador, y su cara va dentro
const CARRITO = `
  <svg viewBox="0 0 100 100" stroke="#152f59" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="50" cy="92" rx="38" ry="6" fill="#152f59" opacity=".22" stroke="none"/>
    <circle cx="24" cy="88" r="7" fill="#fff"/><circle cx="76" cy="88" r="7" fill="#fff"/>
    <path class="cs-cesta" d="M10 42h80l-9 40H19z"/>
    <path d="M14 56h72M17 69h66M36 44l3 36M64 44l-3 36" fill="none" stroke-width="3.5"/>
    <path d="M7 41h86" stroke-width="13"/><path d="M8 41h84" stroke="#fff" stroke-width="5"/>
  </svg>`;

function dibujarEscena() {
  // Solo estructura fija; los nombres se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      .cs { position: absolute; inset: 0; display: flex; flex-direction: column; color: var(--tinta); font-family: Nunito, sans-serif;
            background: linear-gradient(#152f5980 0 0), ${ESTANTERIA} 50% 0 / 7vmin auto #e9b872; }
      .cs-pasillos { flex: 1; min-height: 0; display: grid; justify-content: center;
                     grid-template-columns: repeat(var(--columnas), minmax(0, 62vh)); }
      .cs-pasillo { container-type: size; position: relative; overflow: hidden; border: solid var(--tinta); border-width: 0 .3vh; }

      /* El suelo y las estanterías: una cinta más alta que el pasillo que baja y vuelve a empezar */
      .cs-cinta { position: absolute; inset: -${LOSETA}cqh 0 0; will-change: transform;
                  background: conic-gradient(#fffaf0 90deg, #ffefc9 0 180deg, #fffaf0 0 270deg, #ffefc9 0) 50% 0 / ${LOSETA / 2}cqh ${LOSETA / 2}cqh; }
      .cs-cinta::before, .cs-cinta::after { content: ''; position: absolute; inset-block: 0; width: ${LOSETA / 8}cqh;
                  background: ${ESTANTERIA} 0 0 / 100% ${LOSETA / 2}cqh; border: solid var(--tinta); border-width: 0; }
      .cs-cinta::before { left: 0; border-right-width: .5vh; }
      .cs-cinta::after { right: 0; border-left-width: .5vh; }
      /* Con pocos jugadores el pasillo es ancho: estanterías el doble de grandes */
      @container (min-aspect-ratio: 2/5) { .cs-cinta::before, .cs-cinta::after { width: ${LOSETA / 4}cqh; background-size: 100% ${LOSETA}cqh; } }

      /* Todo lo que se mueve por el pasillo sale de su centro */
      .cs-cosa, .cs-carro { position: absolute; left: 50%; top: 0; will-change: transform; }
      .cs-cosa > div { width: min(27cqw, 12cqh); margin: calc(min(27cqw, 12cqh) / -2); aspect-ratio: 1; display: grid; place-items: center; font-size: min(24cqw, 10cqh); line-height: 1; }
      .cs-cosa { width: 0; height: 0; }
      .cs-coge > div { animation: cs-coge .35s ease-in forwards; }
      .cs-choca > div { animation: cs-choca .4s ease-out forwards; }
      @keyframes cs-coge { to { transform: translateY(6cqh) scale(.1); opacity: 0; } }
      @keyframes cs-choca { to { transform: translateY(-14cqh) rotate(200deg) scale(.5); opacity: 0; } }

      .cs-carro { width: 0; height: 0; z-index: 2; }
      /* Se ha ido: su pasillo, en gris y sin carro */
      .cs-ido { filter: grayscale(1) brightness(.75); }
      .cs-ido .cs-carro { display: none; }
      .cs-dibujo { --lado: min(33cqw, 16cqh); position: relative; width: var(--lado); height: var(--lado); margin: calc(var(--lado) / -2); }
      .cs-dibujo svg { position: absolute; inset: 0; overflow: visible; }
      .cs-cesta { fill: var(--suyo); }
      .cs-dibujo img { position: absolute; left: 24%; top: -9%; width: 52%; aspect-ratio: 1; box-sizing: border-box; border-radius: 50%;
                       background: #fff; border: .4vh solid var(--tinta); animation: cs-bote .35s ease-in-out infinite alternate; }
      @keyframes cs-bote { to { transform: translateY(-6%); } }
      .cs-golpe .cs-dibujo { animation: cs-temblar .4s linear; }
      @keyframes cs-temblar { 20%, 60% { transform: translateX(-9%) rotate(-9deg); } 40%, 80% { transform: translateX(9%) rotate(9deg); } }
      .cs-aviso { position: absolute; left: 50%; bottom: 105%; translate: -50% 0; font: 400 min(17cqw, 7cqh)/1 var(--titulo); color: #fff;
                  -webkit-text-stroke: .16em var(--tinta); paint-order: stroke fill; animation: cs-subir .8s ease-out forwards; }
      @keyframes cs-subir { from { transform: scale(.4); } 30% { transform: scale(1.2); } to { transform: translateY(-60%); opacity: 0; } }

      /* La meta: una franja de cuadros */
      .cs-meta > div { width: 100cqw; height: 8cqh; margin: -4cqh -50cqw; box-sizing: border-box; border: solid var(--tinta); border-width: .5vh 0;
                       background: conic-gradient(var(--tinta) 90deg, #fff 0 180deg, var(--tinta) 0 270deg, #fff 0) 0 0 / 4cqh 4cqh; }

      /* El cartel de cada pasillo, colgado del techo como en el súper */
      .cs-cartel { position: absolute; z-index: 3; top: 9.5vh; left: 50%; width: min(92cqw, 34vh); translate: -50% 0; box-sizing: border-box; padding: .4vh 1vh .7vh; text-align: center;
                   background: #fff; border: .45vh solid var(--tinta); border-radius: 1.8vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .cs-cartel::before { content: ''; position: absolute; z-index: -1; inset: -11vh 18% 100%; border: solid var(--tinta); border-width: 0 .5vh; } /* los cables */
      .cs-abajo { border-top-width: .6vh; }
      .cs-abajo .cs-cartel { top: 2vh; }
      .cs-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 min(3vh, 15cqw)/1.2 var(--titulo); }
      .cs-compra { font: 900 min(2.8vh, 14cqw)/1.2 Nunito, sans-serif; }
      .cs-suma .cs-compra { animation: cs-suma .3s ease-out; }
      @keyframes cs-suma { 40% { transform: scale(1.35); } }

      .cs-llegada { position: absolute; z-index: 3; left: 0; right: 0; top: 42%; display: none; text-align: center; white-space: nowrap;
                    font: 400 min(26cqw, 13cqh)/1 var(--titulo); color: var(--sol); -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; }
      .cs-llega .cs-llegada { display: block; animation: cs-llegar .5s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes cs-llegar { from { transform: scale(.2); opacity: 0; } }

      /* Abajo: la carrera entera, para ver quién va ganando */
      .cs-carrera { position: relative; z-index: 4; flex: none; height: 10vh; background: var(--azul); border-top: .5vh solid var(--tinta); }
      .cs-pista { position: absolute; left: 6vh; right: 12vh; top: 50%; height: 2vh; translate: 0 -50%; border-radius: 99vh;
                  background: #fff; border: .45vh solid var(--tinta); }
      .cs-bandera { position: absolute; left: 100%; top: 50%; translate: 3.6vh -50%; font-size: 4.6vh; line-height: 1; }
      .cs-pista img { position: absolute; left: 0; top: 50%; width: 6vh; height: 6vh; margin: -3vh; box-sizing: border-box; border-radius: 50%;
                      background: #fff; border: .5vh solid var(--suyo); outline: .35vh solid var(--tinta); }
    </style>
    <div class="cs">
      <div class="cs-pasillos"></div>
      <div class="cs-carrera"><div class="cs-pista"><span class="cs-bandera">🏁</span></div></div>
    </div>
  `;
  el = { caja: ctx.contenedor.querySelector('.cs-pasillos'), pista: ctx.contenedor.querySelector('.cs-pista'), pasillos: {} };

  for (const j of jugadores) {
    const pasillo = crear('cs-pasillo');
    pasillo.style.setProperty('--suyo', j.color);
    const cinta = crear('cs-cinta');

    // Lo que hay por el pasillo (cada una se enseña solo cuando está cerca)
    const suyas = cosas.map((cosa) => {
      const caja = crear('cs-cosa');
      caja.append(crear('', cosa.tipo));
      caja.hidden = true;
      return caja;
    });
    const meta = crear('cs-cosa cs-meta');
    meta.append(crear(''));

    const carro = crear('cs-carro');
    const dibujo = crear('cs-dibujo');
    dibujo.innerHTML = CARRITO; // es nuestro dibujo, no texto de nadie
    dibujo.prepend(avatar(j));
    carro.append(dibujo);

    const cartel = crear('cs-cartel');
    const compra = crear('cs-compra', '🛒 0');
    cartel.append(crear('cs-nombre', j.nombre), compra);
    const llegada = crear('cs-llegada');

    pasillo.append(cinta, meta, ...suyas, carro, cartel, llegada);
    el.caja.append(pasillo);

    const bolita = avatar(j);
    bolita.style.setProperty('--suyo', j.color);
    el.pista.append(bolita);
    el.pasillos[j.id] = { pasillo, cinta, cosas: suyas, meta, carro, dibujo, compra, llegada, bolita };
  }
  colocarPasillos();
}

function crear(clase, texto) {
  const caja = document.createElement('div');
  if (clase) caja.className = clase;
  if (texto) caja.textContent = texto; // textContent: ¡nunca innerHTML con nombres!
  return caja;
}
function avatar(jugador) {
  const img = document.createElement('img');
  img.src = jugador.avatar;
  img.alt = '';
  return img;
}

// Todos los pasillos en una fila. Si quedan muy estrechos (tele en vertical), en dos.
function colocarPasillos() {
  const n = jugadores.length;
  const estrecho = innerWidth / n < innerHeight * 0.18;
  const columnas = estrecho ? Math.ceil(n / 2) : n;
  el.caja.style.setProperty('--columnas', columnas);
  jugadores.forEach((j, i) => el.pasillos[j.id].pasillo.classList.toggle('cs-abajo', i >= columnas));
}

// Pone una caja en su sitio del pasillo. x: de -1 a 1; y: % del alto
const colocar = (caja, x, y) => { caja.style.transform = `translate(${x * 38}cqw, ${y}cqh)`; };

function pintarCarro(id, c) {
  const p = el.pasillos[id];
  p.cinta.style.transform = `translateY(${(c.distancia * PASO) % LOSETA}cqh)`;
  colocar(p.carro, c.x, Y_CARRITO);
  if (!c.puesto) p.dibujo.style.rotate = `${c.entradaX * 9}deg`; // se inclina al girar

  const ponerCosa = (caja, x, distancia, quieta) => {
    const delante = distancia - c.distancia;
    caja.hidden = delante > SE_VE + 40 || delante < -110;
    if (!caja.hidden && !quieta) colocar(caja, x, Y_CARRITO - delante * PASO);
  };
  cosas.forEach((cosa, i) => ponerCosa(p.cosas[i], cosa.x, cosa.distancia, c.tocadas.has(i)));
  ponerCosa(p.meta, 0, META, false);
}

function pintarCarrera() {
  for (const j of jugadores) el.pasillos[j.id].bolita.style.left = `${(carros[j.id].distancia / META) * 100}%`;
}

// Lo que se ve al tocar una cosa: la comida va al carrito, la caja sale volando
function animar(id, i, clase, texto) {
  const p = el.pasillos[id];
  p.cosas[i].classList.add(clase);
  const aviso = crear('cs-aviso', texto);
  p.dibujo.append(aviso);
  ctx.esperar(800, () => aviso.remove());
  p.compra.textContent = `🛒 ${carros[id].productos}`;
  const [caja, efecto] = clase === 'cs-choca' ? [p.carro, 'cs-golpe'] : [p.pasillo, 'cs-suma'];
  caja.classList.remove(efecto);
  void caja.offsetWidth; // truco: así la animación vuelve a empezar aunque ya estuviera puesta
  caja.classList.add(efecto);
}
