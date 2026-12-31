// =============================================================
//  TELE — main.js
//  Aquí vive TODA la lógica del juego: sala de espera, rondas,
//  minijuegos, puntos y podio. El servidor solo hace de cartero
//  y los móviles solo envían lo que pulsan.
//
//  Fases (solo se ve la <section> de la fase actual):
//    CARGANDO → SALA_ESPERA (⇄ CONFIGURAR) → [EQUIPOS] → INTRO → JUGANDO
//      → RESULTADOS → … → PODIO_FINAL
//  (EQUIPOS solo sale en el modo por equipos)
//
//  Otros archivos de la tele:
//    configuracion.js → opciones de la partida y pantalla ⚙️ Configurar
//    equipos.js       → equipos y cómo repartir jugadores
//    decorado.js      → fondo con movimiento de los menús
//    pantalla-encendida.js → que no salte el salvapantallas mientras se juega
// =============================================================

import { COLORES } from '/comun/colores.js';
import { rutaAvatar } from '/comun/avatares.js';
import { crearDesplegable } from '/comun/desplegable.js';
import { ponerIconos } from '/comun/iconos.js';
import {
  cargarConfig, guardarConfig, infoMinijuego, motivoNoCompatible,
  textoJugadores, textoEquipos, resumenConfig, pintarConfigurador, cambioValido, DURACIONES, notaDuracion,
  todasLasTematicas, tematicasActivas,
} from '/tele/configuracion.js';
import { crearEquipos, equipoDe, moverAEquipo, repartirAlAzar } from '/tele/equipos.js';
import {
  sonar, musica, pararMusica, MUSICA_MENU, MUSICA_JUEGO,
  hayEfectos, alternarSonidos, hayMusica, alternarMusica, alBloquearse,
} from '/tele/sonido.js';
import { confeti, lluviaConfeti, contar } from '/tele/efectos.js';
import { montarDecorado } from '/tele/decorado.js';
import { mantenerEncendida } from '/tele/pantalla-encendida.js';

ponerIconos(); // desde aquí, los emojis salen con nuestros dibujos

// ----------------------------- Ajustes -----------------------------
const MAX_JUGADORES = 8;
const SEGUNDOS_INTRO = 3;        // cuenta atrás desde que el jefe le da a «¡Empezar!»
const MS_BOTON_EMPEZAR = 1200;   // lo que tarda en salirle «¡Empezar!» al jefe (por si pulsa dos veces «Siguiente»)
const MS_BOTON_JEFE = 2500;       // en resultados: lo que tarda en salirle «Siguiente» al jefe (por si aún está aporreando el botón del juego)
const MS_ANTES_DE_MOVER = 1800;  // en resultados: lo que esperan las filas antes de cambiar de puesto

// Pantallas que mandamos a los móviles (ver "Pantallas del móvil" en CLAUDE.md)
const PANTALLA_DENTRO = { tipo: 'espera', emoji: '🎮', texto: '¡Estás dentro! Espera a que empiece la partida.' };
const PANTALLA_MIRA_TELE = { tipo: 'espera', emoji: '👀', texto: '¡Mira la tele!' };

// Claves para guardar cosas en sessionStorage (sobreviven a recargar la página)
const CLAVE_CODIGO = 'tele-codigo';
const CLAVE_TOKEN = 'tele-token';

// Atajo para coger elementos del HTML por su id
const $ = (id) => document.getElementById(id);

montarDecorado($('decorado'));
const contenedor = $('contenedor-minijuego');

// ----------------------------- Estado -----------------------------
let fase = 'CARGANDO';
let codigoSala = null;          // código de la sala actual (null hasta que el servidor responda)

// Jugadores de la sala: id → { id, nombre, color (índice 0-7), avatar (id), conectado, puntos }
const jugadores = new Map();

let minijuegosValidos = [];     // [{ carpeta, modulo, icono }] los que han cargado bien (icono: dirección o null)
let minijuegosRotos = [];       // [{ carpeta, error }] los que han fallado al cargar

// Configuración de la partida (⚙️ Configurar). Se recuerda en este navegador.
let config = cargarConfig();

// Partida en marcha:
// { lista: [{carpeta, modulo}], indice, modoPrueba, modo, finalDoble, beber,
//   equipos: null o [{ id, nombre, emoji, color, ids: Set, puntos }] }
let partida = null;

// Minijuego que se está jugando ahora mismo (null si no hay ninguno):
// { modulo, ctx, listo, terminado, timeouts, intervalos, idsJugadores }
let actual = null;

// Token de la tele: texto aleatorio para que el servidor sepa que somos
// la misma tele si recargamos la página. (No usamos crypto.randomUUID porque
// no funciona en http dentro del WiFi.)
let token = sessionStorage.getItem(CLAVE_TOKEN);
if (!token) {
  token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  sessionStorage.setItem(CLAVE_TOKEN, token);
}

// =============================================================
//  Utilidades pequeñas
// =============================================================

// Devuelve el color hex de un índice de color (o gris si no existe)
function hexDeColor(indice) {
  return COLORES[indice] ? COLORES[indice].hex : '#888888';
}

// Bolita de un jugador: su avatar con un aro de su color (--color).
// avatar = null → solo la bolita de color (para los equipos, que no tienen avatar).
function crearBola(avatar) {
  const bola = document.createElement('span');
  bola.className = 'bola';
  if (avatar !== null) {
    bola.classList.add('con-avatar');
    const imagen = document.createElement('img');
    imagen.alt = '';
    imagen.src = rutaAvatar(avatar);
    bola.append(imagen);
  }
  return bola;
}

// Lista de jugadores conectados
function conectados() {
  return [...jugadores.values()].filter((j) => j.conectado);
}

// Jugadores ordenados de más a menos puntos
function ordenadosPorPuntos() {
  return [...jugadores.values()].sort((a, b) => b.puntos - a.puntos);
}

// Baraja una lista (algoritmo de Fisher-Yates) y devuelve una copia
function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Saca un texto legible de un error cualquiera
function mensajeDeError(error) {
  if (error && error.message) return error.message;
  return String(error);
}

// =============================================================
//  Conexión con el servidor (Socket.IO)
// =============================================================

// Si no se ha podido cargar /socket.io/socket.io.js, "io" no existe
const socket = typeof io === 'function' ? io() : null;

// Manda un mensaje al servidor (si hay conexión creada)
function emitir(evento, datos, alResponder) {
  if (!socket) return;
  if (alResponder) socket.emit(evento, datos, alResponder);
  else socket.emit(evento, datos);
}

// Manda una pantalla a un móvil ("para" = id del jugador o "todos")
function mandarPantalla(para, pantalla) {
  emitir('pantalla', { para, pantalla });
}

if (socket) {
  // 'connect' salta la primera vez y también en cada reconexión
  socket.on('connect', alConectar);
  socket.on('disconnect', () => { $('aviso-conexion').hidden = false; });
  socket.on('jugador-entra', alEntrarJugador);
  socket.on('jugador-sale', alSalirJugador);
  socket.on('jugador-vuelve', alVolverJugador);
  socket.on('input', alRecibirInput);
} else {
  $('texto-cargando').textContent = '😵 No se ha podido conectar con el servidor. ¿Está arrancado (npm start)?';
}

async function alConectar() {
  $('aviso-conexion').hidden = true;
  // Esperamos a que estén cargados los minijuegos antes de enseñar la sala
  await promesaCarga;

  const codigoAnterior = sessionStorage.getItem(CLAVE_CODIGO);
  emitir('crear-sala', { codigoAnterior, token }, (respuesta) => {
    if (!respuesta || !respuesta.codigo) {
      console.error('Respuesta rara de crear-sala:', respuesta);
      mostrarAviso('💥 El servidor no ha podido crear la sala. Mira la consola F12.');
      return;
    }
    alRecibirSala(respuesta);
  });
}

// El servidor nos responde con { codigo, jugadores, abierta }
function alRecibirSala(respuesta) {
  const salaNueva = respuesta.codigo !== codigoSala;
  codigoSala = respuesta.codigo;
  sessionStorage.setItem(CLAVE_CODIGO, codigoSala);
  $('codigo-sala').textContent = codigoSala;
  pintarQr();

  const listaServidor = respuesta.jugadores || [];

  if (salaNueva || fase === 'CARGANDO') {
    // Sala nueva (o acabamos de abrir/recargar la tele): empezamos desde la sala de espera
    if (actual) terminarMinijuego({ sinPuntos: true });
    partida = null;
    jugadores.clear();
    for (const j of listaServidor) {
      jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, avatar: j.avatar, conectado: j.conectado !== false, puntos: 0 });
    }
    irASalaEspera();
    return;
  }

  // Misma sala tras una reconexión: seguimos donde estábamos y
  // sincronizamos la lista de jugadores CONSERVANDO los puntos.
  const vistos = new Set();
  for (const j of listaServidor) {
    vistos.add(j.id);
    const ahoraConectado = j.conectado !== false;
    const antes = jugadores.get(j.id);
    if (antes) {
      const estabaConectado = antes.conectado;
      antes.nombre = j.nombre;
      antes.color = j.color;
      antes.avatar = j.avatar;
      antes.conectado = ahoraConectado;
      if (!estabaConectado && ahoraConectado) avisarMinijuego('alVolverJugador', j.id);
      if (estabaConectado && !ahoraConectado) avisarMinijuego('alDesconectarseJugador', j.id);
    } else {
      jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, avatar: j.avatar, conectado: ahoraConectado, puntos: 0 });
    }
  }
  // Los que ya no están en el servidor, fuera
  for (const [id, j] of [...jugadores]) {
    if (!vistos.has(id)) {
      jugadores.delete(id);
      if (j.conectado) avisarMinijuego('alDesconectarseJugador', id);
    }
  }
  pintarJugadores();
}

