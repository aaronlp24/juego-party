// =============================================================
//  TELE — main.js
//  Aquí vive TODA la lógica del juego: sala de espera, rondas,
//  minijuegos, puntos y podio. El servidor solo hace de cartero
//  y los móviles solo envían lo que pulsan.
//
//  Fases (solo se ve la <section> de la fase actual):
//    CARGANDO → SALA_ESPERA → INTRO → JUGANDO → RESULTADOS → … → PODIO_FINAL
// =============================================================

import { COLORES } from '/comun/colores.js';

// ----------------------------- Ajustes -----------------------------
const MAX_JUGADORES = 8;
const SEGUNDOS_INTRO = 5;        // cuenta atrás antes de cada minijuego
const SEGUNDOS_RESULTADOS = 8;   // tiempo hasta pasar solo a la siguiente ronda

// Pantallas que mandamos a los móviles (ver "Pantallas del móvil" en CLAUDE.md)
const PANTALLA_DENTRO = { tipo: 'espera', emoji: '🎮', texto: '¡Estás dentro! Espera a que empiece la partida.' };
const PANTALLA_MIRA_TELE = { tipo: 'espera', emoji: '👀', texto: '¡Mira la tele!' };

// Claves para guardar cosas en sessionStorage (sobreviven a recargar la página)
const CLAVE_CODIGO = 'tele-codigo';
const CLAVE_TOKEN = 'tele-token';

// Atajo para coger elementos del HTML por su id
const $ = (id) => document.getElementById(id);
const contenedor = $('contenedor-minijuego');

// ----------------------------- Estado -----------------------------
let fase = 'CARGANDO';
let codigoSala = null;          // código de la sala actual (null hasta que el servidor responda)

// Jugadores de la sala: id → { id, nombre, color (índice 0-7), conectado, puntos }
const jugadores = new Map();

let minijuegosValidos = [];     // [{ carpeta, modulo }] los que han cargado bien
let minijuegosRotos = [];       // [{ carpeta, error }] los que han fallado al cargar

// Partida en marcha: { lista: [{carpeta, modulo}], indice, modoPrueba }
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

  const listaServidor = respuesta.jugadores || [];

  if (salaNueva || fase === 'CARGANDO') {
    // Sala nueva (o acabamos de abrir/recargar la tele): empezamos desde la sala de espera
    if (actual) terminarMinijuego({ sinPuntos: true });
    partida = null;
    jugadores.clear();
    for (const j of listaServidor) {
      jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, conectado: j.conectado !== false, puntos: 0 });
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
      antes.conectado = ahoraConectado;
      if (!estabaConectado && ahoraConectado) avisarMinijuego('alVolverJugador', j.id);
      if (estabaConectado && !ahoraConectado) avisarMinijuego('alDesconectarseJugador', j.id);
    } else {
      jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, conectado: ahoraConectado, puntos: 0 });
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
  jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, conectado: true, puntos: 0 });
  // Solo entra gente nueva con la sala abierta (sala de espera)
  mandarPantalla(j.id, PANTALLA_DENTRO);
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
    antes.conectado = true;
  } else {
    jugadores.set(j.id, { id: j.id, nombre: j.nombre, color: j.color, conectado: true, puntos: 0 });
  }
  avisarMinijuego('alVolverJugador', j.id);
  // En la sala de espera le recordamos que está dentro
  // (en otras fases el servidor ya le reenvía su última pantalla)
  if (fase === 'SALA_ESPERA') mandarPantalla(j.id, PANTALLA_DENTRO);
  pintarJugadores();
}

function alRecibirInput({ id, datos }) {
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
    rondasPorPartida = modLista.RONDAS_POR_PARTIDA || 6;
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
      return { carpeta, modulo };
    } catch (error) {
      console.error(`💥 El minijuego "${carpeta}" no ha cargado:`, error);
      return { carpeta, error: mensajeDeError(error) };
    }
  }));

  minijuegosValidos = resultados.filter((r) => r.modulo);
  minijuegosRotos.push(...resultados.filter((r) => !r.modulo));
  pintarModoPruebas();
}

let rondasPorPartida = 6;
const promesaCarga = cargarMinijuegos();

// =============================================================
//  SALA DE ESPERA
// =============================================================

function irASalaEspera() {
  mostrarFase('SALA_ESPERA');
  emitir('estado-sala', { abierta: true });
  mandarPantalla('todos', PANTALLA_DENTRO);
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
      const bola = document.createElement('span');
      bola.className = 'bola';
      const nombre = document.createElement('span');
      nombre.className = 'nombre';
      li.append(bola, nombre);
      lista.appendChild(li);
      elementosJugador.set(j.id, li);
    }
    li.querySelector('.nombre').textContent = j.nombre; // textContent: nunca innerHTML con nombres
    li.style.setProperty('--color', hexDeColor(j.color));
    li.classList.toggle('desconectado', !j.conectado);
  }

  $('contador-jugadores').textContent = `${jugadores.size}/${MAX_JUGADORES}`;
  $('sala-vacia').hidden = jugadores.size > 0;
  actualizarBotonesSala();
}

