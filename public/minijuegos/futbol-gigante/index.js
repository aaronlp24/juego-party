// =============================================================
//  FÚTBOL GIGANTE  (3D: Three.js para dibujar + Rapier para las físicas)
//
//  CÓMO SE JUEGA:
//    - Dos equipos y un balón más grande que los jugadores.
//    - Joystick para correr. Botón para chutar; si no hay balón cerca,
//      es un empujón hacia delante que tumba a los rivales.
//    - El campo tiene vallas: el balón rebota y nunca sale fuera.
//    - Gana quien meta más goles en 90 segundos (o quien llegue a 5).
//      Si hay empate, gol de oro.
//    - De vez en cuando hay una SORPRESA durante 10 segundos.
//    - Cada partido es en un SITIO al azar: estadio, noche, playa o salón.
//
//  EQUIPOS:
//    - En modo equipos juega con los de la partida (tienen que ser 2).
//    - En modo individual hace dos equipos al azar solo para este juego.
//    - Si un equipo tiene menos gente, sus jugadores corren un poco más.
//
//  CÓMO FUNCIONA POR DENTRO:
//    - Rapier (físicas) manda. En cada fotograma copiamos la posición de
//      cada cuerpo a su muñeco de Three.js.
//    - fase: 'saque' → 'jugando' → 'gol' → 'saque' → … → 'final'
//    - El campo (lo que se ve) está en campo.js y los sitios, en sitios.js.
// =============================================================

import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { CAMPO, crearCampo, pintarBalon, pintarBalonPlaya } from './campo.js';
import { SITIOS } from './sitios.js';

// ----------------- Ajustes (cambiad estos números) -----------------
const SEGUNDOS = 90;
const SEGUNDOS_ORO = 30;        // gol de oro: lo máximo que dura
const GOLES_PARA_GANAR = 5;
const PASO = 1 / 60;            // las físicas van siempre a pasos de 1/60 s

const RADIO_BALON = 1.6;
const RADIO_JUGADOR = 0.62;
const MEDIO_ALTO = 0.35;        // mitad de la parte recta del muñeco (es una cápsula)
const ALTURA_JUGADOR = RADIO_JUGADOR + MEDIO_ALTO;

const TAMANO_MUNECO = 1.22;     // solo el dibujo: las físicas no cambian
const VELOCIDAD = 7.5;          // corriendo
const ACELERACION = 45;         // cuánto se tarda en coger velocidad o frenar
const ACELERACION_HIELO = 7;    // en la sorpresa del hielo casi no se controla
const VENTAJA_MENOS = 0.12;     // un 12 % más rápido por cada jugador de menos
const EMPUJON = 13;             // velocidad del empujón (botón)
const DURA_EMPUJON = 0.22;      // segundos
const DESCANSO = 0.8;           // segundos entre un empujón y otro
const CHUTE = 16;               // velocidad a la que sale el balón
const EMPUJE_VALLA = 16;        // fuerza con la que las vallas devuelven el balón
const ATURDIDO = 0.8;           // segundos en el suelo si te tumban

const MOMENTOS_SORPRESA = [18, 42, 66]; // segundos de juego
const DURA_SORPRESA = 10;
const SORPRESAS = {
  hielo: '🧊 ¡Campo helado!',
  dos: '⚽⚽ ¡Dos balones!',
  mini: '🤏 ¡Balón enano!',
  globo: '🎈 ¡Balón globo!',
};

const PUNTOS = { gana: 100, empata: 50, pierde: 30, gol: 10 };

// Quién choca con quién en Rapier (cada grupo es un número: 1, 2, 4, 8)
const PARED = 1, JUGADOR = 2, BALON = 4, BARRERA = 8;
const grupos = (soy, chocoCon) => (soy << 16) | chocoCon;

let rapierListo = null;
const cargarRapier = () => (rapierListo ||= RAPIER.init()); // solo hay que arrancarlo una vez

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let equipos = [];      // [izquierda, derecha]: { id, nombre, emoji, color, ids, goles, lado: -1 o 1 }
let munecos = new Map(); // id → { jugador, equipo, cuerpo, grupo, … }
let balones = [];      // { cuerpo, forma, malla, toques: último de cada equipo que lo ha tocado, quieto }
let mandos = {};       // { j1: { x, y } }
let golesDe = {};      // { j1: 2 }
let fase = 'saque';
let terminado = false;
let ganador = null;    // equipo que gana (null = empate)
let oro = false;       // ¿estamos en el gol de oro?
let jugado = 0;        // segundos de juego (no cuenta las celebraciones)
let restante = 0;      // segundos que le quedan al reloj cuando está parado
let reloj = null;
let sorpresa = null;   // { tipo, hasta }
let porSalir = [];     // sorpresas que aún no han salido
let acumulado = 0;
let girado = false;    // pantalla en vertical: el campo se ve de abajo arriba
let temblor = 0;       // la cámara tiembla un poco con los goles

let mundo = null;
let escena = null, camara = null, renderer = null, rendererNombres = null;
let caja = null, aviso = null, cartel = null;
let campo = null;      // lo que devuelve crearCampo (el sitio donde se juega)
let sitio = null;      // cuál es: una clave de SITIOS (sitios.js). Se recuerda para no repetir
let celebra = null;    // equipo que está celebrando un gol o la victoria
let tiempo = 0;        // segundos desde el principio, para las animaciones
let posicionCamara = null;
let texturasBalon = {}; // { futbol, playa }
let paraLiberar = [];
const guardar = (cosa) => { paraLiberar.push(cosa); return cosa; };