// ----------------------- Eventos de jugadores -----------------------

function alEntrarJugador(j) {
  jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, avatar: j.avatar, conectado: true, puntos: 0 });
  // Solo entra gente nueva con la sala abierta (sala de espera).
  // Su pantalla (la del jefe 👑 o la de esperar) la manda pintarJugadores → mandarPantallasSala.
  pantallasSala.delete(j.id);
  sonar('entrar');
  pintarJugadores();
}

function alSalirJugador({ id, eliminado }) {
  const j = jugadores.get(id);
  if (!j) return;
  const estabaConectado = j.conectado;
  if (eliminado) jugadores.delete(id);
  else j.conectado = false;
  if (estabaConectado) avisarMinijuego('alDesconectarseJugador', id);
  pintarJugadores();
}

function alVolverJugador(j) {
  const antes = jugadores.get(j.id);
  if (antes) {
    // Conserva sus puntos
    antes.nombre = j.nombre;
    antes.color = j.color;
    antes.avatar = j.avatar;
    antes.conectado = true;
  } else {
    jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, avatar: j.avatar, conectado: true, puntos: 0 });
  }
  avisarMinijuego('alVolverJugador', j.id);
  // En la sala de espera le recordamos que está dentro
  // (en otras fases el servidor ya le reenvía su última pantalla)
  pantallasSala.delete(j.id);
  pintarJugadores(); // en la sala, esto le vuelve a mandar su pantalla
}

function alRecibirInput({ id, datos }) {
  // En la sala (y en Configurar), solo el jefe 👑 puede mandar: configurar y empezar
  if (fase === 'SALA_ESPERA' || fase === 'CONFIGURAR') {
    if (id === jefeId) ordenDelJefe(datos);
    return;
  }
  // En el podio, el jefe puede volver a la sala desde el móvil
  if (fase === 'PODIO_FINAL') {
    if (id === jefeId && datos?.accion === 'boton') volverASala();
    return;
  }
  // Antes de cada juego, se espera a que el jefe pulse «¡Empezar!»
  if (fase === 'INTRO') {
    if (id === jefeId && jefePuedeEmpezar && datos?.accion === 'boton') empezarCuentaIntro();
    return;
  }
  // Entre juegos, la partida espera a que el jefe pulse «Siguiente»
  if (fase === 'RESULTADOS') {
    if (id !== jefeId || !jefePuedeSeguir || datos?.accion !== 'boton') return;
    if (partida.modoPrueba && datos.indice === 1) volverASala();
    else siguiente();
    return;
  }
  // Mientras se forman los equipos, los botones del móvil sirven para elegir equipo
  if (fase === 'EQUIPOS') {
    alElegirEquipo(id, datos);
    return;
  }
  // Solo pasamos el input al minijuego si ya ha terminado de empezar
  if (fase !== 'JUGANDO' || !actual || !actual.listo || actual.terminado) return;
  llamarSeguro('alRecibirInput', id, datos);
}

// Llama a alDesconectarseJugador / alVolverJugador si el minijuego los tiene
// y si ese jugador está jugando esta ronda
function avisarMinijuego(nombreMetodo, id) {
  if (!actual || !actual.listo || actual.terminado) return;
  if (!actual.idsJugadores.has(id)) return;
  llamarSeguro(nombreMetodo, id);
}

// =============================================================
//  Fases y temporizadores de fase
// =============================================================

// Temporizadores de la tele (intro, resultados…). Se cancelan solos al cambiar de fase.
const temporizadoresFase = new Set();

function faseIntervalo(fn, ms) {
  const id = setInterval(fn, ms);
  temporizadoresFase.add(id);
  return id;
}

function cancelarTemporizadoresFase() {
  // clearInterval y clearTimeout son intercambiables en el navegador
  for (const id of temporizadoresFase) clearInterval(id);
  temporizadoresFase.clear();
}

// Enseña solo la <section> de la fase indicada
function mostrarFase(nueva) {
  cancelarTemporizadoresFase();
  fase = nueva;
  document.body.dataset.fase = nueva;
  for (const seccion of document.querySelectorAll('.fase')) {
    seccion.classList.toggle('activa', seccion.dataset.fase === nueva);
  }
  ponerMusicaDeFondo();
}

// La música de fondo de cada fase: una para los menús y otra, más bajita, mientras se juega
function ponerMusicaDeFondo() {
  const { ruta, volumen } = fase === 'JUGANDO' ? MUSICA_JUEGO : MUSICA_MENU;
  musica(ruta, { volumen });
}

// =============================================================
//  Carga de minijuegos
// =============================================================

