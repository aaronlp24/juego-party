// =============================================================
//  PLANTILLA 3D  (Three.js para dibujar + Rapier para las físicas)
//
//  CÓMO USARLA PARA HACER TU MINIJUEGO:
//    1. Copia esta carpeta entera y ponle otro nombre (sin espacios
//       ni tildes), p. ej. "mi-juego-3d".
//    2. Añade una línea en public/minijuegos/lista.js:
//         { carpeta: 'mi-juego-3d' },
//    3. Cambia nombre, autor e instrucciones, y ve cambiando el
//       código poco a poco. ¡Prueba a menudo!
//
//  QUÉ HACE ESTE EJEMPLO (es solo un ejemplo, mínimo a propósito):
//    - Un suelo cuadrado flotando en el vacío.
//    - Cada jugador es una bola de su color con su nombre encima.
//    - Con el joystick del móvil empujas tu bola. Las bolas chocan.
//    - Si te caes, vuelves al centro, pero cada caída te quita puntos.
//    - Dura 45 segundos.
//
//  CÓMO FUNCIONA UN MINIJUEGO (lo hace la tele, en este orden):
//    1. empezar(jugadores, ctx)   → una vez, al principio.
//    2. alRecibirInput(id, datos) → cada vez que un móvil manda algo.
//    3. actualizar(dt)            → unas 60 veces por segundo.
//    4. haTerminado()             → cuando devuelve true, se acaba.
//    5. puntos()                  → la tele pide los puntos de la ronda.
//    6. limpiar()                 → recoger y liberar memoria.
//
//  IDEA CLAVE: hay DOS "mundos" que van a la vez:
//    - El mundo de Rapier (físicas): cuerpos invisibles que caen,
//      chocan y rebotan. Es el que manda.
//    - La escena de Three.js (dibujo): las bolas que se ven.
//  En cada fotograma copiamos la posición de cada cuerpo de Rapier
//  a su bola de Three.js. Así lo que se ve sigue a las físicas.
// =============================================================

import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import RAPIER from '@dimforge/rapier3d-compat';


// -------------------------------------------------------------
//  AJUSTES (cambia estos números para cambiar cómo se juega)
// -------------------------------------------------------------
const TAMANO_SUELO = 20;   // el suelo mide 20 x 20
const RADIO_BOLA = 0.6;
const FUERZA = 0.12;       // cuánto empuja el joystick en cada paso de físicas
const ALTURA_CAIDA = -6;   // por debajo de esta altura, te has caído
const DURACION = 45;       // segundos que dura el minijuego
const PASO = 1 / 60;       // las físicas avanzan siempre a pasos de 1/60 s


// -------------------------------------------------------------
//  CARGAR RAPIER (solo una vez)
//  Rapier necesita "arrancar" (cargar su archivo .wasm) antes de
//  usarse, y eso solo hay que hacerlo UNA vez aunque juguemos el
//  minijuego muchas veces. Guardamos la promesa en una variable
//  del módulo: la primera vez se crea, las siguientes se reutiliza.
// -------------------------------------------------------------
let rapierListo = null;
function cargarRapier() {
  if (!rapierListo) rapierListo = RAPIER.init();
  return rapierListo;
}


// -------------------------------------------------------------
//  ESTADO DEL MINIJUEGO
//  Este archivo se carga UNA vez, pero el minijuego se puede jugar
//  muchas veces. Por eso todas estas variables reciben su valor de
//  verdad dentro de empezar() (y se vacían en limpiar()).
// -------------------------------------------------------------
let ctx = null;
let jugadores = [];
let terminado = false;
let acumulado = 0;   // tiempo pendiente de simular (ver actualizar)

let mandos = {};     // lo último que ha mandado cada joystick: { j1: {x, y}, ... }
let caidas = {};     // cuántas veces se ha caído cada uno:     { j1: 2, ... }
let bolas = {};      // por jugador: { grupo, malla, cuerpo }

// Cosas de Three.js
let escena = null;
let camara = null;
let renderer = null;      // dibuja el 3D (WebGL) en un <canvas>
let rendererCSS = null;   // dibuja los nombres (divs HTML) encima del 3D
let caja = null;          // <div> nuestro donde metemos los dos de arriba
let paraLiberar = [];     // geometrías y materiales a liberar al final

// Rapier
let mundo = null;