export default {
  nombre: 'Fútbol gigante',
  autor: 'Aaron',
  instrucciones: '¡Meted el balón gigante en la portería rival! Joystick para correr y botón para chutar o tumbar.',
  beber: 'En cada gol, bebe el equipo que lo recibe 🍺.', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'si',
  numEquipos: [2],

  async empezar(jugadores, herramientas) {
    ctx = herramientas;
    munecos = new Map();
    balones = [];
    mandos = {};
    golesDe = {};
    terminado = false;
    ganador = null;
    oro = false;
    jugado = 0;
    restante = SEGUNDOS;
    reloj = null;
    sorpresa = null;
    porSalir = mezclar(Object.keys(SORPRESAS)).slice(0, MOMENTOS_SORPRESA.length);
    acumulado = 0;
    temblor = 0;
    tiempo = 0;
    celebra = null;
    paraLiberar = [];
    fase = 'saque';

    await cargarRapier();
    if (ctx !== herramientas) return; // lo han cortado (Esc) mientras cargaba

    equipos = hacerEquipos(jugadores);
    crearEscena();
    crearMundo();
    for (const equipo of equipos) {
      equipo.ids.forEach((id) => crearMuneco(jugadores.find((j) => j.id === id), equipo));
    }
    crearBalon();
    window.addEventListener('resize', redimensionar);

    for (const { jugador, equipo } of munecos.values()) {
      ctx.mandarPantalla(jugador.id, {
        tipo: 'joystick', titulo: `${equipo.emoji} ${equipo.nombre}`, boton: '⚽ ¡Chuta!',
      });
    }
    sacar(2200);
  },

  alRecibirInput(id, datos) {
    const m = munecos.get(id);
    if (!m || !datos) return;
    if (datos.accion === 'joystick') mandos[id] = { x: limitar(datos.x), y: limitar(datos.y) };
    if (datos.accion === 'boton' && datos.pulsado === true) empujar(m);
  },

  actualizar(dt) {
    // Las físicas van a pasos fijos: damos tantos como quepan en el tiempo que ha pasado
    acumulado += Math.min(dt, 0.1);
    while (acumulado >= PASO) {
      acumulado -= PASO;
      if (fase === 'jugando') jugado += PASO;
      for (const m of enCampo()) mover(m);
      mundo.step();
      mirarBalones();
      mirarSorpresas();
    }
    dibujar(dt);
  },

  haTerminado() { return terminado; },

  // El equipo que gana, 100; si hay empate, 50; el que pierde, 30.
  // Quien marca se lleva además 10 por gol (para su marcador personal).
  puntos() {
    const resultado = {};
    for (const equipo of equipos) {
      const puntos = !ganador ? PUNTOS.empata : equipo === ganador ? PUNTOS.gana : PUNTOS.pierde;
      if (ctx.equipos) resultado[equipo.id] = puntos;
      for (const id of equipo.ids) resultado[id] = puntos + PUNTOS.gol * (golesDe[id] || 0);
    }
    return resultado;
  },

  limpiar() {
    window.removeEventListener('resize', redimensionar);
    for (const cosa of paraLiberar) cosa.dispose();
    paraLiberar = [];
    campo?.quitar();
    renderer?.dispose();
    caja?.remove();
    mundo?.free();
    renderer = rendererNombres = caja = aviso = cartel = escena = camara = mundo = campo = null;
    texturasBalon = {};
    munecos = new Map();
    balones = [];
    ctx = null;
  },

  alDesconectarseJugador(id) {
    const m = munecos.get(id);
    if (!m) return;
    // Su muñeco desaparece del campo: ni se ve ni estorba
    mandos[id] = { x: 0, y: 0 };
    m.fuera = true;
    m.grupo.visible = false;
    m.cuerpo.setEnabled(false);
  },
  alVolverJugador(id) {
    const m = munecos.get(id);
    if (!m?.fuera) return;
    m.fuera = false;
    m.grupo.visible = true;
    m.cuerpo.setEnabled(true);
    // Vuelve delante de su portería
    m.cuerpo.setTranslation({ x: m.equipo.lado * 10, y: ALTURA_JUGADOR, z: 0 }, true);
    m.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true);
  },
};


// =============================================================
//  EQUIPOS
// =============================================================
function hacerEquipos(jugadores) {
  let lista;
  if (ctx.equipos) {
    lista = ctx.equipos.slice(0, 2).map((e) => ({ ...e, ids: [...e.jugadores] }));
  } else {
    // Modo individual: dos equipos al azar, solo para este minijuego
    const ids = mezclar(jugadores.map((j) => j.id));
    const mitad = Math.ceil(ids.length / 2);
    lista = [
      { id: 'rojo', nombre: 'Equipo Rojo', emoji: '🔴', color: '#ff4757', ids: ids.slice(0, mitad) },
      { id: 'azul', nombre: 'Equipo Azul', emoji: '🔵', color: '#3b82f6', ids: ids.slice(mitad) },
    ];
  }
  return lista.map((e, i) => ({ ...e, goles: 0, lado: i === 0 ? -1 : 1 }));
}
const rivalDe = (equipo) => equipos.find((e) => e !== equipo);


// =============================================================
//  EL PARTIDO: saque, goles, sorpresas y final
// =============================================================