async function cargarMinijuegos() {
  // lista.js lo edita todo el grupo: lo cargamos con try/catch por si alguien
  // deja una coma mal puesta, así la tele sigue funcionando y enseña el error.
  let lista = [];
  try {
    const modLista = await import('/minijuegos/lista.js');
    lista = modLista.MINIJUEGOS || [];
  } catch (error) {
    console.error('💥 No se ha podido cargar /minijuegos/lista.js:', error);
    minijuegosRotos.push({ carpeta: 'lista.js', error: mensajeDeError(error) });
  }

  // Importamos todos a la vez. Si uno está roto, los demás siguen.
  const resultados = await Promise.all(lista.map(async ({ carpeta }) => {
    try {
      const mod = await import(`/minijuegos/${carpeta}/index.js`);
      const modulo = mod.default;
      if (!modulo || typeof modulo !== 'object') {
        throw new Error('no tiene "export default { … }"');
      }
      const faltan = ['empezar', 'haTerminado', 'puntos'].filter((n) => typeof modulo[n] !== 'function');
      if (faltan.length > 0) throw new Error('le falta: ' + faltan.join(', '));
      // REGLA: cada minijuego tiene su icono.svg en su carpeta. Si falta, se juega igual,
      // pero ⚙️ Configurar lo enseña con ❓ y un aviso para que alguien lo dibuje.
      const icono = `/minijuegos/${carpeta}/icono.svg`;
      const hayIcono = await fetch(icono, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
      if (!hayIcono) console.warn(`🎨 Al minijuego "${carpeta}" le falta su icono.svg`);
      return { carpeta, modulo, icono: hayIcono ? icono : null };
    } catch (error) {
      console.error(`💥 El minijuego "${carpeta}" no ha cargado:`, error);
      return { carpeta, error: mensajeDeError(error) };
    }
  }));

  minijuegosValidos = resultados.filter((r) => r.modulo);
  minijuegosRotos.push(...resultados.filter((r) => !r.modulo));
  pintarModoPruebas();
}

const promesaCarga = cargarMinijuegos();

// Minijuegos que entrarían en una partida ahora mismo:
// activados en el configurador y que encajan con los jugadores conectados y el modo.
function minijuegosJugables() {
  const n = conectados().length;
  return minijuegosValidos.filter((m) =>
    !config.desactivados.includes(m.carpeta) && !motivoNoCompatible(m.modulo, n, config));
}

// Mínimo de jugadores para poder empezar
function minimoJugadores() {
  return config.modo === 'equipos' ? Math.max(2, config.numEquipos) : 2;
}

// =============================================================
//  SALA DE ESPERA
// =============================================================

function irASalaEspera() {
  mostrarFase('SALA_ESPERA');
  emitir('estado-sala', { abierta: true });
  pantallasSala.clear(); // así pintarJugadores le manda a cada uno su pantalla de la sala
  pintarJugadores();
}

// Vuelve a la sala desde cualquier sitio (cancela lo que se esté jugando, sin puntos)
function volverASala() {
  if (actual) terminarMinijuego({ sinPuntos: true });
  partida = null;
  irASalaEspera();
}

// Guardamos el <li> de cada jugador para no recrearlo (así la animación
// de entrada solo sale cuando entra alguien nuevo)
const elementosJugador = new Map();

function pintarJugadores() {
  // Con gente dentro (o con la partida a medias), que no salte el salvapantallas
  mantenerEncendida(conectados().length > 0 || partida !== null);

  const lista = $('lista-jugadores');

  // Quitar los que ya no están
  for (const [id, li] of elementosJugador) {
    if (!jugadores.has(id)) {
      li.remove();
      elementosJugador.delete(id);
    }
  }

  // Añadir o actualizar el resto
  for (const j of jugadores.values()) {
    let li = elementosJugador.get(j.id);
    if (!li) {
      li = document.createElement('li');
      li.className = 'jugador';
      const nombre = document.createElement('span');
      nombre.className = 'nombre';
      const corona = document.createElement('span');
      corona.className = 'corona';
      corona.textContent = '👑';
      corona.title = 'Jefe: configura y empieza desde el móvil';
      li.append(crearBola(j.avatar ?? ''), nombre, corona);
      lista.appendChild(li);
      elementosJugador.set(j.id, li);
    }
    li.querySelector('.nombre').textContent = j.nombre; // textContent: nunca innerHTML con nombres
    li.querySelector('.bola img').src = rutaAvatar(j.avatar); // por si ha cambiado de avatar al volver
    li.style.setProperty('--color', hexDeColor(j.color));
    li.classList.toggle('desconectado', !j.conectado);
  }

  actualizarJefe();
  for (const [id, li] of elementosJugador) li.querySelector('.corona').hidden = id !== jefeId;

  $('contador-jugadores').textContent = `${jugadores.size}/${MAX_JUGADORES}`;
  $('sala-vacia').hidden = jugadores.size > 0;
  actualizarBotonesSala();
  // Si estamos en otras pantallas que dependen de los jugadores, también se repintan
  if (fase === 'CONFIGURAR') pintarPantallaConfigurar();
  if (fase === 'EQUIPOS') pintarEquipos();
  if (fase === 'INTRO') mandarPantallasIntro();
  if (fase === 'RESULTADOS') mandarPantallasResultados(); // si se ha ido el jefe, el botón pasa al siguiente
}

function actualizarBotonesSala() {
  const n = conectados().length;
  const hayJuegos = minijuegosValidos.length > 0;
  const jugables = minijuegosJugables();
  const minimo = minimoJugadores();

  $('boton-empezar').disabled = !(n >= minimo && jugables.length > 0);
  $('boton-probar').disabled = !(n >= 1 && hayJuegos);

  let pista = '';
  if (!hayJuegos) pista = '⚠️ No hay ningún minijuego que funcione (mira "Modo pruebas")';
  else if (n < minimo) {
    pista = config.modo === 'equipos'
      ? `Hacen falta al menos ${minimo} jugadores para jugar con ${config.numEquipos} equipos`
      : `Hacen falta al menos ${minimo} jugadores para empezar`;
  } else if (jugables.length === 0) {
    pista = `⚠️ Ningún minijuego elegido se puede jugar con ${n} jugadores en este modo. Mira ⚙️ Configurar partida`;
  }
  $('pista-empezar').textContent = pista;
  $('resumen-config').textContent = textoResumen();
  mandarPantallasSala(); // el móvil del jefe enseña lo mismo
}

// =============================================================
//  JEFE 👑
//  El primero que entró en la sala (si se va, el siguiente). Desde su
//  móvil (mando "sala") puede configurar la partida y empezarla, y luego
//  pulsar «¡Listos!» al hacer equipos, «Siguiente juego» entre juegos y
//  «Volver a la sala» en el podio.
//  Así se puede jugar sin tocar el ordenador de la tele.
// =============================================================
let jefeId = null;
const pantallasSala = new Map(); // id → última pantalla de sala mandada (en texto), para no repetirla

function actualizarJefe() {
  const jefe = jugadores.get(jefeId);
  if (!jefe || !jefe.conectado) jefeId = conectados()[0]?.id ?? null;
}

// Lo que ve cada móvil en la sala de espera
function pantallaSala(id) {
  if (id === jefeId) return { tipo: 'sala', ...estadoParaJefe() };
  const jefe = jugadores.get(jefeId);
  return jefe
    ? { tipo: 'espera', emoji: '🎮', texto: `¡Estás dentro! 👑 ${jefe.nombre} configura y empieza la partida.` }
    : PANTALLA_DENTRO;
}

// Todo lo que necesita el móvil del jefe para pintar la configuración
function estadoParaJefe() {
  const n = conectados().length;
  return {
    config: { ...config },
    duraciones: DURACIONES,
    notaDuracion: notaDuracion(config, n > 0
      ? minijuegosJugables().length
      : minijuegosValidos.filter((m) => !config.desactivados.includes(m.carpeta)).length),
    tematicas: todasLasTematicas(minijuegosValidos),
    puedeEmpezar: !$('boton-empezar').disabled,
    pista: $('pista-empezar').textContent,
    resumen: textoResumen(),
    minijuegos: minijuegosValidos.map(({ carpeta, modulo, icono }) => ({
      carpeta,
      nombre: modulo.nombre || carpeta,
      icono,
      activo: !config.desactivados.includes(carpeta),
      motivo: n > 0 ? motivoNoCompatible(modulo, n, config) : null,
    })),
  };
}

// Manda a cada móvil su pantalla de la sala (solo si ha cambiado)
function mandarPantallasSala() {
  if (fase !== 'SALA_ESPERA' && fase !== 'CONFIGURAR') return;
  for (const j of conectados()) {
    const pantalla = pantallaSala(j.id);
    const texto = JSON.stringify(pantalla);
    if (pantallasSala.get(j.id) === texto) continue;
    pantallasSala.set(j.id, texto);
    mandarPantalla(j.id, pantalla);
  }
}

// Lo que manda el móvil del jefe en la sala
function ordenDelJefe(datos) {
  if (!datos || typeof datos !== 'object') return;
  if (datos.accion === 'config') {
    const cambios = cambioValido(datos.cambios, minijuegosValidos.map((m) => m.carpeta), todasLasTematicas(minijuegosValidos));
    if (Object.keys(cambios).length === 0) return;
    config = { ...config, ...cambios };
    guardarConfig(config);
    if (fase === 'CONFIGURAR') pintarPantallaConfigurar();
    actualizarBotonesSala(); // repinta la sala y le devuelve al jefe la configuración nueva
  } else if (datos.accion === 'empezar') {
    if (!$('boton-empezar').disabled) empezarPartida(false);
  }
}

function textoResumen() {
  const activados = minijuegosValidos.filter((m) => !config.desactivados.includes(m.carpeta)).length;
  return resumenConfig(config, minijuegosJugables().length, conectados().length, activados);
}

// ----------------------- CONFIGURAR PARTIDA -----------------------

function irAConfigurar() {
  mostrarFase('CONFIGURAR');
  pintarPantallaConfigurar();
}

function pintarPantallaConfigurar() {
  pintarConfigurador($('configurador'), {
    minijuegos: minijuegosValidos,
    numJugadores: conectados().length,
    config,
    alCambiar: (nueva) => {
      config = nueva;
      guardarConfig(config);
      pintarPantallaConfigurar();
      actualizarBotonesSala();
    },
  });
  const n = conectados().length;
  $('resumen-config-configurar').textContent = n > 0 ? `Con ${n} jugadores:  ${textoResumen()}` : textoResumen();
}

$('boton-configurar').addEventListener('click', irAConfigurar);
$('boton-config-listo').addEventListener('click', () => {
  mostrarFase('SALA_ESPERA');
  pintarJugadores();
});

// Desplegable del modo pruebas (con el estilo del juego, en vez de <select>)
const desplegableMinijuego = crearDesplegable($('select-minijuego'), { nombre: 'Minijuego para probar' });

function pintarModoPruebas() {
  // Desplegable con los minijuegos que han cargado bien (con su icono)
  const opciones = minijuegosValidos.map(({ carpeta, modulo, icono }) => ({
    valor: carpeta,
    texto: modulo.nombre || carpeta,
    icono: icono || undefined,
    extra: icono ? '' : '❓',
  }));
  const anterior = desplegableMinijuego.valor;
  desplegableMinijuego.poner(opciones, opciones.some((o) => o.valor === anterior) ? anterior : undefined);

  // Lista de los que han fallado, con su error
  const rotos = $('lista-rotos');
  rotos.replaceChildren();
  for (const { carpeta, error } of minijuegosRotos) {
    const li = document.createElement('li');
    const nombre = document.createElement('strong');
    nombre.textContent = carpeta + ': ';
    const texto = document.createElement('span');
    texto.textContent = error;
    li.append(nombre, texto);
    rotos.appendChild(li);
  }
  $('titulo-rotos').hidden = minijuegosRotos.length === 0;
  // Si algo ha fallado, abrimos el modo pruebas para que se vea
  if (minijuegosRotos.length > 0) $('modo-pruebas').open = true;

  actualizarBotonesSala();
}

// Dirección para entrar desde el móvil
async function pintarUrls() {
  const lista = $('lista-urls');
  let urls = [];
  // Si la tele NO se ha abierto desde "localhost" (por ejemplo desde un servidor de
  // internet como https://nuestrojuego.com/tele, o desde la IP del WiFi), los móviles
  // tienen que entrar en esa misma dirección.
  const esLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!esLocal) {
    urls = [location.origin];
  } else {
    // Abierta en "localhost": preguntamos al servidor la IP del PC en el WiFi de casa.
    try {
      const respuesta = await fetch('/api/info');
      const info = await respuesta.json();
      const puerto = info.puerto;
      const ips = info.ips || [];
      urls = ips.length > 0
        ? ips.map((ip) => `http://${ip}:${puerto}`)
        : [`http://localhost:${puerto}`];
    } catch (error) {
      console.error('No se ha podido leer /api/info:', error);
      urls = [location.origin];
    }
  }
  lista.replaceChildren();
  for (const url of urls) {
    const li = document.createElement('li');
    li.textContent = url;
    lista.appendChild(li);
  }
  urlEntrada = urls[0] || location.origin;
  pintarQr();
}
let urlEntrada = null;
pintarUrls();