export default {
  nombre: 'Plantilla 3D',
  autor: 'El equipo',
  instrucciones: 'Mueve tu bola con el joystick. ¡No te caigas del suelo!',

  // Para cuántos jugadores es (la tele no lo pondrá en partidas con más o menos gente)
  jugadores: { min: 1, max: 8 },
  // 'no' = individual. 'si' = individual o por equipos. 'solo' = solo por equipos.
  // Este acepta equipos: en modo equipos, cada bola sale del color de su equipo
  // (mira crearBola). Los puntos los seguimos dando por jugador y la tele
  // calcula la media de cada equipo.
  equipos: 'si',
  // Con cuántos equipos funciona (2, 3 o 4). Si no lo pones, con todos.
  numEquipos: [2, 3, 4],

  // -----------------------------------------------------------
  //  EMPEZAR: es "async" porque tiene que esperar a que cargue
  //  Rapier. La tele espera a que termine antes de llamar a
  //  actualizar() o alRecibirInput().
  // -----------------------------------------------------------
  async empezar(listaJugadores, herramientas) {
    // 1) Reiniciar el estado
    ctx = herramientas;
    jugadores = listaJugadores;
    terminado = false;
    acumulado = 0;
    mandos = {};
    caidas = {};
    bolas = {};
    paraLiberar = [];

    // 2) Esperar a Rapier (la primera vez tarda un poco)
    await cargarRapier();
    // Si mientras cargaba se ha cortado el minijuego (Esc), limpiar()
    // ya ha puesto ctx a null: no seguimos para no dejar nada colgado.
    if (ctx !== herramientas) return;

    // 3) Montar la escena, las físicas y las bolas
    crearEscena();
    crearMundoFisico();
    jugadores.forEach((j, i) => crearBola(j, i));

    // 4) Escuchar cuando cambia el tamaño de la ventana
    //    (hay que quitarlo en limpiar(), porque está en window, fuera
    //    de ctx.contenedor, y la tele no lo borra sola)
    window.addEventListener('resize', redimensionar);

    // 5) Decirle a todos los móviles que enseñen un joystick.
    //    Nos llegará { accion: 'joystick', x, y } con valores de -1 a 1.
    ctx.mandarPantalla('todos', { tipo: 'joystick', titulo: '¡Muévete!' });

    // 6) Cuenta atrás: cuando llegue a 0, se acaba el minijuego
    ctx.cuentaAtras(DURACION, () => {
      terminado = true;
    });
  },

  // -----------------------------------------------------------
  //  ALRECIBIRINPUT: aquí NO movemos la bola, solo apuntamos hacia
  //  dónde apunta el joystick. Se usa en actualizar().
  //  (Los mensajes llegan a ratos; las físicas van a ritmo fijo.)
  // -----------------------------------------------------------
  alRecibirInput(idJugador, datos) {
    if (datos.accion !== 'joystick') return;
    mandos[idJugador] = { x: limitar(datos.x), y: limitar(datos.y) };
  },

  // -----------------------------------------------------------
  //  ACTUALIZAR: unas 60 veces por segundo. dt = segundos desde la
  //  vez anterior.
  // -----------------------------------------------------------
  actualizar(dt) {
    // Las físicas funcionan mejor con pasos SIEMPRE iguales (1/60 s),
    // pero dt cambia un poco cada vez. Truco: vamos acumulando el
    // tiempo y damos tantos pasos de 1/60 como quepan.
    // (Math.min evita dar cientos de pasos si la pestaña se congela.)
    acumulado += Math.min(dt, 0.1);
    while (acumulado >= PASO) {
      aplicarMandos();
      mundo.step();
      comprobarCaidas();
      acumulado -= PASO;
    }

    // Copiar la posición y el giro de cada cuerpo físico a lo que se ve
    for (const id in bolas) {
      const { grupo, malla, cuerpo } = bolas[id];
      const p = cuerpo.translation();
      const r = cuerpo.rotation();
      grupo.position.set(p.x, p.y, p.z);      // el grupo (bola + nombre) se mueve
      malla.quaternion.set(r.x, r.y, r.z, r.w); // solo la bola gira (el nombre no)
    }

    // Dibujar: primero el 3D y luego los nombres encima
    renderer.render(escena, camara);
    rendererCSS.render(escena, camara);
  },

  haTerminado() {
    return terminado;
  },

  // -----------------------------------------------------------
  //  PUNTOS: 100 menos 25 por cada caída (nunca menos de 0).
  //  Incluimos a todos los jugadores.
  // -----------------------------------------------------------
  puntos() {
    const resultado = {};
    for (const j of jugadores) {
      resultado[j.id] = Math.max(0, 100 - 25 * (caidas[j.id] || 0));
    }
    return resultado;
  },

  // -----------------------------------------------------------
  //  LIMPIAR: el 3D y las físicas ocupan mucha memoria (en la
  //  tarjeta gráfica y en el wasm de Rapier) y NO se borran solos.
  //  Si no los liberamos, cada partida la tele irá más lenta.
  //  Comprobamos cada cosa por si se cortó antes de crearla.
  // -----------------------------------------------------------
  limpiar() {
    window.removeEventListener('resize', redimensionar);

    for (const cosa of paraLiberar) cosa.dispose();   // geometrías y materiales
    paraLiberar = [];

    if (renderer) renderer.dispose();
    if (caja) caja.remove();         // quita el canvas y los nombres
    if (mundo) mundo.free();         // libera todo lo de Rapier de golpe

    renderer = rendererCSS = caja = escena = camara = mundo = null;
    bolas = {};
    ctx = null;
  },

  // Opcional: si alguien se desconecta con el joystick apretado, su
  // bola seguiría rodando sola. La paramos poniendo su mando a cero.
  alDesconectarseJugador(idJugador) {
    mandos[idJugador] = { x: 0, y: 0 };
  },
};