// Coloca a todos en su campo y, tras una pausa, empieza a correr el tiempo
function sacar(pausa) {
  fase = 'saque';
  celebra = null;
  quitarSorpresa();
  for (const equipo of equipos) {
    equipo.ids.forEach((id, i) => {
      const m = munecos.get(id);
      // En filas de 2 delante de su portería, mirando al centro
      const enFila = equipo.ids.length - 2 * Math.floor(i / 2) >= 2 ? 2 : 1;
      const x = equipo.lado * (6 + 4 * Math.floor(i / 2));
      const z = enFila === 1 ? 0 : i % 2 ? 3.2 : -3.2;
      m.cuerpo.setTranslation({ x, y: ALTURA_JUGADOR, z }, true);
      m.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true);
      m.frente = { x: -equipo.lado, z: 0 };
      m.empujon = m.descanso = m.aturdido = 0;
    });
  }
  while (balones.length > 1) quitarBalon(balones[1]);
  ponerBalon(balones[0], 0, 0);

  pintarMarcador();
  avisar(oro ? '🥇 ¡Gol de oro!' : '¡Preparados!');
  ctx.esperar(pausa, () => {
    fase = 'jugando';
    avisar(oro ? '¡Quien marque, gana!' : '¡A jugar!', 900);
    ctx.sonido('go');
    reloj = ctx.cuentaAtras(restante, acabarTiempo);
  });
}

function acabarTiempo() {
  if (fase !== 'jugando') return;
  const [a, b] = equipos;
  if (a.goles !== b.goles) return acabar(a.goles > b.goles ? a : b);
  if (oro) return acabar(null);
  oro = true;
  restante = SEGUNDOS_ORO;
  sacar(2200);
}

function gol(balon, equipo) {
  fase = 'gol';
  restante = Math.max(1, reloj.restante());
  reloj.parar();
  equipo.goles++;
  celebra = equipo;
  temblor = 0.5;

  // ¿Quién ha sido? El último del equipo que marca, si lo ha tocado hace poco
  // (aunque un defensa lo haya rozado). Si no, es gol en propia puerta.
  const toque = balon.toques[equipo.id];
  const deSuEquipo = toque && jugado - toque.cuando < 3;
  const autor = deSuEquipo ? toque.quien : balon.toques[rivalDe(equipo).id]?.quien;
  const propia = autor && !deSuEquipo;
  if (autor && !propia) golesDe[autor.jugador.id] = (golesDe[autor.jugador.id] || 0) + 1;
  const quien = !autor ? '' : propia ? ` ${autor.jugador.nombre}, en propia…` : ` de ${autor.jugador.nombre}`;
  avisar(propia ? `😂 ¡Gol!${quien}` : `⚽ ¡GOOOL${quien}!`, 0, equipo.color);
  if (ctx.beber) cartel.textContent = `🍺 Bebe el ${rivalDe(equipo).nombre}`;
  pintarMarcador();
  ctx.sonido('puntos');
  const lugar = enPantalla(-equipo.lado * CAMPO.largo / 2, 2, 0);
  ctx.confeti({ colores: [equipo.color, '#ffffff'], x: lugar.x, y: lugar.y });

  const ultimo = oro || equipo.goles >= GOLES_PARA_GANAR;
  ctx.esperar(2800, () => {
    cartel.textContent = '';
    if (ultimo) acabar(equipo);
    else sacar(1300);
  });
}

function acabar(equipo) {
  fase = 'final';
  ganador = equipo;
  celebra = equipo;
  reloj?.parar();
  quitarSorpresa();
  pintarMarcador();
  avisar(equipo ? `🏆 ¡Gana el ${equipo.nombre}!` : '🤝 ¡Empate!', 0, equipo?.color);
  ctx.sonido(equipo ? 'fanfarria' : 'puntos');
  if (equipo) ctx.confeti({ colores: [equipo.color, '#ffffff', '#ffda38'], cantidad: 160, x: 0.5, y: 0.5 });
  for (const { jugador, equipo: suyo } of munecos.values()) {
    const [emoji, texto] = !equipo ? ['🤝', '¡Empate!']
      : suyo === equipo ? ['🏆', '¡Habéis ganado!']
        : ctx.beber ? ['🍺', '¡Os toca beber!'] : ['😅', '¡Otra vez será!'];
    ctx.mandarPantalla(jugador.id, { tipo: 'espera', emoji, texto });
  }
  ctx.esperar(4000, () => { terminado = true; });
}

function mirarSorpresas() {
  if (sorpresa && (jugado >= sorpresa.hasta || fase !== 'jugando')) quitarSorpresa();
  if (fase !== 'jugando' || oro || !porSalir.length) return;
  const numero = MOMENTOS_SORPRESA.length - porSalir.length;
  if (jugado < MOMENTOS_SORPRESA[numero]) return;

  const tipo = porSalir.shift();
  sorpresa = { tipo, hasta: jugado + DURA_SORPRESA };
  avisar(SORPRESAS[tipo], 1700);
  cartel.textContent = SORPRESAS[tipo];
  ctx.sonido('go', { velocidad: 1.4 });
  if (tipo === 'hielo') campo.helar(true);
  if (tipo === 'mini') cambiarRadio(balones[0], RADIO_BALON * 0.45);
  if (tipo === 'globo') balones[0].cuerpo.setGravityScale(0.18, true);
  if (tipo === 'dos') {
    const balon = crearBalon();
    ponerBalon(balon, 0, balones[0].cuerpo.translation().z > 0 ? -4 : 4);
  }
}