// Versión del servidor arriba a la izquierda: "v·a1b2c3 · 21/12 23:40" (huella del código y
// cuándo arrancó). Si en tu PC con main sale el mismo número, el servidor ya está al día.
async function pintarVersion() {
  try {
    const { version, arrancado } = await (await fetch('/api/info')).json();
    if (!version) return;
    const fecha = new Date(arrancado);
    const cuando = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) + ' '
      + fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    $('version').textContent = `v·${version} · ${cuando}`;
    $('version').title = 'Versión del servidor (huella del código) y cuándo arrancó';
  } catch { /* sin versión no pasa nada */ }
}
pintarVersion();

// QR que lleva al móvil a la página de entrar con el código de sala ya puesto
// (la librería está en node_modules y la sirve el servidor: funciona sin internet)
async function pintarQr() {
  const caja = $('qr-sala');
  if (!urlEntrada || !codigoSala) return;
  const direccion = `${urlEntrada}/?sala=${codigoSala}`;
  try {
    const { default: qrcode } = await import('qrcode-generator');
    const qr = qrcode(0, 'M'); // 0 = tamaño automático, 'M' = corrección de errores media
    qr.addData(direccion);
    qr.make();
    const img = document.createElement('img');
    img.src = qr.createDataURL(8, 2);
    img.alt = `QR para entrar: ${direccion}`;
    caja.replaceChildren(img);
    caja.hidden = false;
  } catch (error) {
    console.error('No se ha podido crear el QR:', error);
    caja.hidden = true; // sin QR se puede entrar igual escribiendo la dirección
  }
}

// Botones de la sala
$('boton-empezar').addEventListener('click', () => empezarPartida(false));

$('boton-probar').addEventListener('click', () => {
  const carpeta = desplegableMinijuego.valor;
  if (carpeta) empezarPartida(true, carpeta);
});

$('boton-pantalla-completa').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch((e) => console.warn('Pantalla completa no disponible:', e));
});
document.addEventListener('fullscreenchange', () => {
  $('boton-pantalla-completa').textContent = document.fullscreenElement ? '⛶ Salir de pantalla completa' : '⛶ Pantalla completa';
});

// =============================================================
//  PARTIDA
// =============================================================

// Los juegos de la partida, uno por ronda. Si hay menos juegos que rondas, se vuelven
// a sortear hasta completarlas: solo con el Quiz y una partida rápida, salen 4 Quiz.
function sortearJuegos(jugables, rondas) {
  const lista = barajar(jugables);
  while (lista.length < rondas) {
    const vuelta = barajar(jugables);
    // Que no salga el mismo dos veces seguidas (si hay más de uno)
    if (vuelta.length > 1 && vuelta[0] === lista.at(-1)) vuelta.push(vuelta.shift());
    lista.push(...vuelta);
  }
  return lista.slice(0, rondas);
}

// Un juego para poner en lugar de otro que ya no encaja: de los que se pueden jugar
// ahora, el que menos sale en la partida. Si no hay ninguno, undefined.
function juegoSustituto() {
  const anterior = partida.lista[partida.indice - 1];
  const veces = (m) => partida.lista.filter((otro) => otro === m).length + (m === anterior ? 100 : 0);
  return barajar(minijuegosJugables()).sort((a, b) => veces(a) - veces(b))[0];
}

// modoPrueba = true → se juega solo el minijuego de esa carpeta
// (en modo prueba no se mira si encaja con los jugadores: es para probar)
function empezarPartida(modoPrueba, carpeta) {
  let lista;
  let modo = config.modo;
  let numEquipos = config.numEquipos;

  if (modoPrueba) {
    lista = minijuegosValidos.filter((m) => m.carpeta === carpeta);
    if (lista.length === 0) return;
    const info = infoMinijuego(lista[0].modulo);
    if (info.equipos === 'solo') modo = 'equipos'; // un juego solo-equipos se prueba por equipos
    if (modo === 'equipos' && info.equipos !== 'no' && !info.numEquipos.includes(numEquipos)) {
      numEquipos = info.numEquipos[0];
    }
  } else {
    const jugables = minijuegosJugables();
    if (jugables.length === 0) return;
    lista = sortearJuegos(jugables, config.rondas);
  }

  emitir('estado-sala', { abierta: false }); // ya no entra gente nueva
  for (const j of jugadores.values()) j.puntos = 0;

  partida = {
    lista,
    indice: 0,
    modoPrueba,
    modo,
    finalDoble: config.finalDoble && !modoPrueba,
    beber: config.beber, // 🍺 Beber (true) o 🎉 Normal (false)
    equipos: modo === 'equipos' ? crearEquipos(numEquipos) : null,
  };

  if (!partida.equipos) {
    iniciarRonda();
  } else if (modoPrueba) {
    // Para probar, equipos al azar y directos a jugar
    repartirAlAzar(partida.equipos, conectados().map((j) => j.id));
    iniciarRonda();
  } else {
    if (config.formarEquipos === 'azar') repartirAlAzar(partida.equipos, conectados().map((j) => j.id));
    irAFormarEquipos();
  }
}

// ----------------------------- FORMAR EQUIPOS -----------------------------

function irAFormarEquipos() {
  mostrarFase('EQUIPOS');
  $('equipos-subtitulo').textContent = config.formarEquipos === 'elegir'
    ? '📱 Elegid vuestro equipo en el móvil (podéis cambiar hasta pulsar ¡Listos!)'
    : '🔀 Equipos hechos al azar. Si no os gustan, ¡mezclad otra vez!';
  for (const j of conectados()) mandarPantallaEquipo(j.id);
  pintarEquipos();
}

// Botones de más que tiene el jefe 👑 mientras se forman los equipos (van detrás de los de equipo)
function botonesJefeEquipos() {
  const extra = [];
  if (config.formarEquipos === 'azar') extra.push({ texto: '🔀 Mezclar otra vez', color: '#7c5cff', accion: 'mezclar' });
  extra.push({ texto: '✅ ¡Listos!', color: '#1f9d62', accion: 'listos' });
  return extra;
}

// Lo que ve cada móvil mientras se forman los equipos
function mandarPantallaEquipo(idJugador) {
  const equipo = equipoDe(partida.equipos, idJugador);
  const esJefe = idJugador === jefeId;
  const extra = esJefe ? botonesJefeEquipos().map(({ texto, color }) => ({ texto, color })) : [];
  if (config.formarEquipos === 'elegir') {
    mandarPantalla(idJugador, {
      tipo: 'botones',
      titulo: equipo ? `Estás en el ${equipo.nombre} ${equipo.emoji}` : 'Elige tu equipo',
      opciones: [...partida.equipos.map((e) => ({ texto: `${e.emoji} ${e.nombre}`, color: e.color })), ...extra],
      unaVez: false, // se puede cambiar de equipo
    });
  } else if (esJefe) {
    mandarPantalla(idJugador, {
      tipo: 'botones',
      titulo: equipo ? `¡Eres del ${equipo.nombre}! ${equipo.emoji}` : '👑 Equipos al azar',
      opciones: extra,
      unaVez: false,
    });
  } else {
    mandarPantalla(idJugador, equipo
      ? { tipo: 'espera', emoji: equipo.emoji, texto: `¡Eres del ${equipo.nombre}!` }
      : PANTALLA_MIRA_TELE);
  }
}

function alElegirEquipo(idJugador, datos) {
  if (!partida || !partida.equipos) return;
  if (!datos || datos.accion !== 'boton') return;
  // ¿Ha pulsado el jefe uno de sus botones de más?
  const primerExtra = config.formarEquipos === 'elegir' ? partida.equipos.length : 0;
  if (idJugador === jefeId && datos.indice >= primerExtra) {
    const accion = botonesJefeEquipos()[datos.indice - primerExtra]?.accion;
    if (accion === 'mezclar') mezclarEquipos();
    if (accion === 'listos' && !$('boton-equipos-listos').disabled) equiposListos();
    return;
  }
  if (config.formarEquipos !== 'elegir') return;
  const equipo = partida.equipos[datos.indice];
  if (!equipo) return;
  moverAEquipo(partida.equipos, idJugador, equipo);
  sonar('entrar');
  mandarPantallaEquipo(idJugador);
  pintarEquipos();
}

function pintarEquipos() {
  if (!partida || !partida.equipos) return;
  const columnas = $('equipos-columnas');
  columnas.replaceChildren();

  for (const e of partida.equipos) {
    const tarjeta = document.createElement('div');
    tarjeta.className = 'tarjeta equipo-tarjeta';
    tarjeta.style.setProperty('--color', e.color);
    const titulo = document.createElement('h3');
    titulo.textContent = `${e.emoji} ${e.nombre}`;
    const lista = document.createElement('ul');
    lista.className = 'lista-jugadores';
    for (const id of e.ids) {
      const j = jugadores.get(id);
      if (j) lista.appendChild(chipJugador(j));
    }
    tarjeta.append(titulo, lista);
    columnas.appendChild(tarjeta);
  }

  // ¿Se puede empezar? Todos los conectados con equipo y ningún equipo vacío
  const sinEquipo = conectados().filter((j) => !equipoDe(partida.equipos, j.id));
  const hayVacio = partida.equipos.some((e) => ![...e.ids].some((id) => jugadores.get(id)?.conectado));
  $('boton-equipos-listos').disabled = sinEquipo.length > 0 || hayVacio;
  $('equipos-pista').textContent = sinEquipo.length > 0
    ? `Falta por elegir: ${sinEquipo.map((j) => j.nombre).join(', ')}`
    : (hayVacio ? 'Ningún equipo puede quedarse vacío' : '');
}