function actualizarBotonesSala() {
  const n = conectados().length;
  const hayJuegos = minijuegosValidos.length > 0;

  $('boton-empezar').disabled = !(n >= 2 && hayJuegos);
  $('boton-probar').disabled = !(n >= 1 && hayJuegos);

  let pista = '';
  if (!hayJuegos) pista = '⚠️ No hay ningún minijuego que funcione (mira "Modo pruebas")';
  else if (n < 2) pista = 'Hacen falta al menos 2 jugadores para empezar';
  $('pista-empezar').textContent = pista;
}

function pintarModoPruebas() {
  // Desplegable con los minijuegos que han cargado bien
  const select = $('select-minijuego');
  select.replaceChildren();
  for (const { carpeta, modulo } of minijuegosValidos) {
    const opcion = document.createElement('option');
    opcion.value = carpeta;
    opcion.textContent = `${modulo.nombre || carpeta} (${carpeta})`;
    select.appendChild(opcion);
  }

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
}
pintarUrls();

// Botones de la sala
$('boton-empezar').addEventListener('click', () => empezarPartida(false));

$('boton-probar').addEventListener('click', () => {
  const carpeta = $('select-minijuego').value;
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

// modoPrueba = true → se juega solo el minijuego de esa carpeta
function empezarPartida(modoPrueba, carpeta) {
  if (minijuegosValidos.length === 0) return;

  emitir('estado-sala', { abierta: false }); // ya no entra gente nueva
  for (const j of jugadores.values()) j.puntos = 0;

  let lista;
  if (modoPrueba) {
    lista = minijuegosValidos.filter((m) => m.carpeta === carpeta);
    if (lista.length === 0) return;
  } else {
    lista = barajar(minijuegosValidos).slice(0, rondasPorPartida);
  }

  partida = { lista, indice: 0, modoPrueba };
  iniciarRonda();
}

// ----------------------------- INTRO -----------------------------
function iniciarRonda() {
  // Si no queda nadie conectado, no tiene sentido seguir
  if (conectados().length === 0) {
    volverASala();
    return;
  }

  const { modulo, carpeta } = partida.lista[partida.indice];
  mostrarFase('INTRO');

  $('intro-ronda').textContent = partida.modoPrueba
    ? '🧪 Modo prueba'
    : `Ronda ${partida.indice + 1} de ${partida.lista.length}`;
  $('intro-nombre').textContent = modulo.nombre || carpeta;
  $('intro-instrucciones').textContent = modulo.instrucciones || '';
  $('intro-autor').textContent = modulo.autor ? `Hecho por ${modulo.autor}` : '';

  mandarPantalla('todos', PANTALLA_MIRA_TELE);

  // Cuenta atrás grande: 5, 4, 3, 2, 1… ¡a jugar!
  let quedan = SEGUNDOS_INTRO;
  pintarCuentaIntro(quedan);
  faseIntervalo(() => {
    quedan--;
    if (quedan <= 0) jugarRonda(); // mostrarFase('JUGANDO') cancela este intervalo
    else pintarCuentaIntro(quedan);
  }, 1000);
}

function pintarCuentaIntro(n) {
  const el = $('intro-cuenta');
  el.textContent = n;
  // Truco para reiniciar la animación CSS de "latido"
  el.classList.remove('late');
  void el.offsetWidth;
  el.classList.add('late');
}

// ----------------------------- JUGANDO -----------------------------
async function jugarRonda() {
  const { modulo } = partida.lista[partida.indice];
  mostrarFase('JUGANDO');
  contenedor.replaceChildren();
  contenedor.removeAttribute('style');
  vaciarHud();

  // Jugadores de esta ronda: los conectados ahora mismo, en el formato del contrato
  const jugadoresRonda = conectados().map((j) => ({
    id: j.id,
    nombre: j.nombre,
    color: hexDeColor(j.color),
    indiceColor: j.color,
  }));

  const ronda = {
    modulo,
    listo: false,          // true cuando empezar() ha terminado
    terminado: false,
    timeouts: new Set(),   // temporizadores creados con ctx.esperar
    intervalos: new Set(), // intervalos de ctx.cuentaAtras
    idsJugadores: new Set(jugadoresRonda.map((j) => j.id)),
  };
  ronda.ctx = crearCtx(ronda, jugadoresRonda);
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
}

// Crea el objeto ctx que recibe el minijuego (ver CLAUDE.md)
function crearCtx(ronda, jugadoresRonda) {
  return {
    contenedor,
    jugadores: jugadoresRonda,
    colores: COLORES,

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

  // 4. Sumar los puntos (solo números de verdad, redondeados)
  const sumados = {};
  for (const j of jugadores.values()) {
    const n = Math.round(Number(puntosRonda[j.id]));
    sumados[j.id] = Number.isFinite(n) ? n : 0;
    j.puntos += sumados[j.id];
  }

  mostrarResultados(sumados);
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
function mostrarResultados(sumados) {
  mostrarFase('RESULTADOS');

  const { modulo, carpeta } = partida.lista[partida.indice];
  const nombreJuego = modulo.nombre || carpeta;
  $('resultados-titulo').textContent = partida.modoPrueba
    ? '🧪 Modo prueba'
    : `Ronda ${partida.indice + 1} de ${partida.lista.length}`;
  $('resultados-subtitulo').textContent = nombreJuego;

  // Tabla ordenada por puntos totales
  const tbody = $('tabla-resultados');
  tbody.replaceChildren();
  ordenadosPorPuntos().forEach((j, i) => {
    const fila = document.createElement('tr');
    fila.style.setProperty('--color', hexDeColor(j.color));
    fila.style.animationDelay = `${i * 0.08}s`;
    if (!j.conectado) fila.classList.add('desconectado');

    const celdaPos = document.createElement('td');
    celdaPos.textContent = i + 1;

    const celdaNombre = document.createElement('td');
    celdaNombre.className = 'celda-nombre';
    const bola = document.createElement('span');
    bola.className = 'bola';
    const nombre = document.createElement('span');
    nombre.textContent = j.nombre;
    celdaNombre.append(bola, nombre);

    const celdaRonda = document.createElement('td');
    const ganados = sumados[j.id] || 0;
    celdaRonda.className = ganados > 0 ? 'mas-puntos' : 'sin-puntos';
    const textoGanados = ganados >= 0 ? `+${ganados}` : String(ganados);
    celdaRonda.textContent = textoGanados;

    const celdaTotal = document.createElement('td');
    celdaTotal.className = 'total';
    celdaTotal.textContent = j.puntos;

    fila.append(celdaPos, celdaNombre, celdaRonda, celdaTotal);
    tbody.appendChild(fila);

    // Cada móvil ve lo que ha ganado
    mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: ganados > 0 ? '🎉' : '😅',
      texto: `${textoGanados} puntos`,
    });
  });

  // Botón de seguir
  const boton = $('boton-siguiente');
  if (partida.modoPrueba) {
    // En modo prueba no avanza solo: se puede repetir el mismo minijuego
    boton.textContent = '🔁 Repetir';
  } else {
    let quedan = SEGUNDOS_RESULTADOS;
    boton.textContent = `Siguiente ▶ (${quedan})`;
    faseIntervalo(() => {
      quedan--;
      if (quedan <= 0) siguiente();
      else boton.textContent = `Siguiente ▶ (${quedan})`;
    }, 1000);
  }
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
  const ordenados = ordenadosPorPuntos();

  // Posición de cada uno (si empatan a puntos, comparten puesto)
  const posicion = (j) => 1 + ordenados.filter((o) => o.puntos > j.puntos).length;

  // Podio: el 2º a la izquierda, el 1º en el centro y el 3º a la derecha
  const podio = $('podio');
  podio.replaceChildren();
  for (const indice of [1, 0, 2]) {
    const j = ordenados[indice];
    if (!j) continue;
    const pos = posicion(j);

    const columna = document.createElement('div');
    columna.className = `escalon escalon-${indice + 1}`;
    columna.style.setProperty('--color', hexDeColor(j.color));

    const medalla = document.createElement('div');
    medalla.className = 'medalla';
    medalla.textContent = MEDALLAS[pos] || '';

    const nombre = document.createElement('div');
    nombre.className = 'nombre-podio';
    nombre.textContent = j.nombre;

    const puntos = document.createElement('div');
    puntos.className = 'puntos-podio';
    puntos.textContent = `${j.puntos} pts`;

    const bloque = document.createElement('div');
    bloque.className = 'bloque';
    bloque.textContent = pos;

    columna.append(medalla, nombre, puntos, bloque);
    podio.appendChild(columna);
  }

  // El resto, en una lista debajo
  const resto = $('resto-podio');
  resto.replaceChildren();
  ordenados.slice(3).forEach((j) => {
    const li = document.createElement('li');
    li.style.setProperty('--color', hexDeColor(j.color));
    const pos = document.createElement('span');
    pos.className = 'pos';
    pos.textContent = `${posicion(j)}º`;
    const bola = document.createElement('span');
    bola.className = 'bola';
    const nombre = document.createElement('span');
    nombre.textContent = j.nombre;
    const puntos = document.createElement('span');
    puntos.className = 'puntos-resto';
    puntos.textContent = `${j.puntos} pts`;
    li.append(pos, bola, nombre, puntos);
    resto.appendChild(li);
  });

  // Cada móvil ve en qué puesto ha quedado
  for (const j of ordenados) {
    const pos = posicion(j);
    mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: MEDALLAS[pos] || '👏',
      texto: `¡Has quedado ${pos}º con ${j.puntos} puntos!`,
    });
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

// Esc durante la intro o un minijuego → volver a la sala sin puntos
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && (fase === 'INTRO' || fase === 'JUGANDO')) {
    volverASala();
  }
});