function quitarSorpresa() {
  if (!sorpresa) return;
  sorpresa = null;
  if (fase !== 'gol') cartel.textContent = '';
  campo.helar(false);
  while (balones.length > 1) quitarBalon(balones[1]);
  cambiarRadio(balones[0], RADIO_BALON);
  balones[0].cuerpo.setGravityScale(1, true);
}


// =============================================================
//  JUGADORES: correr, empujar y chutar
// =============================================================

// Los muñecos de quien está conectado
const enCampo = () => [...munecos.values()].filter((m) => !m.fuera);

function mover(m) {
  m.descanso = Math.max(0, m.descanso - PASO);
  m.empujon = Math.max(0, m.empujon - PASO);
  m.aturdido = Math.max(0, m.aturdido - PASO);

  const v = m.cuerpo.linvel();
  const quieto = fase === 'saque' || fase === 'final' || m.aturdido > 0;
  const quiere = quieto ? { x: 0, z: 0 } : direccion(m.jugador.id);
  if (quiere.x || quiere.z) {
    const n = Math.hypot(quiere.x, quiere.z);
    m.frente = { x: quiere.x / n, z: quiere.z / n };
  }
  if (m.empujon > 0) return golpear(m); // durante el empujón no se frena ni se gira

  // Acercamos la velocidad que lleva a la que quiere, poco a poco
  const cuantos = (equipo) => enCampo().filter((otro) => otro.equipo === equipo).length;
  const menos = Math.max(0, cuantos(rivalDe(m.equipo)) - cuantos(m.equipo));
  const tope = VELOCIDAD * (1 + VENTAJA_MENOS * menos);
  const hielo = sorpresa?.tipo === 'hielo';
  const cambio = (m.aturdido > 0 ? 12 : hielo ? ACELERACION_HIELO : ACELERACION) * PASO;
  let dx = quiere.x * tope - v.x;
  let dz = quiere.z * tope - v.z;
  const n = Math.hypot(dx, dz);
  if (n > cambio) { dx *= cambio / n; dz *= cambio / n; }
  m.cuerpo.setLinvel({ x: v.x + dx, y: v.y, z: v.z + dz }, true);
}

// Pasa el joystick a una dirección del campo (cambia si la pantalla está en vertical)
function direccion(id) {
  const { x, y } = mandos[id];
  return girado ? { x: y, z: -x } : { x, z: y };
}

// Botón: un acelerón hacia delante. Mientras dura, golpear() mira a quién da.
function empujar(m) {
  if (fase !== 'jugando' || m.descanso > 0 || m.aturdido > 0) return;
  m.descanso = DESCANSO;
  m.empujon = DURA_EMPUJON;
  m.golpeados = new Set(); // para no dar dos veces a lo mismo en un empujón
  m.cuerpo.setLinvel({ x: m.frente.x * EMPUJON, y: m.cuerpo.linvel().y, z: m.frente.z * EMPUJON }, true);
  golpear(m);
}

function golpear(m) {
  const yo = m.cuerpo.translation();
  // Balones: salen disparados entre hacia donde miro y hacia donde están
  for (const balon of balones) {
    if (m.golpeados.has(balon)) continue;
    const d = haciaDonde(yo, balon.cuerpo.translation());
    if (d.lejos > balon.radio + RADIO_JUGADOR + 0.7 || d.x * m.frente.x + d.z * m.frente.z < 0.1) continue;
    m.golpeados.add(balon);
    const x = d.x * 0.45 + m.frente.x * 0.55;
    const z = d.z * 0.45 + m.frente.z * 0.55;
    const n = Math.hypot(x, z) || 1;
    balon.cuerpo.setLinvel({ x: (x / n) * CHUTE, y: 3.5, z: (z / n) * CHUTE }, true);
    apuntarToque(balon, m);
    m.empujon = 0; // ya ha chutado: no se lleva el balón por delante
    ctx.sonido('tic', { velocidad: 0.6, volumen: 0.8 });
  }
  // Rivales: al suelo
  for (const otro of enCampo()) {
    if (otro.equipo === m.equipo || otro.aturdido > 0 || m.golpeados.has(otro)) continue;
    const d = haciaDonde(yo, otro.cuerpo.translation());
    if (d.lejos > RADIO_JUGADOR * 2 + 0.45 || d.x * m.frente.x + d.z * m.frente.z < 0.3) continue;
    m.golpeados.add(otro);
    otro.aturdido = ATURDIDO;
    otro.empujon = 0;
    otro.cuerpo.setLinvel({ x: d.x * 9, y: 4, z: d.z * 9 }, true);
    ctx.sonido('tic', { velocidad: 1.6 });
  }
}

function haciaDonde(a, b) {
  const x = b.x - a.x;
  const z = b.z - a.z;
  const lejos = Math.hypot(x, z) || 0.001;
  return { x: x / lejos, z: z / lejos, lejos };
}


// =============================================================
//  BALONES
// =============================================================