// Bolita de color + nombre de un jugador
function chipJugador(j) {
  const li = document.createElement('li');
  li.className = 'jugador';
  li.classList.toggle('desconectado', !j.conectado);
  li.style.setProperty('--color', hexDeColor(j.color));
  const nombre = document.createElement('span');
  nombre.className = 'nombre';
  nombre.textContent = j.nombre;
  li.append(crearBola(j.avatar ?? ''), nombre);
  return li;
}

$('boton-equipos-azar').addEventListener('click', mezclarEquipos);
function mezclarEquipos() {
  if (!partida || !partida.equipos) return;
  repartirAlAzar(partida.equipos, conectados().map((j) => j.id));
  for (const j of conectados()) mandarPantallaEquipo(j.id);
  pintarEquipos();
}
$('boton-equipos-listos').addEventListener('click', equiposListos);
function equiposListos() {
  if (!partida || !partida.equipos) return;
  for (const j of conectados()) {
    const e = equipoDe(partida.equipos, j.id);
    mandarPantalla(j.id, { tipo: 'espera', emoji: e.emoji, texto: `¡Eres del ${e.nombre}! Mira la tele` });
  }
  iniciarRonda();
}
$('boton-equipos-volver').addEventListener('click', volverASala);

// ----------------------------- INTRO -----------------------------
let jefePuedeEmpezar = false;   // el botón del jefe sale un poco después (ver MS_BOTON_EMPEZAR)
let introContando = false;      // ya han pulsado «¡Empezar!» y va la cuenta atrás

function iniciarRonda() {
  // Si no queda nadie conectado, no tiene sentido seguir
  if (conectados().length === 0) {
    volverASala();
    return;
  }

  // Si se ha ido alguien, puede que algún minijuego ya no encaje: ponemos otro en su
  // lugar para no perder rondas (o lo saltamos, si no hay otro)
  if (!partida.modoPrueba) {
    const configPartida = { ...config, modo: partida.modo };
    while (partida.indice < partida.lista.length) {
      const { modulo, carpeta } = partida.lista[partida.indice];
      const motivo = motivoNoCompatible(modulo, conectados().length, configPartida);
      if (!motivo) break;
      console.info(`Quitamos "${modulo.nombre || carpeta}": ${motivo}`);
      const otro = juegoSustituto();
      partida.lista.splice(partida.indice, 1, ...(otro ? [otro] : []));
    }
    if (partida.indice >= partida.lista.length) {
      mostrarPodio();
      return;
    }
  }

  const { modulo, carpeta, icono } = partida.lista[partida.indice];
  const info = infoMinijuego(modulo);
  mostrarFase('INTRO');

  $('intro-icono').hidden = !icono;
  if (icono) $('intro-icono').src = icono;
  $('intro-ronda').textContent = partida.modoPrueba
    ? '🧪 Modo prueba'
    : `Ronda ${partida.indice + 1} de ${partida.lista.length}`;
  $('intro-nombre').textContent = modulo.nombre || carpeta;
  $('intro-instrucciones').textContent = instruccionesDe(modulo);
  let detalles = `${textoJugadores(info)} jugadores  ·  ${textoEquipos(info)}`;
  if (partida.equipos && info.equipos === 'no') detalles = '👤 Cada uno juega solo: tu equipo gana la media de sus jugadores';
  else if (partida.equipos) detalles = '🤝 ¡Se juega por equipos!';
  $('intro-detalles').textContent = detalles;
  $('intro-doble').hidden = !esRondaDoble();

  // Nadie tiene prisa: hay tiempo de leer las instrucciones hasta que se pulsa «¡Empezar!»
  introContando = false;
  jefePuedeEmpezar = false;
  $('intro-empezar').hidden = false;
  $('intro-cuenta').hidden = true;
  mandarPantallasIntro();
  temporizadoresFase.add(setTimeout(() => {
    jefePuedeEmpezar = true;
    mandarPantallasIntro();
  }, MS_BOTON_EMPEZAR));
}

// El jefe 👑 recibe el botón de empezar; los demás ven a quién hay que esperar.
// Se vuelve a mandar si alguien entra o sale (el jefe puede cambiar).
function mandarPantallasIntro() {
  if (introContando) return;
  const jefe = jugadores.get(jefeId);
  $('intro-pista').textContent = jefe ? `👑 ${jefe.nombre} le da a empezar desde el móvil` : '';
  for (const j of jugadores.values()) {
    if (j.id === jefeId && jefePuedeEmpezar) {
      mandarPantalla(j.id, { tipo: 'botones', titulo: 'Leed las instrucciones en la tele. ¿Listos?', opciones: [{ texto: '▶️ ¡Empezar!', color: '#1f9d62' }] });
    } else {
      const espera = jefe && j.id !== jefeId ? `\n👑 ${jefe.nombre} le da a empezar` : '';
      mandarPantalla(j.id, { tipo: 'espera', emoji: '👀', texto: 'Lee las instrucciones en la tele' + espera });
    }
  }
}

function empezarCuentaIntro() {
  if (fase !== 'INTRO' || introContando) return;
  introContando = true;
  $('intro-empezar').hidden = true;
  $('intro-cuenta').hidden = false;
  mandarPantalla('todos', PANTALLA_MIRA_TELE);

  // Cuenta atrás grande: 3, 2, 1… ¡a jugar!
  let quedan = SEGUNDOS_INTRO;
  pintarCuentaIntro(quedan);
  faseIntervalo(() => {
    quedan--;
    if (quedan <= 0) jugarRonda(); // mostrarFase('JUGANDO') cancela este intervalo
    else pintarCuentaIntro(quedan);
  }, 1000);
}

$('boton-intro-empezar').addEventListener('click', empezarCuentaIntro);

// Las instrucciones del minijuego. En modo 🍺 Beber se añade quién bebe: lo dice
// el propio minijuego en su campo "beber" y, si no lo tiene, bebe el último.
function instruccionesDe(modulo) {
  const texto = modulo.instrucciones || '';
  if (!partida.beber) return texto;
  const quien = partida.equipos ? 'el equipo que haga' : 'quien haga';
  return `${texto} ${modulo.beber || `¡Bebe ${quien} menos puntos! 🍺`}`;
}

function pintarCuentaIntro(n) {
  const el = $('intro-cuenta');
  el.textContent = n;
  sonar('tic', { velocidad: n <= 2 ? 1.25 : 1 }); // los dos últimos, más agudos
  // Truco para reiniciar la animación CSS de "latido"
  el.classList.remove('late');
  void el.offsetWidth;
  el.classList.add('late');
}

// ----------------------------- JUGANDO -----------------------------
async function jugarRonda() {
  const { modulo } = partida.lista[partida.indice];
  mostrarFase('JUGANDO');
  sonar('go');
  contenedor.replaceChildren();
  contenedor.removeAttribute('style');
  vaciarHud();

  // Jugadores de esta ronda: los conectados ahora mismo, en el formato del contrato
  const jugadoresRonda = conectados().map((j) => ({
    id: j.id,
    nombre: j.nombre,
    color: hexDeColor(j.color),
    indiceColor: j.color,
    avatar: rutaAvatar(j.avatar),  // dirección de la imagen, p. ej. '/avatares/gato.svg'
    equipo: equipoDe(partida.equipos, j.id)?.id ?? null, // id del equipo, o null si es individual
  }));

  // Equipos de esta ronda (solo en modo equipos), con los jugadores conectados
  const idsRonda = new Set(jugadoresRonda.map((j) => j.id));
  const equiposRonda = partida.equipos
    ? partida.equipos.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      emoji: e.emoji,
      color: e.color,
      jugadores: [...e.ids].filter((id) => idsRonda.has(id)),
    }))
    : null;

  const ronda = {
    modulo,
    listo: false,          // true cuando empezar() ha terminado
    terminado: false,
    timeouts: new Set(),   // temporizadores creados con ctx.esperar
    intervalos: new Set(), // intervalos de ctx.cuentaAtras
    sonidos: new Set(),    // sonidos de ctx.sonido (se cortan al terminar)
    idsJugadores: new Set(jugadoresRonda.map((j) => j.id)),
  };
  ronda.ctx = crearCtx(ronda, jugadoresRonda, equiposRonda);
  actual = ronda;

  try {
    // empezar() puede ser async (p. ej. para cargar Rapier): esperamos a que acabe
    await modulo.empezar.call(modulo, jugadoresRonda, ronda.ctx);
  } catch (error) {
    if (actual === ronda) falloMinijuego(error, 'empezar');
    else console.error('Error en empezar() de un minijuego ya cancelado:', error);
    return;
  }

  if (actual !== ronda) {
    // Lo han cancelado (Esc) mientras empezar() aún estaba cargando.
    // Volvemos a llamar a limpiar() por si creó cosas después de cancelarlo
    // (solo si no hay otro minijuego en marcha, para no romperlo).
    if (!actual && typeof modulo.limpiar === 'function') {
      try { modulo.limpiar.call(modulo); } catch (e) { console.error(e); }
    }
    return;
  }

  ronda.listo = true;
  ultimoTiempo = performance.now();
  // Los que se hayan ido mientras cargaba: que el minijuego se entere
  for (const id of ronda.idsJugadores) if (!jugadores.get(id)?.conectado) avisarMinijuego('alDesconectarseJugador', id);
}