// =============================================================
//  FUNCIONES DE AYUDA
// =============================================================

// Crea la escena de Three.js: renderers, cámara, luces y suelo.
function crearEscena() {
  // Un <div> nuestro que ocupa todo ctx.contenedor. Dentro van el
  // canvas del 3D y, encima, la capa de los nombres.
  caja = document.createElement('div');
  caja.style.cssText = 'position:relative; width:100%; height:100%; overflow:hidden;';
  ctx.contenedor.appendChild(caja);
  const { ancho, alto } = tamano();

  // Renderer 3D (WebGL)
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(ancho, alto);
  renderer.shadowMap.enabled = true;               // queremos sombras
  renderer.shadowMap.type = THREE.PCFShadowMap;    // sombras con bordes suaves
  caja.appendChild(renderer.domElement);

  // Renderer de los nombres: coloca divs HTML encima, en la posición
  // de objetos 3D. Va encima del canvas y no debe "robar" el ratón.
  rendererCSS = new CSS2DRenderer();
  rendererCSS.setSize(ancho, alto);
  rendererCSS.domElement.style.cssText = 'position:absolute; top:0; left:0; pointer-events:none;';
  caja.appendChild(rendererCSS.domElement);

  // Escena con color de cielo de fondo
  escena = new THREE.Scene();
  escena.background = new THREE.Color('#8fd3ff');

  // Cámara fija, en diagonal desde arriba, mirando al centro.
  // Está en el lado +Z, así que "abajo en la pantalla" = +Z.
  camara = new THREE.PerspectiveCamera(45, ancho / alto, 0.1, 200);
  camara.position.set(0, 22, 20);
  camara.lookAt(0, 0, 0);

  // Luces: una suave que ilumina todo (ambiente) + un "sol" que hace sombras
  escena.add(new THREE.AmbientLight('#ffffff', 1.2));
  const sol = new THREE.DirectionalLight('#ffffff', 2.5);
  sol.position.set(8, 20, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  // Zona que cubren las sombras: un poco más grande que el suelo
  const s = TAMANO_SUELO * 0.6;
  Object.assign(sol.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 60 });
  escena.add(sol);

  // Suelo: una caja plana de 1 de grosor, con la parte de arriba en y = 0
  const geoSuelo = new THREE.BoxGeometry(TAMANO_SUELO, 1, TAMANO_SUELO);
  const matSuelo = new THREE.MeshStandardMaterial({ color: '#7ccf6a', flatShading: true });
  paraLiberar.push(geoSuelo, matSuelo);
  const suelo = new THREE.Mesh(geoSuelo, matSuelo);
  suelo.position.y = -0.5;
  suelo.receiveShadow = true;   // las bolas proyectan sombra sobre él
  escena.add(suelo);
}

// Crea el mundo de Rapier con gravedad y el suelo físico.
function crearMundoFisico() {
  mundo = new RAPIER.World({ x: 0, y: -9.81, z: 0 });   // gravedad hacia abajo
  mundo.timestep = PASO;

  // Suelo FIJO (no se mueve nunca). Igual que el de Three.js:
  // cuboid recibe la MITAD de cada medida.
  const cuerpoSuelo = mundo.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0)
  );
  mundo.createCollider(
    RAPIER.ColliderDesc.cuboid(TAMANO_SUELO / 2, 0.5, TAMANO_SUELO / 2),
    cuerpoSuelo
  );
}

