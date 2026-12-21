// =============================================================
//  MANDO "dibujo": un lienzo para dibujar con el dedo
//  Opciones:
//    pantalla.titulo  (opcional)
//    pantalla.colores (opcional) lista de colores, p. ej. ['#000000', '#ff4757']
//    pantalla.fondo   (opcional) color del papel, por defecto blanco
//    pantalla.boton   (opcional) texto del botón de enviar ('✅ ¡Listo!')
//                     o false para no ponerlo (solo tiene sentido con enVivo)
//    pantalla.enVivo  (opcional, false) enviar el dibujo MIENTRAS se dibuja
//    pantalla.unaVez  (opcional, true) tras enviar, ya no se puede dibujar
//  Envía:
//    { accion: 'dibujo', trazos }  al pulsar el botón (el dibujo entero)
//    y si enVivo:
//    { accion: 'trazo', id, color, grosor, puntos }  trozos nuevos, unas 12 veces/s
//    { accion: 'deshacer' }  y  { accion: 'borrar' }
//  El formato de los trazos está explicado en /comun/dibujo.js.
//  En la tele, crearLienzo() de /comun/dibujo.js lo entiende todo.
//  Funciona con el dedo y también con el ratón (para probar en el PC).
// =============================================================
import { pintarTodo, pintarTrazo } from '/comun/dibujo.js';

const COLORES_POR_DEFECTO = [
  '#1e1e1e', '#ff4757', '#ffa502', '#ffd32a', '#2ed573',
  '#1e90ff', '#8e44ad', '#ff6b81', '#8b5a2b',
];
// Grosores: fino, medio y gordo (parte del ancho del lienzo)
const GROSORES = [0.012, 0.03, 0.07];
const DISTANCIA_MINIMA = 0.004; // si el dedo se mueve menos, no guardamos el punto
const CADA_MS = 80;             // en directo: cada cuánto enviamos lo nuevo
const MAX_PUNTOS = 8000;        // tope de puntos de todo el dibujo