// Crea el objeto ctx que recibe el minijuego (ver CLAUDE.md)
function crearCtx(ronda, jugadoresRonda, equiposRonda) {
  return {
    contenedor,
    jugadores: jugadoresRonda,
    colores: COLORES,
    modo: equiposRonda ? 'equipos' : 'individual',
    equipos: equiposRonda, // null en modo individual
    rondaDoble: esRondaDoble(),
    beber: partida.beber,  // true = modo 🍺 Beber; false = 🎉 Normal (no hay que hablar de beber)
    // Solo para el minijuego que tiene "tematicas" (el Quiz): lo elegido en ⚙️ Configurar
    tematicas: tematicasActivas(todasLasTematicas(minijuegosValidos), config),
    votarTematica: config.votarTematica,

    mandarPantalla(para, pantalla) {
      if (actual !== ronda) return; // el minijuego ya ha terminado: no pisamos otras pantallas
      mandarPantalla(para, pantalla);
    },

    // Contador ⏱️ N en el HUD. Devuelve { parar(), restante() }
    cuentaAtras(segundos, alAcabar) {
      const fin = performance.now() + segundos * 1000;
      const el = document.createElement('div');
      el.className = 'hud-cuenta';
      $('hud-cuentas').appendChild(el);

      let parada = false;
      let restanteAlParar = 0;
      let ultimoNumero = null;

      function restante() {
        if (parada) return restanteAlParar;
        return Math.max(0, (fin - performance.now()) / 1000);
      }

      function pintar() {
        const n = Math.ceil(restante());
        if (n === ultimoNumero) return;
        ultimoNumero = n;
        el.textContent = `⏱️ ${n}`;
        el.classList.toggle('urgente', n <= 5); // rojo en los últimos 5 s
        el.classList.remove('late');
        void el.offsetWidth;
        el.classList.add('late');
      }

      function parar() {
        if (parada) return;
        restanteAlParar = restante();
        parada = true;
        clearInterval(id);
        ronda.intervalos.delete(id);
        el.remove();
      }

      const id = setInterval(() => {
        if (actual !== ronda) { parar(); return; }
        pintar();
        if (restante() <= 0) {
          parar();
          if (typeof alAcabar === 'function') {
            try { alAcabar(); } catch (error) { falloMinijuego(error, 'cuentaAtras (alAcabar)'); }
          }
        }
      }, 100);
      ronda.intervalos.add(id);
      pintar();

      return { parar, restante };
    },

    // Como setTimeout, pero se cancela solo al terminar el minijuego
    esperar(ms, fn) {
      const id = setTimeout(() => {
        ronda.timeouts.delete(id);
        if (actual !== ronda) return;
        try { fn(); } catch (error) { falloMinijuego(error, 'esperar'); }
      }, ms);
      ronda.timeouts.add(id);
      return id;
    },

    // Texto en la barra de arriba
    mensaje(texto) {
      if (actual !== ronda) return;
      $('hud-mensaje').textContent = texto == null ? '' : String(texto);
    },

    // Suena un efecto: uno de los comunes ('entrar', 'tic', 'go', 'puntos', 'fanfarria')
    // o un archivo tuyo, p. ej. new URL('./boom.mp3', import.meta.url).href
    // opciones: { volumen: 0–1, velocidad: 1, siempre: false }. Se corta solo al terminar el minijuego.
    // siempre: true → suena aunque hayan quitado los sonidos (solo si hace falta para jugar)
    sonido(nombre, opciones) {
      if (actual !== ronda) return { parar() {} };
      const s = sonar(nombre, opciones);
      ronda.sonidos.add(s);
      return s;
    },

    // Tu propia música de fondo mientras dura el minijuego, en lugar de la del juego
    musica(ruta, opciones) {
      if (actual !== ronda) return;
      musica(ruta, opciones);
    },

    // Quita la música de fondo (false) si en tu minijuego hay que escuchar algo, y la vuelve a poner (true)
    musicaDeFondo(si) {
      if (actual !== ronda) return;
      if (si) ponerMusicaDeFondo();
      else pararMusica();
    },

    // Explosión de confeti. opciones: { colores: ['#hex', …], cantidad, x, y } (x, y de 0 a 1)
    confeti(opciones) {
      if (actual !== ronda) return;
      confeti(opciones);
    },
  };
}

function vaciarHud() {
  $('hud-mensaje').textContent = '';
  $('hud-cuentas').replaceChildren();
}

function cancelarTemporizadoresRonda(ronda) {
  for (const id of ronda.timeouts) clearTimeout(id);
  for (const id of ronda.intervalos) clearInterval(id);
  ronda.timeouts.clear();
  ronda.intervalos.clear();
  // Cortar sus sonidos y su música
  for (const s of ronda.sonidos) s.parar();
  ronda.sonidos.clear();
}

// Llama a un método del minijuego con this = el módulo, dentro de try/catch.
// Si el minijuego no tiene ese método, no pasa nada.
function llamarSeguro(nombreMetodo, ...args) {
  const ronda = actual;
  if (!ronda || ronda.terminado) return undefined;
  const metodo = ronda.modulo[nombreMetodo];
  if (typeof metodo !== 'function') return undefined;
  try {
    return metodo.apply(ronda.modulo, args);
  } catch (error) {
    falloMinijuego(error, nombreMetodo);
    return undefined;
  }
}

// Un minijuego ha lanzado un error: avisamos y lo terminamos con 0 puntos
function falloMinijuego(error, donde) {
  console.error(`💥 Error en el minijuego (en ${donde}):`, error);
  mostrarAviso(`💥 Error en el minijuego: ${mensajeDeError(error)}, mira la consola F12`);
  terminarMinijuego({ conError: true });
}

// Termina el minijuego actual.
//   sinPuntos: true → se cancela (Esc / volver a la sala): no se suman puntos ni hay resultados
//   conError:  true → ha fallado: todos 0 puntos, pero sí se enseñan los resultados
function terminarMinijuego({ sinPuntos = false, conError = false } = {}) {
  const ronda = actual;
  if (!ronda || ronda.terminado) return;
  ronda.terminado = true;
  actual = null;
  const modulo = ronda.modulo;

  // 1. Pedir los puntos de esta ronda
  let puntosRonda = {};
  if (!sinPuntos && !conError) {
    try {
      puntosRonda = modulo.puntos.call(modulo) || {};
    } catch (error) {
      console.error('💥 Error en puntos() del minijuego:', error);
      mostrarAviso(`💥 Error en el minijuego: ${mensajeDeError(error)}, mira la consola F12`);
      puntosRonda = {};
    }
  }

  // 2. Que el minijuego limpie sus cosas
  if (typeof modulo.limpiar === 'function') {
    try {
      modulo.limpiar.call(modulo);
    } catch (error) {
      console.error('💥 Error en limpiar() del minijuego:', error);
      mostrarAviso(`💥 Error en el minijuego: ${mensajeDeError(error)}, mira la consola F12`);
    }
  }

  // 3. Cancelar temporizadores del ctx, vaciar HUD y contenedor
  cancelarTemporizadoresRonda(ronda);
  vaciarHud();
  contenedor.replaceChildren();
  contenedor.removeAttribute('style');

  if (sinPuntos) return;

  // 4. Sumar los puntos (solo números de verdad, redondeados; x2 si es la ronda doble)
  const multiplicador = esRondaDoble() ? 2 : 1;
  const sumados = {};
  for (const j of jugadores.values()) {
    const n = Math.round(Number(puntosRonda[j.id]));
    sumados[j.id] = Number.isFinite(n) ? n * multiplicador : 0;
    j.puntos += sumados[j.id];
  }

  // 5. En modo equipos, puntos de cada equipo:
  //    - si el minijuego da puntos al equipo directamente ({ e1: 100 }), esos;
  //    - si no, la MEDIA de lo que han ganado sus jugadores en esta ronda
  //      (así un equipo con más gente no tiene ventaja).
  let sumadosEquipo = null;
  if (partida.equipos) {
    sumadosEquipo = {};
    for (const e of partida.equipos) {
      const directo = Number(puntosRonda[e.id]);
      let ganado = 0;
      if (puntosRonda[e.id] != null && Number.isFinite(directo)) {
        ganado = Math.round(directo) * multiplicador;
      } else {
        const miembros = [...e.ids].filter((id) => ronda.idsJugadores.has(id));
        if (miembros.length > 0) {
          ganado = Math.round(miembros.reduce((suma, id) => suma + (sumados[id] || 0), 0) / miembros.length);
        }
      }
      sumadosEquipo[e.id] = ganado;
      e.puntos += ganado;
    }
  }

  const beben = conError ? new Set() : quienBebe(ronda, sumados, sumadosEquipo);
  mostrarResultados(sumados, sumadosEquipo, beben);
}