function mirarBalones() {
  for (const balon of balones) {
    const p = balon.cuerpo.translation();
    // Red de seguridad: si algún día se escapa, vuelve al centro
    if (p.y < -3 || p.y > 20 || !Number.isFinite(p.x)) { ponerBalon(balon, 0, 0); continue; }

    // Quién lo toca (para saber de quién es el gol)
    for (const m of enCampo()) {
      const j = m.cuerpo.translation();
      if (Math.hypot(j.x - p.x, j.y - p.y, j.z - p.z) < balon.radio + RADIO_JUGADOR + 0.2) apuntarToque(balon, m);
    }
    if (fase !== 'jugando') continue;

    // ¿Gol? El centro del balón ha pasado la línea
    if (Math.abs(p.x) > CAMPO.largo / 2 + 0.5) {
      // Entra en la portería de un lado → marca el equipo del otro
      gol(balon, equipos.find((e) => e.lado !== Math.sign(p.x)));
      return;
    }

    // Pegado a una valla: la valla lo empuja un poco hacia dentro, para que
    // no se quede ahí con todo el mundo apretando
    const v = balon.cuerpo.linvel();
    const borde = balon.radio + 0.5;
    const enBanda = Math.abs(p.z) > CAMPO.ancho / 2 - borde;
    const enFondo = Math.abs(p.x) > CAMPO.largo / 2 - borde && Math.abs(p.z) > CAMPO.porteria / 2;
    const enEsquina = Math.abs(p.x) + Math.abs(p.z) > (CAMPO.largo + CAMPO.ancho) / 2 - CAMPO.esquina - borde * 1.4;
    if (enBanda || enFondo || enEsquina) {
      const fuerza = EMPUJE_VALLA * PASO;
      balon.cuerpo.applyImpulse({
        x: enFondo || enEsquina ? -Math.sign(p.x) * fuerza : 0,
        y: 0,
        z: enBanda || enEsquina ? -Math.sign(p.z) * fuerza : 0,
      }, true);
    }

    // Si aun así se atasca, salta hacia el centro
    const lento = Math.hypot(v.x, v.y, v.z) < 2;
    balon.quieto = lento && (enBanda || enFondo || enEsquina) ? balon.quieto + PASO : 0;
    if (balon.quieto > 1.8) {
      balon.quieto = 0;
      const n = Math.hypot(p.x, p.z) || 1;
      balon.cuerpo.setLinvel({ x: (-p.x / n) * 9, y: 9, z: (-p.z / n) * 9 }, true);
      avisar('🆓 ¡Balón suelto!', 800);
    }
  }
}

function apuntarToque(balon, m) {
  balon.toques[m.equipo.id] = { quien: m, cuando: jugado };
}

function crearBalon() {
  const cuerpo = mundo.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setLinearDamping(0.75).setAngularDamping(0.5).setCcdEnabled(true));
  const forma = mundo.createCollider(RAPIER.ColliderDesc.ball(RADIO_BALON)
    .setRestitution(0.75).setFriction(0.6).setMass(0.9)
    .setCollisionGroups(grupos(BALON, PARED | JUGADOR | BALON)), cuerpo);
  const malla = new THREE.Mesh(
    guardar(new THREE.SphereGeometry(1, 40, 28)),
    guardar(new THREE.MeshStandardMaterial({ map: texturasBalon[SITIOS[sitio].balon], roughness: 0.5 })));
  malla.castShadow = true;
  malla.add(contorno(malla.geometry, 1.045));
  escena.add(malla);
  const balon = { cuerpo, forma, malla, radio: RADIO_BALON, toques: {}, quieto: 0 };
  balones.push(balon);
  return balon;
}

function ponerBalon(balon, x, z) {
  balon.cuerpo.setTranslation({ x, y: 4, z }, true); // cae desde arriba
  balon.cuerpo.setLinvel({ x: 0, y: 0, z: 0 }, true);
  balon.cuerpo.setAngvel({ x: 0, y: 0, z: 0 }, true);
  balon.toques = {};
  balon.quieto = 0;
}

function cambiarRadio(balon, radio) {
  balon.radio = radio;
  balon.forma.setRadius(radio);
  balon.forma.setMass(0.9);
}

function quitarBalon(balon) {
  balones = balones.filter((b) => b !== balon);
  mundo.removeRigidBody(balon.cuerpo);
  escena.remove(balon.malla);
}


// =============================================================
//  FÍSICAS DEL CAMPO (paredes invisibles, altas para que no salga nada)
// =============================================================
function crearMundo() {
  mundo = new RAPIER.World({ x: 0, y: -18, z: 0 });
  mundo.timestep = PASO;
  const { largo, ancho, esquina, porteria, altoPorteria, fondoPorteria } = CAMPO;
  const X = largo / 2;
  const Z = ancho / 2;
  const ALTO = 12;
  const G = 1; // grosor (la mitad)

  // Caja fija. Las medidas son la MITAD de cada lado, como las pide Rapier.
  const bloque = (x, y, z, mx, my, mz, giro = 0, quien = grupos(PARED, 0xffff)) => {
    mundo.createCollider(RAPIER.ColliderDesc.cuboid(mx, my, mz)
      .setTranslation(x, y, z)
      .setRotation({ x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) })
      .setRestitution(0.6).setFriction(0.2).setCollisionGroups(quien));
  };

  bloque(0, -1, 0, X + 8, 1, Z + 8);                                  // suelo
  bloque(0, ALTO + 1, 0, X + 8, 1, Z + 8);                            // techo
  const trozo = (Z - porteria / 2) / 2;                               // valla junto a cada portería
  for (const s of [-1, 1]) {
    bloque(0, ALTO / 2, s * (Z + G), X + 6, ALTO / 2, G);             // bandas
    const y = (ALTO + altoPorteria) / 2;
    bloque(s * (X + 2), y, 0, 2, (ALTO - altoPorteria) / 2, porteria / 2);            // encima de la portería
    bloque(s * (X + fondoPorteria + G), altoPorteria / 2, 0, G, altoPorteria / 2, porteria / 2 + 1); // fondo de la red
    // Los jugadores no pueden meterse dentro de la portería (el balón sí)
    bloque(s * (X + G), ALTO / 2, 0, G, ALTO / 2, Z, 0, grupos(BARRERA, JUGADOR));
    for (const t of [-1, 1]) {
      bloque(s * (X + 2.5), ALTO / 2, t * (porteria / 2 + trozo), 2.5, ALTO / 2, trozo);
      // Esquina en diagonal: su cara queda justo donde está la valla
      const c = esquina / 2;
      const fuera = G * Math.SQRT1_2;
      bloque(s * (X - c + fuera), ALTO / 2, t * (Z - c + fuera), esquina, ALTO / 2, G, s * t * Math.PI / 4);
    }
  }
}


