// =============================================================
//  MANDO DEL MÓVIL (main.js)
//  - Vista "entrar": escribir código de sala + nombre y elegir avatar.
//  - Vista "juego": enseña el mando que le diga la tele.
//  El móvil NO tiene lógica de juego: solo envía lo que pulsa el
//  jugador y enseña lo que la tele le manda (ver CLAUDE.md).
// =============================================================

import { COLORES } from '/comun/colores.js';
import { AVATARES, avatarDe, rutaAvatar, avatarAlAzar, esFoto } from '/comun/avatares.js';
import { pedirFoto } from './foto-avatar.js';
import { ponerIconos } from '/comun/iconos.js';

// ---------- Registro de mandos ----------
// Cada tipo de pantalla que puede mandar la tele tiene su archivo
// en /movil/mandos/<tipo>.js.
//
// CÓMO AÑADIR UN TIPO NUEVO:
//   1. Crea public/movil/mandos/<tipo>.js con:
//        export default function (contenedor, pantalla, enviar) {
//          // ...crea tus elementos dentro de "contenedor"...
//          return { destruir() { /* quita intervalos, listeners... */ } };
//        }
//      (opcional) si además devuelve actualizar(pantalla), cuando llega otra
//      pantalla del MISMO tipo se llama a actualizar en vez de crearlo de nuevo
//      (así no parpadea ni pierde el scroll; lo usa el mando "sala").
//   2. Impórtalo aquí arriba:   import miMando from './mandos/mi-mando.js';
//   3. Añádelo al objeto MANDOS: { espera, botones, ..., miMando }
//   4. Apúntalo en la tabla de mandos de CLAUDE.md (¡avisa al grupo!).
import espera from './mandos/espera.js';
import botones from './mandos/botones.js';
import texto from './mandos/texto.js';
import joystick from './mandos/joystick.js';
import dibujo from './mandos/dibujo.js';
import equilibrio from './mandos/equilibrio.js';
import camara from './mandos/camara.js';
import frente from './mandos/frente.js';
import agitar from './mandos/agitar.js';
import duelo from './mandos/duelo.js';
import sala from './mandos/sala.js';

ponerIconos(); // desde aquí, los emojis salen con nuestros dibujos

const MANDOS = { espera, botones, texto, joystick, dibujo, equilibrio, camara, frente, agitar, duelo, sala };

// ---------- Elementos de la página ----------
const vistaEntrar = document.getElementById('vista-entrar');
const vistaJuego = document.getElementById('vista-juego');
const formEntrar = document.getElementById('form-entrar');
const inputCodigo = document.getElementById('input-codigo');
const inputNombre = document.getElementById('input-nombre');
const botonEntrar = document.getElementById('boton-entrar');
const errorEntrar = document.getElementById('error-entrar');
const nombreJugador = document.getElementById('nombre-jugador');
const avatarJugador = document.getElementById('avatar-jugador');
const selectorAvatar = document.getElementById('selector-avatar');
const botonSalir = document.getElementById('boton-salir');
const avisoTele = document.getElementById('aviso-tele');
const zonaMando = document.getElementById('zona-mando');

// ---------- Estado ----------
// La sesión se guarda en sessionStorage: es POR PESTAÑA. Así sobrevive a recargar
// o bloquear el móvil, y en el PC cada pestaña puede ser un jugador distinto para probar.
// En localStorage (todo el móvil) se recuerda el nombre, para rellenarlo la próxima vez, y la
// última sesión: si cierras la pestaña y vuelves a escanear el QR, la sala sabe que eres tú.
const CLAVE_SESION = 'juegoparty-sesion';
const CLAVE_NOMBRE = 'juegoparty-nombre';
const CLAVE_AVATAR = 'juegoparty-avatar';
const CLAVE_FOTO = 'juegoparty-foto';   // la foto de tu cara, si te has hecho una
const CLAVE_ULTIMA = 'juegoparty-ultima';
let sesion = leerSesion();      // { codigo, nombre, token, avatar } o null
let miFoto = leerFoto();        // la foto hecha con el móvil (o null)
let avatarElegido = leerAvatar(); // id del avatar elegido (ver /comun/avatares.js) o la foto
let unido = false;              // ¿estamos dentro de una sala ahora mismo?
let primeraConexion = true;     // la primera vez que conecta el socket
let mandoActual = null;         // el mando que se está enseñando ({ destruir })
let wakeLock = null;            // para que la pantalla no se apague