// En modo 🍺 Beber se bebe en TODOS los juegos. Los que tienen el campo "beber" ya
// dicen ellos quién bebe mientras se juega; en los demás, bebe quien ha hecho menos
// puntos en la ronda (si empatan varios, todos ellos).
// Devuelve un Set con sus ids (de jugador o, si se va por equipos, de equipo).
function quienBebe(ronda, sumados, sumadosEquipo) {
  if (!partida.beber || ronda.modulo.beber) return new Set();
  const puntos = sumadosEquipo ?? sumados;
  const candidatos = partida.equipos
    ? partida.equipos.filter((e) => [...e.ids].some((id) => ronda.idsJugadores.has(id))).map((e) => e.id)
    : conectados().map((j) => j.id).filter((id) => ronda.idsJugadores.has(id));
  if (candidatos.length < 2) return new Set(); // probando uno solo no hay último
  const menos = Math.min(...candidatos.map((id) => puntos[id]));
  return new Set(candidatos.filter((id) => puntos[id] === menos));
}

// ¿La ronda actual es la última y vale doble?
function esRondaDoble() {
  return Boolean(partida && partida.finalDoble && partida.indice === partida.lista.length - 1);
}

// Bucle principal: ~60 veces por segundo
let ultimoTiempo = performance.now();
function bucle(ahora) {
  // dt en segundos, como mucho 0.1 (por si la pestaña se ha quedado parada)
  const dt = Math.max(0, Math.min((ahora - ultimoTiempo) / 1000, 0.1));
  ultimoTiempo = ahora;

  if (fase === 'JUGANDO' && actual && actual.listo && !actual.terminado) {
    llamarSeguro('actualizar', dt);

    // Puede que actualizar() haya fallado y ya no haya minijuego
    if (actual && !actual.terminado) {
      const ronda = actual;
      let haTerminado = false;
      try {
        haTerminado = ronda.modulo.haTerminado.call(ronda.modulo);
      } catch (error) {
        falloMinijuego(error, 'haTerminado');
      }
      if (haTerminado && actual === ronda) terminarMinijuego();
    }
  }

  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);

// ----------------------------- RESULTADOS -----------------------------
// Nombres de los jugadores de un equipo, separados por comas
function nombresDeEquipo(e) {
  return [...e.ids].map((id) => jugadores.get(id)?.nombre).filter(Boolean).join(', ');
}

// "+10", "0", "-5"
function conSigno(n) {
  return n >= 0 ? `+${n}` : String(n);
}

// La partida se para aquí hasta que el jefe 👑 pulsa «Siguiente juego» en su móvil
// (o alguien pulsa el botón de la tele). Así se puede descansar entre juegos.
let resumenesMovil = {};      // id de jugador → { emoji, texto }: lo que ha ganado esta ronda
let jefePuedeSeguir = false;  // el botón del jefe sale un poco después (ver MS_BOTON_JEFE)

// sumados: puntos de esta ronda por jugador. sumadosEquipo: por equipo (o null).
// beben: Set con los ids de los que beben (ver quienBebe)
function mostrarResultados(sumados, sumadosEquipo, beben) {
  mostrarFase('RESULTADOS');

  const { modulo, carpeta } = partida.lista[partida.indice];
  const nombreJuego = modulo.nombre || carpeta;
  $('resultados-titulo').textContent = partida.modoPrueba
    ? '🧪 Modo prueba'
    : `Ronda ${partida.indice + 1} de ${partida.lista.length}`;
  $('resultados-subtitulo').textContent = nombreJuego + (esRondaDoble() ? '  ·  ⭐ Puntos x2' : '');
  $('th-nombre').textContent = partida.equipos ? 'Equipo' : 'Jugador';

  // Filas de la tabla: equipos o jugadores, ordenados por puntos totales
  const filas = partida.equipos
    ? [...partida.equipos].sort((a, b) => b.puntos - a.puntos).map((e) => ({
      nombre: `${e.emoji} ${e.nombre}`,
      detalle: nombresDeEquipo(e),
      avatar: null,
      hex: e.color,
      ganados: sumadosEquipo[e.id] || 0,
      total: e.puntos,
      bebe: beben.has(e.id),
      desconectado: false,
    }))
    : ordenadosPorPuntos().map((j) => ({
      nombre: j.nombre,
      avatar: j.avatar ?? '',
      detalle: '',
      hex: hexDeColor(j.color),
      ganados: sumados[j.id] || 0,
      total: j.puntos,
      bebe: beben.has(j.id),
      desconectado: !j.conectado,
    }));

  // En qué puesto estaba cada uno ANTES de esta ronda, para ver cómo sube o baja
  const antes = [...filas].sort((a, b) => (b.total - b.ganados) - (a.total - a.ganados));
  const mejor = filas.reduce((a, b) => (b.ganados > a.ganados ? b : a), filas[0]);

  const tbody = $('tabla-resultados');
  tbody.replaceChildren();
  filas.forEach((f, i) => {
    const fila = document.createElement('tr');
    fila.style.setProperty('--color', f.hex);
    fila.style.animationDelay = `${i * 0.08}s`;
    fila.style.setProperty('--retraso', `${i * 0.08}s`);
    if (f.desconectado) fila.classList.add('desconectado');
    if (f === mejor && f.ganados > 0) fila.classList.add('mejor');

    const celdaPos = document.createElement('td');
    celdaPos.textContent = i + 1;

    const celdaNombre = document.createElement('td');
    celdaNombre.className = 'celda-nombre';
    const bola = crearBola(f.avatar);
    const textos = document.createElement('span');
    const nombre = document.createElement('span');
    nombre.textContent = f.nombre;
    textos.append(nombre);
    if (f.detalle) {
      const detalle = document.createElement('small');
      detalle.className = 'miembros';
      detalle.textContent = f.detalle;
      textos.append(detalle);
    }
    celdaNombre.append(bola, textos);
    if (f.bebe) {
      const etiqueta = document.createElement('span');
      etiqueta.className = 'etiqueta-bebe';
      etiqueta.textContent = partida.equipos ? '🍺 ¡Beben!' : '🍺 ¡Bebe!';
      celdaNombre.append(etiqueta);
    }

    const celdaRonda = document.createElement('td');
    celdaRonda.className = f.ganados > 0 ? 'mas-puntos' : 'sin-puntos';
    const ganados = document.createElement('span');
    ganados.textContent = conSigno(f.ganados);
    celdaRonda.append(ganados);

    const celdaTotal = document.createElement('td');
    celdaTotal.className = 'total';
    // El total sube animado desde lo que tenía antes de esta ronda
    contar(celdaTotal, f.total - f.ganados, f.total, 1.2, 0.4 + i * 0.08);

    fila.append(celdaPos, celdaNombre, celdaRonda, celdaTotal);
    tbody.appendChild(fila);
  });
  moverAPuestos([...tbody.children], filas.map((f) => antes.indexOf(f)));

  // Sonido y confeti del color de quien más ha ganado en esta ronda
  sonar('puntos');
  if (mejor && mejor.ganados > 0) confeti({ colores: [mejor.hex, '#ffffff', '#ffd32a'], cantidad: 120 });

  // Cada móvil ve lo que ha ganado (él o su equipo) y si le toca beber
  resumenesMovil = {};
  for (const j of jugadores.values()) {
    const equipo = equipoDe(partida.equipos, j.id);
    const ganados = equipo ? sumadosEquipo[equipo.id] || 0 : sumados[j.id] || 0;
    const bebe = beben.has(equipo ? equipo.id : j.id);
    let texto = equipo ? `${conSigno(ganados)} puntos para el ${equipo.nombre}` : `${conSigno(ganados)} puntos`;
    if (bebe) texto += equipo ? '. ¡Os toca beber!' : '. ¡Te toca beber!';
    resumenesMovil[j.id] = { emoji: bebe ? '🍺' : ganados > 0 ? '🎉' : '😅', texto };
  }

  // Botón de seguir: el de la tele, ya; el del jefe, un poco después
  $('boton-siguiente').textContent = textoSiguiente();
  jefePuedeSeguir = false;
  mandarPantallasResultados();
  temporizadoresFase.add(setTimeout(() => {
    jefePuedeSeguir = true;
    mandarPantallasResultados();
  }, MS_BOTON_JEFE));
}

function textoSiguiente() {
  if (partida.modoPrueba) return '🔁 Repetir';
  return partida.indice < partida.lista.length - 1 ? '▶️ Siguiente juego' : '🏆 Ver el podio';
}

// El jefe 👑 recibe el botón de seguir; los demás ven a quién hay que esperar.
// Se vuelve a mandar si alguien entra o sale (el jefe puede cambiar).
function mandarPantallasResultados() {
  const jefe = jugadores.get(jefeId);
  $('resultados-pista').textContent = jefe ? `👑 ${jefe.nombre} sigue desde el móvil cuando estéis listos` : '';
  for (const j of jugadores.values()) {
    const { emoji, texto } = resumenesMovil[j.id] ?? { emoji: '👀', texto: 'Mira la tele' };
    if (j.id === jefeId && jefePuedeSeguir) {
      const opciones = [{ texto: textoSiguiente(), color: '#1f9d62' }];
      if (partida.modoPrueba) opciones.push({ texto: '🏠 Volver a la sala', color: '#195ce2' });
      mandarPantalla(j.id, { tipo: 'botones', titulo: `${emoji} ${texto}`, opciones });
    } else {
      const espera = jefe && j.id !== jefeId ? `\n👑 ${jefe.nombre} pasa al siguiente` : '';
      mandarPantalla(j.id, { tipo: 'espera', emoji, texto: texto + espera });
    }
  }
}