// =============================================================
//  DIBUJO
// =============================================================
function crearEscena() {
  caja = document.createElement('div');
  caja.className = 'fg-caja';
  // Solo estructura fija; los textos se ponen con textContent
  caja.innerHTML = `
    <style>
      .fg-caja {position:absolute; inset:0; overflow:hidden}
      .fg-caja > canvas {display:block}
      .fg-nombres {position:absolute !important; inset:0; pointer-events:none}
      .fg-nombre {padding:.1vh .9vh; font:900 min(2.1vh,2.6vw) Nunito,sans-serif; color:#fff; white-space:nowrap;
        border:.25vh solid var(--tinta); border-radius:99vh}
      .fg-aviso {position:absolute; left:50%; top:24%; transform:translate(-50%,-50%); width:94vw; text-align:center;
        font:400 min(9vh,8vw)/1.1 var(--titulo); color:#fff; pointer-events:none; text-wrap:balance;
        -webkit-text-stroke:.13em var(--tinta); paint-order:stroke fill; text-shadow:0 .08em 0 var(--tinta)}
      .fg-aviso.fg-sale {animation:fg-sale .35s cubic-bezier(.3,1.6,.6,1)}
      @keyframes fg-sale {from {transform:translate(-50%,-50%) scale(.3); opacity:0}}
      .fg-cartel {position:absolute; left:50%; bottom:3vh; transform:translateX(-50%); padding:.7vh 2.6vh; white-space:nowrap;
        font:400 min(3.6vh,4.6vw) var(--titulo); color:var(--tinta); background:var(--sol);
        border:var(--borde); border-radius:99vh; box-shadow:0 .6vh 0 var(--tinta)}
      .fg-cartel:empty {display:none}
    </style>
    <div class="fg-aviso"></div><div class="fg-cartel"></div>`;
  ctx.contenedor.append(caja);
  aviso = caja.querySelector('.fg-aviso');
  cartel = caja.querySelector('.fg-cartel');

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); // alpha: se ve el cielo del CSS
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  rendererNombres = new CSS2DRenderer();
  rendererNombres.domElement.className = 'fg-nombres';
  aviso.before(renderer.domElement, rendererNombres.domElement);

  escena = new THREE.Scene();
  for (const [nombre, canvas] of [['futbol', pintarBalon()], ['playa', pintarBalonPlaya()]]) {
    texturasBalon[nombre] = guardar(new THREE.CanvasTexture(canvas));
    texturasBalon[nombre].colorSpace = THREE.SRGBColorSpace;
  }
  // Un sitio al azar (estadio, noche, playa o salón), que no sea el del último partido
  const otros = Object.keys(SITIOS).filter((nombre) => nombre !== sitio);
  sitio = otros[Math.floor(Math.random() * otros.length)];
  caja.style.background = SITIOS[sitio].cielo;
  campo = crearCampo(escena, equipos.map((e) => e.color), sitio);
  camara = new THREE.PerspectiveCamera(34, 1, 1, 300);
  redimensionar();
}

// Borde oscuro de dibujo animado: la misma forma, un poco más grande y vista por dentro
function contorno(geometria, escala) {
  const borde = new THREE.Mesh(geometria, guardar(new THREE.MeshBasicMaterial({ color: '#152f59', side: THREE.BackSide })));
  borde.scale.setScalar(escala);
  return borde;
}