// Crea la bola de un jugador: su cuerpo físico, su malla y su nombre.
function crearBola(jugador, numero) {
  // Repartimos a los jugadores en círculo alrededor del centro
  const angulo = (numero / jugadores.length) * Math.PI * 2;
  const x = Math.cos(angulo) * 4;
  const z = Math.sin(angulo) * 4;

  // --- Físicas: cuerpo DINÁMICO (se mueve, cae y choca) ---
  const cuerpo = mundo.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, 2, z)
      .setLinearDamping(0.8)    // "rozamiento con el aire": frena poco a poco
      .setAngularDamping(0.8)
  );
  mundo.createCollider(
    RAPIER.ColliderDesc.ball(RADIO_BOLA).setRestitution(0.6),   // rebote
    cuerpo
  );

  // --- Dibujo: un grupo con la bola y el nombre ---
  // El grupo sigue al cuerpo; dentro, solo la bola gira.
  const grupo = new THREE.Group();

  // Color: el del jugador, o el de su equipo si estamos en modo equipos.
  // ctx.equipos es null en modo individual; si no, una lista de
  // { id, nombre, emoji, color, jugadores: [ids] }. jugador.equipo = id de su equipo.
  const equipo = ctx.equipos ? ctx.equipos.find((e) => e.id === jugador.equipo) : null;
  const color = equipo ? equipo.color : jugador.color;

  // Icosaedro con pocas caras + flatShading = aspecto "low-poly"
  const geo = new THREE.IcosahedronGeometry(RADIO_BOLA, 1);
  const mat = new THREE.MeshStandardMaterial({ color, flatShading: true });
  paraLiberar.push(geo, mat);
  const malla = new THREE.Mesh(geo, mat);
  malla.castShadow = true;
  grupo.add(malla);

  // Nombre encima: un div normal que el CSS2DRenderer coloca en 3D
  const etiqueta = document.createElement('div');
  etiqueta.textContent = jugador.nombre;   // textContent, ¡nunca innerHTML con nombres!
  etiqueta.style.cssText =
    'color:white; font:bold 18px sans-serif; padding:2px 8px; border-radius:8px;' +
    'background:rgba(0,0,0,0.55); border-bottom:3px solid ' + color + ';';
  const nombre = new CSS2DObject(etiqueta);
  nombre.position.set(0, RADIO_BOLA + 0.6, 0);
  grupo.add(nombre);

  escena.add(grupo);

  bolas[jugador.id] = { grupo, malla, cuerpo };
  mandos[jugador.id] = { x: 0, y: 0 };
  caidas[jugador.id] = 0;
}

// Empuja cada bola según su joystick.
// x del joystick → eje X (derecha). y del joystick → eje Z: como y
// positivo es "abajo en la pantalla del móvil" y la cámara mira desde
// +Z, empujar abajo acerca la bola a la cámara. ¡Se siente natural!
function aplicarMandos() {
  for (const id in bolas) {
    const m = mandos[id];
    if (m.x === 0 && m.y === 0) continue;
    bolas[id].cuerpo.applyImpulse({ x: m.x * FUERZA, y: 0, z: m.y * FUERZA }, true);
  }
}

// Si una bola ha caído al vacío: se cuenta y vuelve arriba en el centro.
function comprobarCaidas() {
  for (const id in bolas) {
    const cuerpo = bolas[id].cuerpo;
    if (cuerpo.translation().y < ALTURA_CAIDA) {
      caidas[id]++;
      cuerpo.setTranslation({ x: 0, y: 4, z: 0 }, true);
      cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true);   // sin velocidad
      cuerpo.setAngvel({ x: 0, y: 0, z: 0 }, true);   // sin girar
      const j = jugadores.find((j) => j.id === id);
      ctx.mensaje(j.nombre + ' se ha caído');
    }
  }
}

// Ajusta cámara y renderers al nuevo tamaño de la ventana.
function redimensionar() {
  if (!renderer) return;
  const { ancho, alto } = tamano();
  camara.aspect = ancho / alto;
  camara.updateProjectionMatrix();   // obligatorio tras cambiar aspect
  renderer.setSize(ancho, alto);
  rendererCSS.setSize(ancho, alto);
}

// Tamaño de nuestra caja (o de la ventana si aún no tiene tamaño).
function tamano() {
  return {
    ancho: caja.clientWidth || window.innerWidth,
    alto: caja.clientHeight || window.innerHeight,
  };
}

// Deja un número entre -1 y 1 (y 0 si no es un número).
// Nunca te fíes del todo de lo que llega del móvil.
function limitar(valor) {
  const n = Number(valor) || 0;
  return Math.max(-1, Math.min(1, n));
}