// Código que viene en la dirección: http://...:3000/?sala=ABCD
const salaDeLaURL = limpiarCodigo(new URLSearchParams(location.search).get('sala') || '');

// ---------- Conexión con el servidor ----------
// "io" lo crea /socket.io/socket.io.js (cargado antes en movil.html).
const socket = io();

// Lo que usan los mandos para mandar cosas a la tele.
const enviar = (datos) => socket.emit('input', datos);

// =============================================================
//  SESIÓN (se guarda en el móvil para poder volver si se recarga)
// =============================================================
function leerSesion() {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
    if (guardada && typeof guardada === 'object') return guardada;
    // Pestaña nueva: solo recordamos el nombre (sin token ni sala).
    const nombre = localStorage.getItem(CLAVE_NOMBRE);
    if (nombre) return { codigo: '', nombre, token: '' };
  } catch (e) {
    // Si no se puede leer (modo privado, datos raros...) no pasa nada.
  }
  return null;
}

// El avatar de la última vez (de esta pestaña o, si no, del móvil).
// La primera vez, uno al azar. Si ya no existe (lo han quitado de la lista), otro.
function leerAvatar() {
  let id = sesion && sesion.avatar;
  try {
    if (!id) id = localStorage.getItem(CLAVE_AVATAR);
  } catch (e) { /* da igual */ }
  return esFoto(id) || AVATARES.some((a) => a.id === id) ? id : avatarAlAzar();
}

// La última foto que se ha hecho en este móvil. Solo se guarda aquí.
function leerFoto() {
  let foto = sesion && sesion.avatar;
  try {
    foto = localStorage.getItem(CLAVE_FOTO) || foto;
  } catch (e) { /* da igual */ }
  return esFoto(foto) ? foto : null;
}

function guardarSesion(datos) {
  sesion = datos;
  try {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
    if (datos.codigo) localStorage.setItem(CLAVE_ULTIMA, JSON.stringify(datos));
    if (datos.nombre) localStorage.setItem(CLAVE_NOMBRE, datos.nombre);
    // El que ha elegido él. (Si sustituye a otro a media partida, juega con la cara de ese,
    // pero no se la queda para la próxima vez.)
    if (datos.avatar) localStorage.setItem(CLAVE_AVATAR, datos.avatar);
  } catch (e) {
    // Sin localStorage no podremos reconectar solos, pero se puede jugar.
  }
}

// Olvida la sala, pero recuerda el nombre y el token para la próxima vez.
function olvidarSala() {
  if (sesion) guardarSesion({ ...sesion, codigo: '' });
}

// Texto aleatorio que identifica a este móvil.
// (No usamos crypto.randomUUID porque no funciona en http dentro del WiFi.)
function crearToken() {
  return Math.random().toString(36).slice(2) +
         Math.random().toString(36).slice(2) +
         Date.now().toString(36);
}

// El de esta pestaña. Si es nueva, pero este móvil ya estaba en esa sala con ese nombre, el de entonces.
function miToken(codigo, nombre) {
  if (sesion && sesion.token) return sesion.token;
  try {
    const ultima = JSON.parse(localStorage.getItem(CLAVE_ULTIMA));
    if (ultima && ultima.codigo === codigo && ultima.nombre.toLowerCase() === nombre.toLowerCase()) return ultima.token;
  } catch (e) { /* no hay ninguna guardada */ }
  return crearToken();
}

// =============================================================
//  VISTA "ENTRAR"
// =============================================================