// Muñeco: cuerpo del color del equipo, pies y su avatar de cabeza
function crearMuneco(jugador, equipo) {
  const cuerpo = mundo.createRigidBody(RAPIER.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true));
  mundo.createCollider(RAPIER.ColliderDesc.capsule(MEDIO_ALTO, RADIO_JUGADOR)
    .setRestitution(0).setFriction(0).setMass(1)
    .setCollisionGroups(grupos(JUGADOR, PARED | JUGADOR | BALON | BARRERA)), cuerpo);

  const grupo = new THREE.Group(); // se mueve; no gira
  const figura = new THREE.Group(); // gira hacia donde corre y se cae al suelo
  figura.scale.setScalar(TAMANO_MUNECO);
  grupo.add(figura);

  // Cuerpo con la camiseta del equipo y su número
  const camiseta = guardar(new THREE.CanvasTexture(pintarCamiseta(equipo.color, munecos.size + 1)));
  camiseta.colorSpace = THREE.SRGBColorSpace;
  camiseta.wrapS = THREE.RepeatWrapping;
  camiseta.offset.x = 0.25; // para que los números queden en el pecho y en la espalda
  const tronco = new THREE.Mesh(
    guardar(new THREE.CapsuleGeometry(0.52, 0.35, 6, 24)),
    guardar(new THREE.MeshStandardMaterial({ map: camiseta, roughness: 0.7 })));
  tronco.position.y = -0.12;
  tronco.castShadow = true;
  tronco.add(contorno(tronco.geometry, 1.09));
  figura.add(tronco);

  // Brazos: cada uno cuelga de un punto en el hombro, que es el que gira
  const geoBrazo = guardar(new THREE.CapsuleGeometry(0.15, 0.34, 4, 10));
  const matBrazo = guardar(new THREE.MeshStandardMaterial({ color: equipo.color, roughness: 0.7 }));
  const geoMano = guardar(new THREE.SphereGeometry(0.19, 12, 8));
  const matMano = guardar(new THREE.MeshStandardMaterial({ color: '#ffe0bd', roughness: 0.7 }));
  const brazos = [-1, 1].map((lado) => {
    const hombro = new THREE.Group();
    hombro.position.set(0, 0.16, lado * 0.55);
    hombro.rotation.order = 'ZXY';
    const brazo = new THREE.Mesh(geoBrazo, matBrazo);
    brazo.position.y = -0.24;
    brazo.castShadow = true;
    brazo.add(contorno(geoBrazo, 1.25));
    const mano = new THREE.Mesh(geoMano, matMano);
    mano.position.y = -0.55;
    hombro.add(brazo, mano);
    figura.add(hombro);
    return hombro;
  });

  const geoPie = guardar(new THREE.SphereGeometry(0.24, 12, 8));
  const matPie = guardar(new THREE.MeshStandardMaterial({ color: '#152f59' }));
  const pies = [-1, 1].map((lado) => {
    const pie = new THREE.Mesh(geoPie, matPie);
    pie.scale.set(1.5, 0.8, 1);
    pie.position.set(0, -ALTURA_JUGADOR + 0.2, lado * 0.27);
    pie.castShadow = true;
    figura.add(pie);
    return pie;
  });

  // La cabeza es una chapa redonda con el avatar que siempre mira a la cámara
  const cabeza = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: chapa(jugador.avatar, equipo.color) })));
  cabeza.scale.setScalar(1.55);
  cabeza.position.y = 1.42;
  figura.add(cabeza);

  const etiqueta = document.createElement('div');
  etiqueta.className = 'fg-nombre';
  etiqueta.textContent = jugador.nombre; // textContent: nunca innerHTML con nombres
  etiqueta.style.background = equipo.color;
  const nombre = new CSS2DObject(etiqueta);
  nombre.position.y = 3.35;
  grupo.add(nombre);

  escena.add(grupo);
  munecos.set(jugador.id, {
    jugador, equipo, cuerpo, grupo, figura, pies, brazos, etiqueta,
    frente: { x: -equipo.lado, z: 0 }, descanso: 0, empujon: 0, aturdido: 0, golpeados: new Set(), carrera: 0, fuera: false,
  });
  mandos[jugador.id] = { x: 0, y: 0 };
}

// Camiseta: color del equipo, número por delante y por detrás, y pantalón blanco
function pintarCamiseta(color, numero) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 176, 512, 80);
  g.font = '110px "Lilita One", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const x of [128, 384]) g.fillText(numero, x, 118);
  return canvas;
}

function chapa(avatar, color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const textura = guardar(new THREE.CanvasTexture(canvas));
  textura.colorSpace = THREE.SRGBColorSpace;
  const circulo = (radio, relleno) => {
    g.beginPath();
    g.arc(128, 128, radio, 0, Math.PI * 2);
    g.fillStyle = relleno;
    g.fill();
  };
  circulo(126, '#152f59');
  circulo(115, color);
  circulo(98, '#ffffff');
  const imagen = new Image();
  imagen.onload = () => {
    g.save();
    g.beginPath();
    g.arc(128, 128, 98, 0, Math.PI * 2);
    g.clip();
    g.drawImage(imagen, 30, 30, 196, 196);
    g.restore();
    textura.needsUpdate = true;
  };
  imagen.src = avatar;
  return textura;
}