export default function (contenedor, pantalla, enviar) {
  const fondo = pantalla.fondo || '#ffffff';
  const colores = Array.isArray(pantalla.colores) && pantalla.colores.length
    ? pantalla.colores
    : COLORES_POR_DEFECTO;
  const enVivo = pantalla.enVivo === true;
  const unaVez = pantalla.unaVez !== false;
  const textoBoton = pantalla.boton === false ? null : (pantalla.boton || '✅ ¡Listo!');

  // ---------- Estado ----------
  let trazos = [];          // el dibujo: [{ color, grosor, puntos }]
  let actual = null;        // el trazo que se está dibujando ahora
  let dedo = null;          // id del dedo/ratón que dibuja
  let color = colores[0];
  let grosor = GROSORES[1];
  let numeroTrazo = 0;      // para dar un id a cada trazo (en directo)
  let enviadosDelActual = 0;// puntos del trazo actual ya enviados (en directo)
  let bloqueado = false;    // tras enviar con unaVez
  let lado = 1;             // tamaño del canvas en píxeles

  // ---------- Elementos ----------
  const caja = document.createElement('div');
  caja.className = 'mando-dibujo';

  if (pantalla.titulo) {
    const titulo = document.createElement('h2');
    titulo.className = 'mando-titulo';
    titulo.textContent = pantalla.titulo;
    caja.append(titulo);
  }

  // El papel (el canvas va dentro de una caja que se ajusta al hueco)
  const zona = document.createElement('div');
  zona.className = 'zona-dibujo';
  const papel = document.createElement('div');
  papel.className = 'papel-dibujo';
  const canvas = document.createElement('canvas');
  const aviso = document.createElement('div');
  aviso.className = 'aviso-dibujo';
  aviso.hidden = true;
  papel.append(canvas, aviso);
  zona.append(papel);
  caja.append(zona);

  const pincel = canvas.getContext('2d');

  // Herramientas: colores (+ goma), grosores, deshacer y borrar
  const herramientas = document.createElement('div');
  herramientas.className = 'herramientas-dibujo';

  const filaColores = document.createElement('div');
  filaColores.className = 'fila-colores';
  const botonesColor = [];
  for (const c of [...colores, fondo]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'boton-color';
    b.style.background = c;
    if (c === fondo) {
      b.classList.add('goma');
      b.textContent = '🧽';
      b.title = 'Goma';
    }
    b.addEventListener('click', () => elegirColor(c));
    botonesColor.push({ b, c });
    filaColores.append(b);
  }

  const filaAcciones = document.createElement('div');
  filaAcciones.className = 'fila-acciones';
  const botonesGrosor = GROSORES.map((g, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'boton-herramienta boton-grosor';
    const punto = document.createElement('span');
    punto.className = 'punto-grosor';
    punto.style.width = punto.style.height = `${8 + i * 9}px`;
    b.append(punto);
    b.addEventListener('click', () => elegirGrosor(g));
    filaAcciones.append(b);
    return { b, g, punto };
  });
  const botonDeshacer = crearBoton('↩️', 'Deshacer', deshacer);
  const botonBorrar = crearBoton('🗑️', 'Borrar todo', borrarTodo);
  filaAcciones.append(botonDeshacer, botonBorrar);

  herramientas.append(filaColores, filaAcciones);
  caja.append(herramientas);

  let botonEnviar = null;
  if (textoBoton) {
    botonEnviar = document.createElement('button');
    botonEnviar.type = 'button';
    botonEnviar.className = 'boton-accion boton-enviar-dibujo';
    botonEnviar.textContent = textoBoton;
    botonEnviar.addEventListener('click', enviarDibujo);
    caja.append(botonEnviar);
  }

  contenedor.append(caja);

  function crearBoton(emoji, titulo, alPulsar) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'boton-herramienta';
    b.textContent = emoji;
    b.title = titulo;
    b.addEventListener('click', alPulsar);
    return b;
  }

  // ---------- Tamaño del canvas ----------
  // El canvas tiene que tener tantos píxeles como se ven en pantalla
  // (por la densidad del móvil), y al cambiar de tamaño se vuelve a pintar.
  function ajustarTamano() {
    const ancho = papel.clientWidth;
    if (!ancho) return;
    lado = Math.round(ancho * (window.devicePixelRatio || 1));
    canvas.width = lado;
    canvas.height = lado;
    pintarTodo(pincel, trazos, lado, fondo);
  }
  const observador = new ResizeObserver(ajustarTamano);
  observador.observe(papel);

  // ---------- Herramientas ----------
  function elegirColor(c) {
    color = c;
    for (const { b, c: suyo } of botonesColor) b.classList.toggle('elegido', suyo === c);
    // El punto de los grosores se pinta del color elegido (la goma, en gris)
    for (const { punto } of botonesGrosor) punto.style.background = c === fondo ? '#888' : c;
  }

  function elegirGrosor(g) {
    grosor = g;
    for (const { b, g: suyo } of botonesGrosor) b.classList.toggle('elegido', suyo === g);
  }

  function deshacer() {
    if (bloqueado || actual || trazos.length === 0) return;
    trazos.pop();
    pintarTodo(pincel, trazos, lado, fondo);
    if (enVivo) enviar({ accion: 'deshacer' });
    actualizarBotones();
  }

  function borrarTodo() {
    if (bloqueado || actual || trazos.length === 0) return;
    trazos = [];
    pintarTodo(pincel, trazos, lado, fondo);
    if (enVivo) enviar({ accion: 'borrar' });
    actualizarBotones();
  }

  function actualizarBotones() {
    const vacio = trazos.length === 0;
    botonDeshacer.disabled = bloqueado || vacio;
    botonBorrar.disabled = bloqueado || vacio;
    if (botonEnviar) botonEnviar.disabled = bloqueado;
  }

  function totalPuntos() {
    let n = 0;
    for (const t of trazos) n += t.puntos.length / 2;
    return n;
  }

  // ---------- Dibujar con el dedo ----------
  // Pasa la posición del dedo a 0..1 (dentro del papel)
  function posicion(evento) {
    const rect = canvas.getBoundingClientRect();
    const x = (evento.clientX - rect.left) / rect.width;
    const y = (evento.clientY - rect.top) / rect.height;
    const redondear = (n) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
    return [redondear(x), redondear(y)];
  }

  canvas.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    if (bloqueado || dedo !== null) return;
    if (totalPuntos() >= MAX_PUNTOS) return avisar('¡El dibujo está lleno!');
    dedo = evento.pointerId;
    // Capturar el dedo: aunque salga del papel, seguimos recibiendo sus movimientos
    try { canvas.setPointerCapture(evento.pointerId); } catch (e) { /* si no se puede, da igual */ }

    numeroTrazo++;
    enviadosDelActual = 0;
    actual = { color, grosor, puntos: posicion(evento) };
    trazos.push(actual);
    pintarTrazo(pincel, actual, lado);
    actualizarBotones();
  });

  canvas.addEventListener('pointermove', (evento) => {
    if (evento.pointerId !== dedo || !actual) return;
    // En móviles, un movimiento puede traer varios puntos juntos: los cogemos todos
    const eventos = evento.getCoalescedEvents ? evento.getCoalescedEvents() : [evento];
    const antes = actual.puntos.length / 2;
    for (const e of eventos.length ? eventos : [evento]) {
      const [x, y] = posicion(e);
      const p = actual.puntos;
      const ultimoX = p[p.length - 2];
      const ultimoY = p[p.length - 1];
      if (Math.hypot(x - ultimoX, y - ultimoY) < DISTANCIA_MINIMA) continue;
      if (totalPuntos() >= MAX_PUNTOS) break;
      p.push(x, y);
    }
    pintarTrazo(pincel, actual, lado, antes); // solo lo nuevo
  });

  const alSoltar = (evento) => {
    if (evento.pointerId !== dedo) return;
    dedo = null;
    if (enVivo) mandarLoNuevo(); // que llegue el final del trazo
    actual = null;
    actualizarBotones();
  };
  canvas.addEventListener('pointerup', alSoltar);
  canvas.addEventListener('pointercancel', alSoltar);
  canvas.addEventListener('lostpointercapture', alSoltar);

  // ---------- En directo: enviar los puntos nuevos ----------
  function mandarLoNuevo() {
    if (!actual) return;
    const nuevos = actual.puntos.slice(enviadosDelActual * 2);
    if (nuevos.length === 0) return;
    enviadosDelActual = actual.puntos.length / 2;
    enviar({ accion: 'trazo', id: numeroTrazo, color: actual.color, grosor: actual.grosor, puntos: nuevos });
  }
  const intervalo = enVivo ? setInterval(mandarLoNuevo, CADA_MS) : null;

  // ---------- Enviar el dibujo entero ----------
  function enviarDibujo() {
    if (bloqueado) return;
    if (trazos.length === 0) {
      avisar('¡Dibuja algo primero! ✏️');
      papel.classList.remove('temblor');
      void papel.offsetWidth; // truco para que la animación vuelva a empezar
      papel.classList.add('temblor');
      return;
    }
    enviar({ accion: 'dibujo', trazos });
    navigator.vibrate?.(20);
    if (unaVez) {
      bloqueado = true;
      papel.classList.add('bloqueado');
      avisar('✅ ¡Enviado!', true);
      actualizarBotones();
    } else {
      avisar('✅ ¡Enviado!');
    }
  }

  // Un mensaje encima del papel (se va solo, salvo si "fijo")
  let temporizadorAviso = null;
  function avisar(texto, fijo = false) {
    clearTimeout(temporizadorAviso);
    aviso.textContent = texto;
    aviso.hidden = false;
    if (!fijo) temporizadorAviso = setTimeout(() => { aviso.hidden = true; }, 1500);
  }

  // Empezar con el primer color y el grosor medio
  elegirColor(color);
  elegirGrosor(grosor);
  actualizarBotones();

  return {
    destruir() {
      bloqueado = true;
      if (intervalo) clearInterval(intervalo);
      clearTimeout(temporizadorAviso);
      observador.disconnect();
    },
  };
}