// Deja solo letras A-Z, en mayúsculas y como mucho 4.
function limpiarCodigo(texto) {
  return String(texto).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
}

// Rellenar el formulario: código de la URL o de la última vez, y el nombre.
inputCodigo.value = salaDeLaURL || (sesion && sesion.codigo) || '';
inputNombre.value = (sesion && sesion.nombre) || '';

// Si viene del QR de la tele, el código ya está puesto: solo falta el nombre.
if (salaDeLaURL) {
  document.getElementById('subtitulo-entrar').textContent = `Sala ${salaDeLaURL} ✅ Escribe tu nombre y elige avatar`;
  if (!inputNombre.value) inputNombre.focus();
}

// ---------- Elegir avatar ----------
// Un botón con la imagen de cada avatar; el elegido sale marcado.
function pintarSelectorAvatar() {
  selectorAvatar.replaceChildren();
  for (const avatar of AVATARES) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'opcion-avatar';
    boton.setAttribute('role', 'radio');
    boton.setAttribute('aria-label', avatar.nombre);
    boton.dataset.id = avatar.id;
    const imagen = document.createElement('img');
    imagen.src = rutaAvatar(avatar.id);
    imagen.alt = avatar.nombre;
    imagen.draggable = false;
    boton.append(imagen);
    boton.addEventListener('click', () => elegirAvatar(avatar.id));
    selectorAvatar.append(boton);
  }
  marcarAvatar();
}

function elegirAvatar(id) {
  avatarElegido = esFoto(id) ? id : avatarDe(id).id;
  try { localStorage.setItem(CLAVE_AVATAR, avatarElegido); } catch (e) { /* da igual */ }
  marcarAvatar();
}

// El botón de la foto: la primera vez abre la cámara. Si ya hay foto, la elige;
// y si ya estaba elegida, se hace otra.
const botonFoto = document.getElementById('boton-foto');
botonFoto.addEventListener('click', async () => {
  if (miFoto && avatarElegido !== miFoto) {
    elegirAvatar(miFoto);
    return;
  }
  const foto = await pedirFoto();
  if (!foto) return;
  miFoto = foto;
  try { localStorage.setItem(CLAVE_FOTO, foto); } catch (e) { /* valdrá para esta vez */ }
  elegirAvatar(foto);
});

function marcarAvatar() {
  for (const boton of selectorAvatar.children) {
    const elegido = boton.dataset.id === avatarElegido;
    boton.classList.toggle('elegido', elegido);
    boton.setAttribute('aria-checked', elegido ? 'true' : 'false');
  }
  const conFoto = Boolean(miFoto) && avatarElegido === miFoto;
  botonFoto.classList.toggle('elegido', conFoto);
  botonFoto.setAttribute('aria-pressed', conFoto ? 'true' : 'false');
  const miniatura = document.getElementById('miniatura-foto');
  miniatura.hidden = !miFoto;
  if (miFoto) miniatura.src = miFoto;
  document.getElementById('texto-foto').textContent = !miFoto ? '📷 Hazte una foto' : conFoto ? '🔁 Repetir la foto' : 'Usar mi foto';
}

pintarSelectorAvatar();

// Mientras escribe el código, lo vamos limpiando.
inputCodigo.addEventListener('input', () => {
  inputCodigo.value = limpiarCodigo(inputCodigo.value);
});

formEntrar.addEventListener('submit', (evento) => {
  evento.preventDefault(); // que no recargue la página

  const codigo = limpiarCodigo(inputCodigo.value);
  const nombre = inputNombre.value.trim().slice(0, 12);

  if (codigo.length !== 4) return enseñarError('El código tiene 4 letras');
  if (!nombre) return enseñarError('Escribe tu nombre');
  if (!socket.connected) return enseñarError('Conectando con el servidor… prueba otra vez en un momento');

  unirse(codigo, nombre, false);
});

function enseñarError(texto) {
  errorEntrar.textContent = texto || '';
}