// Las filas de la tabla empiezan en el puesto que tenían antes de la ronda y,
// cuando acaban de subir los puntos, cada una se va a su sitio nuevo.
// puestosAntes[i] = en qué puesto estaba la fila i (0 = el primero)
function moverAPuestos(filas, puestosAntes) {
  const alturas = filas.map((fila) => fila.offsetTop);
  filas.forEach((fila, i) => {
    const antes = puestosAntes[i];
    if (antes === i) return;
    if (antes > i) fila.classList.add('sube');
    const celdaPos = fila.firstElementChild;
    celdaPos.textContent = antes + 1;
    // "translate" va aparte de "transform": así no choca con la animación de entrar
    fila.animate([{ translate: `0 ${alturas[antes] - alturas[i]}px` }, { translate: '0 0' }], {
      delay: MS_ANTES_DE_MOVER, duration: 700, easing: 'cubic-bezier(.5, 0, .3, 1.2)', fill: 'backwards',
    });
    temporizadoresFase.add(setTimeout(() => { celdaPos.textContent = i + 1; }, MS_ANTES_DE_MOVER + 350));
  });
}

function siguiente() {
  if (!partida) return;
  if (partida.modoPrueba) {
    iniciarRonda(); // repetir el mismo
    return;
  }
  partida.indice++;
  if (partida.indice < partida.lista.length) iniciarRonda();
  else mostrarPodio();
}

$('boton-siguiente').addEventListener('click', siguiente);
$('boton-volver-resultados').addEventListener('click', volverASala);

// ----------------------------- PODIO FINAL -----------------------------
const MEDALLAS = { 1: '🥇', 2: '🥈', 3: '🥉' };

function mostrarPodio() {
  mostrarFase('PODIO_FINAL');

  // Entradas del podio: equipos o jugadores, de más a menos puntos
  const ordenados = partida && partida.equipos
    ? [...partida.equipos].sort((a, b) => b.puntos - a.puntos).map((e) => ({
      id: e.id, nombre: `${e.emoji} ${e.nombre}`, detalle: nombresDeEquipo(e), hex: e.color, avatar: null, puntos: e.puntos,
    }))
    : ordenadosPorPuntos().map((j) => ({
      id: j.id, nombre: j.nombre, detalle: '', hex: hexDeColor(j.color), avatar: j.avatar ?? '', puntos: j.puntos,
    }));

  // Posición de cada uno (si empatan a puntos, comparten puesto)
  const posicion = (x) => 1 + ordenados.filter((o) => o.puntos > x.puntos).length;

  // Podio: el 2º a la izquierda, el 1º en el centro y el 3º a la derecha
  const podio = $('podio');
  podio.replaceChildren();
  for (const indice of [1, 0, 2]) {
    const x = ordenados[indice];
    if (!x) continue;
    const pos = posicion(x);

    const columna = document.createElement('div');
    columna.className = `escalon escalon-${indice + 1}`;
    columna.style.setProperty('--color', x.hex);

    const medalla = document.createElement('div');
    medalla.className = 'medalla';
    medalla.textContent = MEDALLAS[pos] || '';

    const nombre = document.createElement('div');
    nombre.className = 'nombre-podio';
    nombre.textContent = x.nombre;

    const puntos = document.createElement('div');
    puntos.className = 'puntos-podio';
    puntos.textContent = x.detalle ? `${x.puntos} pts · ${x.detalle}` : `${x.puntos} pts`;

    const bloque = document.createElement('div');
    bloque.className = 'bloque';
    bloque.textContent = pos;

    columna.append(medalla);
    // Los jugadores salen con su avatar grande (los equipos no tienen)
    if (x.avatar !== null) {
      const avatar = document.createElement('img');
      avatar.className = 'avatar-podio';
      avatar.alt = '';
      avatar.src = rutaAvatar(x.avatar);
      columna.append(avatar);
    }
    columna.append(nombre, puntos, bloque);
    podio.appendChild(columna);
  }

  // El resto, en una lista debajo
  const resto = $('resto-podio');
  resto.replaceChildren();
  ordenados.slice(3).forEach((x) => {
    const li = document.createElement('li');
    li.style.setProperty('--color', x.hex);
    const pos = document.createElement('span');
    pos.className = 'pos';
    pos.textContent = `${posicion(x)}º`;
    const bola = crearBola(x.avatar);
    const nombre = document.createElement('span');
    nombre.textContent = x.detalle ? `${x.nombre} (${x.detalle})` : x.nombre;
    const puntos = document.createElement('span');
    puntos.className = 'puntos-resto';
    puntos.textContent = `${x.puntos} pts`;
    li.append(pos, bola, nombre, puntos);
    resto.appendChild(li);
  });

  // ¡Fiesta! Fanfarria y confeti del color de los ganadores
  sonar('fanfarria');
  const ganadores = ordenados.filter((x) => posicion(x) === 1).map((x) => x.hex);
  setTimeout(() => {
    if (fase === 'PODIO_FINAL') lluviaConfeti([...ganadores, '#ffd32a', '#ffffff'], 3);
  }, 2300); // cuando ya ha subido el escalón del primero (ver podio.css)

  // Cada móvil ve en qué puesto ha quedado (él o su equipo)
  for (const j of jugadores.values()) {
    const equipo = partida ? equipoDe(partida.equipos, j.id) : null;
    const x = ordenados.find((o) => o.id === (equipo ? equipo.id : j.id));
    if (!x) continue;
    const pos = posicion(x);
    const texto = equipo
      ? `¡Tu equipo (${equipo.nombre}) ha quedado ${pos}º con ${x.puntos} puntos!`
      : `¡Has quedado ${pos}º con ${x.puntos} puntos!`;
    // El jefe 👑 puede volver a la sala desde el móvil
    mandarPantalla(j.id, j.id === jefeId
      ? { tipo: 'botones', titulo: `${MEDALLAS[pos] || '👏'} ${texto}`, opciones: [{ texto: '🏠 Volver a la sala', color: '#195ce2' }] }
      : { tipo: 'espera', emoji: MEDALLAS[pos] || '👏', texto });
  }
}

$('boton-volver-podio').addEventListener('click', volverASala);

// =============================================================
//  Avisos y teclado
// =============================================================

let temporizadorAviso = null;
function mostrarAviso(texto) {
  const el = $('aviso-error');
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => { el.hidden = true; }, 10000);
}
$('aviso-error').addEventListener('click', () => { $('aviso-error').hidden = true; });

// Errores que se escapan (p. ej. en un setTimeout propio del minijuego):
// no podemos pararlos, pero al menos los enseñamos en la tele.
window.addEventListener('error', (evento) => {
  if (actual) mostrarAviso(`💥 Error en el minijuego: ${evento.message}, mira la consola F12`);
});
window.addEventListener('unhandledrejection', (evento) => {
  if (actual) mostrarAviso(`💥 Error en el minijuego: ${mensajeDeError(evento.reason)}, mira la consola F12`);
});

// Botones de arriba a la derecha: 🎵 música de fondo (tecla M) y 🔊 sonidos (tecla S)
function pintarBotonesSonido() {
  const musicaPuesta = hayMusica();
  $('boton-musica').classList.toggle('quitado', !musicaPuesta); // sale tachado
  $('boton-musica').title = musicaPuesta ? 'Quitar la música (M)' : 'Poner la música (M)';
  const sonidosPuestos = hayEfectos();
  $('boton-sonido').textContent = sonidosPuestos ? '🔊' : '🔇';
  $('boton-sonido').title = sonidosPuestos ? 'Quitar los sonidos (S)' : 'Poner los sonidos (S)';
}
pintarBotonesSonido();
for (const [id, alternar] of [['boton-musica', alternarMusica], ['boton-sonido', alternarSonidos]]) {
  $(id).addEventListener('click', () => {
    alternar();
    pintarBotonesSonido();
    $(id).blur(); // para que la barra espaciadora no lo vuelva a pulsar
  });
}
document.addEventListener('keydown', (evento) => {
  if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.target.closest?.('input, textarea')) return;
  const tecla = evento.key.toLowerCase();
  if (tecla === 'm') alternarMusica();
  else if (tecla === 's') alternarSonidos();
  else return;
  pintarBotonesSonido();
});
// Hasta que alguien hace clic en la tele, el navegador no deja sonar nada: lo decimos
alBloquearse((bloqueado) => { $('pista-sonido').hidden = !bloqueado; }); // solo se ve en la sala (ver base.css)

// Esc durante la intro o un minijuego → volver a la sala sin puntos
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && (fase === 'INTRO' || fase === 'JUGANDO' || fase === 'EQUIPOS')) {
    volverASala();
  }
});