function dibujar(dt) {
  tiempo += dt;
  campo.animar(tiempo, fase === 'gol' || (fase === 'final' && !!ganador));
  for (const m of munecos.values()) {
    const p = m.cuerpo.translation();
    const v = m.cuerpo.linvel();
    m.grupo.position.set(p.x, p.y, p.z);
    const contento = celebra === m.equipo && m.aturdido === 0;
    const triste = celebra && celebra !== m.equipo;
    // Girar poco a poco hacia donde mira (por el camino más corto). Si celebra, mira a la cámara.
    const angulo = contento ? (girado ? 0 : -Math.PI / 2) : Math.atan2(-m.frente.z, m.frente.x);
    const falta = Math.atan2(Math.sin(angulo - m.figura.rotation.y), Math.cos(angulo - m.figura.rotation.y));
    m.figura.rotation.y += falta * Math.min(1, dt * 14);
    // Tumbado si está aturdido; inclinado si va empujando; cabizbajo si le han marcado
    const caida = m.aturdido > 0.2 ? 1.35 : m.empujon > 0 ? -0.45 : triste ? -0.3 : 0;
    m.figura.rotation.z += (caida - m.figura.rotation.z) * Math.min(1, dt * 14);
    const salto = contento ? Math.abs(Math.sin(tiempo * 8 + m.jugador.indiceColor)) * 0.9 : 0;
    m.figura.position.y = ALTURA_JUGADOR * (TAMANO_MUNECO - 1) + salto - 0.35 * Math.max(0, m.figura.rotation.z);
    // Piernas y brazos se mueven más rápido cuanto más corre
    const rapidez = Math.hypot(v.x, v.z);
    m.carrera += rapidez * dt * 2.4;
    m.pies.forEach((pie, i) => {
      const paso = Math.sin(m.carrera + i * Math.PI) * Math.min(1, rapidez / 4);
      pie.position.x = paso * 0.42;
      pie.position.y = -ALTURA_JUGADOR + 0.2 + Math.max(0, paso) * 0.16;
      // Brazos: arriba si celebra; hacia delante si empuja; si no, al revés que las piernas
      const brazo = contento ? 2.8 + Math.sin(tiempo * 16 + i) * 0.25 : m.empujon > 0 ? 1.5 : -paso * 0.9;
      m.brazos[i].rotation.z += (brazo - m.brazos[i].rotation.z) * Math.min(1, dt * 16);
      // Un poco abiertos; al celebrar, en forma de V
      m.brazos[i].rotation.x = (i ? -1 : 1) * (contento ? -0.75 : 0.45);
    });
  }
  for (const balon of balones) {
    const p = balon.cuerpo.translation();
    const r = balon.cuerpo.rotation();
    balon.malla.position.set(p.x, p.y, p.z);
    balon.malla.quaternion.set(r.x, r.y, r.z, r.w);
    // Cambia de tamaño con suavidad
    const escala = balon.malla.scale.x + (balon.radio - balon.malla.scale.x) * Math.min(1, dt * 12);
    balon.malla.scale.setScalar(escala);
  }
  temblor = Math.max(0, temblor - dt);
  camara.position.copy(posicionCamara);
  camara.position.x += (Math.random() - 0.5) * temblor;
  camara.position.y += (Math.random() - 0.5) * temblor;
  renderer.render(escena, camara);
  rendererNombres.render(escena, camara);
}

// Coloca la cámara para que el campo quepa entero en cualquier pantalla.
// En vertical, la cámara se pone detrás de una portería: así se aprovecha el alto.
function redimensionar() {
  if (!renderer) return;
  const ancho = caja.clientWidth || window.innerWidth;
  const alto = caja.clientHeight || window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(ancho, alto);
  rendererNombres.setSize(ancho, alto);
  girado = ancho < alto;
  camara.aspect = ancho / alto;
  camara.clearViewOffset();

  // Puntos que se tienen que ver siempre: el borde del campo y el fondo de las porterías
  const { largo, ancho: anchoCampo, esquina, porteria, fondoPorteria } = CAMPO;
  const X = largo / 2 + 0.4;
  const Z = anchoCampo / 2 + 0.4;
  const puntos = [];
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      puntos.push(new THREE.Vector3(s * (X - esquina), 0, t * Z), new THREE.Vector3(s * X, 0, t * (Z - esquina)));
      for (const y of [0, 4.6]) puntos.push(new THREE.Vector3(s * (X + fondoPorteria), y, t * porteria / 2));
    }
  }

  const desde = (girado ? new THREE.Vector3(0.62, 1, 0) : new THREE.Vector3(0, 1, 0.62)).normalize();
  let arriba = 1, abajo = -1;
  for (let lejos = 25; lejos < 200; lejos += 0.5) {
    camara.position.copy(desde).multiplyScalar(lejos);
    camara.lookAt(0, 0, 0);
    camara.updateMatrixWorld();
    camara.updateProjectionMatrix();
    const vistos = puntos.map((p) => p.clone().project(camara));
    arriba = Math.max(...vistos.map((p) => p.y));
    abajo = Math.min(...vistos.map((p) => p.y));
    const lados = Math.max(...vistos.map((p) => Math.abs(p.x)));
    if (lados < 0.97 && arriba - abajo < 1.76) break;
  }
  posicionCamara = camara.position.clone();
  // Lo centramos un poco más abajo: arriba está la barra con el marcador
  const centro = (arriba + abajo) / 2 + 0.07;
  camara.setViewOffset(ancho, alto, 0, (-centro * alto) / 2, ancho, alto);
}

// Dónde queda en la pantalla un punto del campo (de 0 a 1), para el confeti
function enPantalla(x, y, z) {
  const p = new THREE.Vector3(x, y, z).project(camara);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
}


// =============================================================
//  TEXTOS
// =============================================================
function pintarMarcador() {
  const [a, b] = equipos;
  ctx.mensaje(`${a.emoji} ${a.goles} – ${b.goles} ${b.emoji}`);
}

// Texto grande en el centro. ms = 0 → se queda hasta el siguiente.
let numeroAviso = 0;
function avisar(texto, ms = 0, color = '#fff') {
  const este = ++numeroAviso;
  aviso.textContent = texto;
  aviso.style.color = color;
  aviso.classList.remove('fg-sale');
  void aviso.offsetWidth; // para que la animación vuelva a empezar
  aviso.classList.add('fg-sale');
  if (ms) ctx.esperar(ms, () => { if (este === numeroAviso) aviso.textContent = ''; });
}

function limitar(valor) {
  const n = Number(valor) || 0;
  return Math.max(-1, Math.min(1, n));
}

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}