// Volver a la pantalla de entrar (al salir, si se cierra la sala, etc.)
function volverAEntrar(mensajeError) {
  unido = false;
  quitarMando();
  liberarWakeLock();
  avisoTele.classList.add('oculto');
  vistaJuego.classList.add('oculto');
  vistaEntrar.classList.remove('oculto');
  botonEntrar.disabled = false;
  if (sesion) {
    inputNombre.value = sesion.nombre || inputNombre.value;
    if (sesion.codigo) inputCodigo.value = sesion.codigo;
  }
  enseñarError(mensajeError || '');
}

// =============================================================
//  UNIRSE A LA SALA
//  silencioso = true → es un reintento automático (recarga o
//  reconexión): si falla no enseñamos el error.
// =============================================================
function unirse(codigo, nombre, silencioso) {
  const token = miToken(codigo, nombre);
  botonEntrar.disabled = true;
  if (!silencioso) enseñarError('');

  // timeout: si en 8 s no contesta el servidor, nos avisa con "err".
  const avatar = avatarElegido;
  // solo: true = lo intenta el móvil solo, sin que nadie haya pulsado «Entrar»
  socket.timeout(8000).emit('unirse', { codigo, nombre, token, avatar, solo: silencioso }, (err, res) => {
    botonEntrar.disabled = false;

    if (err || !res || !res.ok) {
      const mensaje = err
        ? 'El servidor no contesta. Prueba otra vez.'
        : (res && res.error) || 'No se ha podido entrar';
      volverAEntrar(silencioso ? '' : mensaje);
      return;
    }

    // ¡Dentro! Guardamos la sesión para poder volver si se recarga.
    guardarSesion({ codigo: res.codigo || codigo, nombre: res.nombre || nombre, token, avatar });
    unido = true;

    ponerMiColor(res.color);
    nombreJugador.textContent = res.nombre || nombre;
    avatarJugador.src = rutaAvatar(res.avatar || avatar);
    avatarJugador.alt = '';
    avisoTele.classList.toggle('oculto', res.teleConectada !== false);

    vistaEntrar.classList.add('oculto');
    vistaJuego.classList.remove('oculto');
    enseñarError('');

    // Si la tele todavía no nos ha mandado nada, enseñamos "Mira la tele".
    if (!mandoActual) mostrarPantalla({ tipo: 'espera' });

    pedirWakeLock();
  });
}

// Pone el color del jugador en la variable CSS --mi-color
// (y un color de texto que se lea bien encima).
function ponerMiColor(indice) {
  const color = COLORES[indice] || COLORES[0];
  const raiz = document.documentElement.style;
  raiz.setProperty('--mi-color', color.hex);
  raiz.setProperty('--mi-color-texto', esColorClaro(color.hex) ? '#111' : '#fff');
}

// ¿Es un color claro? (para decidir si el texto encima va negro o blanco)
function esColorClaro(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

// =============================================================
//  EVENTOS DEL SERVIDOR
// =============================================================
socket.on('connect', () => {
  if (unido && sesion) {
    // Se había caído la conexión y ha vuelto: volvemos a entrar solos.
    unirse(sesion.codigo, sesion.nombre, true);
  } else if (primeraConexion && sesion && sesion.codigo && sesion.nombre &&
             (!salaDeLaURL || salaDeLaURL === sesion.codigo)) {
    // Acabamos de abrir/recargar la página y estábamos en una sala.
    unirse(sesion.codigo, sesion.nombre, true);
  }
  primeraConexion = false;
});

// La tele nos manda qué mando enseñar.
socket.on('pantalla', (pantalla) => mostrarPantalla(pantalla));

socket.on('tele-desconectada', () => avisoTele.classList.remove('oculto'));
socket.on('tele-vuelve', () => avisoTele.classList.add('oculto'));

socket.on('sala-cerrada', () => {
  olvidarSala();
  volverAEntrar('La sala se ha cerrado');
});

// Este mismo jugador se ha conectado desde otra pestaña/móvil.
// Volvemos a entrar y NO reintentamos solos (si no, se pelearían).
socket.on('reemplazado', () => {
  volverAEntrar('Alguien ha entrado con tu nombre desde otro móvil');
});

// =============================================================
//  BOTÓN SALIR
// =============================================================
// Sin la alerta del navegador: el primer toque convierte la ✕ en «¿Salir?» (en rojo)
// y solo un segundo toque en 3 segundos te saca. Si no, vuelve a ser la ✕.
let tiempoSalir = null;
function cancelarSalir() {
  clearTimeout(tiempoSalir);
  tiempoSalir = null;
  botonSalir.classList.remove('confirmando');
  botonSalir.textContent = '✕';
  botonSalir.setAttribute('aria-label', 'Salir');
}
botonSalir.addEventListener('click', () => {
  if (!tiempoSalir) {
    botonSalir.classList.add('confirmando');
    botonSalir.textContent = '¿Salir?';
    botonSalir.setAttribute('aria-label', 'Toca otra vez para salir de la partida');
    tiempoSalir = setTimeout(cancelarSalir, 3000);
    return;
  }
  cancelarSalir();
  socket.emit('salir');
  olvidarSala();
  volverAEntrar('');
});

// =============================================================
//  MANDOS: enseñar la pantalla que manda la tele
// =============================================================
function quitarMando() {
  if (mandoActual) {
    try {
      mandoActual.destruir();
    } catch (e) {
      console.error('Error al destruir el mando:', e);
    }
  }
  mandoActual = null;
  zonaMando.replaceChildren(); // vacía la zona
}

function mostrarPantalla(pantalla) {
  // Mismo tipo que el que hay y el mando sabe actualizarse: no lo recreamos
  if (mandoActual && typeof mandoActual.actualizar === 'function' && pantalla?.tipo === zonaMando.dataset.tipo) {
    try {
      mandoActual.actualizar(pantalla);
      return;
    } catch (e) {
      console.error('Error al actualizar el mando "' + pantalla.tipo + '":', e);
    }
  }
  quitarMando();

  let datos = pantalla && typeof pantalla === 'object' ? pantalla : { tipo: 'espera' };
  let crearMando = MANDOS[datos.tipo];

  // Tipo que no conocemos → enseñamos "espera" con un aviso.
  if (!crearMando) {
    console.warn('Tipo de mando desconocido:', datos.tipo);
    crearMando = MANDOS.espera;
    datos = {
      tipo: 'espera',
      emoji: '🤔',
      texto: 'Este mando todavía no existe ("' + datos.tipo + '"). Mira la tele',
    };
  }

  // Para poder cambiar estilos según el tipo (data-tipo="botones"...).
  zonaMando.dataset.tipo = datos.tipo;

  try {
    mandoActual = crearMando(zonaMando, datos, enviar);
  } catch (e) {
    console.error('Error al crear el mando "' + datos.tipo + '":', e);
    zonaMando.replaceChildren();
    mandoActual = MANDOS.espera(zonaMando, { emoji: '⚠️', texto: 'Algo ha fallado. Mira la tele' }, enviar);
  }

  // Pequeña vibración para avisar de que ha cambiado el mando.
  // (Solo si el jugador ya ha tocado la pantalla: si no, el navegador lo bloquea.)
  if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(25);
}

// =============================================================
//  PANTALLA SIEMPRE ENCENDIDA (Wake Lock)
//  En http (sin "s") no funciona y no pasa nada.
// =============================================================
async function pedirWakeLock() {
  try {
    if (navigator.wakeLock && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) {
    wakeLock = null;
  }
}

function liberarWakeLock() {
  try {
    if (wakeLock) wakeLock.release();
  } catch (e) {
    // da igual
  }
  wakeLock = null;
}

// Al volver a la pestaña el navegador suelta el Wake Lock: lo pedimos otra vez.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && unido) pedirWakeLock();
});

// Sin menú de "mantener pulsado" (copiar, guardar imagen...) en el mando.
document.addEventListener('contextmenu', (evento) => evento.preventDefault());
