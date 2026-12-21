// =============================================================
//  DIBUJOS (compartido entre el móvil y la tele)
//
//  Un dibujo es una lista de TRAZOS. Un trazo es una línea hecha
//  sin levantar el dedo:
//    { color: '#ff4757', grosor: 0.03, puntos: [x0, y0, x1, y1, …] }
//  - Los puntos van de 0 a 1 (0,0 = arriba a la izquierda; 1,1 = abajo
//    a la derecha). Así el dibujo se ve igual en un móvil pequeño y en
//    la tele grande.
//  - grosor también va de 0 a 1: es la parte del ancho del lienzo
//    (0.03 = un 3 %).
//  El lienzo siempre es CUADRADO.
//
//  PARA LOS MINIJUEGOS (en la tele):
//    import { crearLienzo } from '/comun/dibujo.js';
//    const lienzo = crearLienzo();           // { canvas, recibir(datos), … }
//    ctx.contenedor.append(lienzo.canvas);   // dale tamaño con CSS
//    // y en alRecibirInput:
//    lienzo.recibir(datos);                  // entiende todo lo que envía el mando "dibujo"
// =============================================================

// Límites para que un móvil no pueda mandar algo gigante
const MAX_TRAZOS = 400;
const MAX_PUNTOS_TRAZO = 2000;
const GROSOR_MIN = 0.003;
const GROSOR_MAX = 0.2;

// ¿Es un color válido? Solo aceptamos '#rgb' o '#rrggbb'
const COLOR_VALIDO = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

// -------------------------------------------------------------
//  PINTAR (lo usan el móvil y la tele)
// -------------------------------------------------------------

// Dibuja un trazo en un canvas cuadrado de "lado" píxeles.
// desde = el primer punto que falta por dibujar (para ir pintando
// un trazo a trozos mientras llega); 0 = el trazo entero.
export function pintarTrazo(pincel, trazo, lado, desde = 0) {
  const p = trazo.puntos;
  const numPuntos = p.length / 2;
  if (numPuntos === 0 || desde >= numPuntos) return;

  pincel.strokeStyle = trazo.color;
  pincel.fillStyle = trazo.color;
  pincel.lineWidth = trazo.grosor * lado;
  pincel.lineCap = 'round';   // puntas redondas
  pincel.lineJoin = 'round';  // esquinas redondas

  // Un solo punto (un toque sin mover): un círculo
  if (numPuntos === 1) {
    pincel.beginPath();
    pincel.arc(p[0] * lado, p[1] * lado, (trazo.grosor * lado) / 2, 0, Math.PI * 2);
    pincel.fill();
    return;
  }

  // Empezamos un punto antes de "desde" para que el trozo nuevo quede unido
  const inicio = Math.max(0, desde - 1);
  pincel.beginPath();
  pincel.moveTo(p[inicio * 2] * lado, p[inicio * 2 + 1] * lado);
  for (let i = inicio + 1; i < numPuntos; i++) {
    pincel.lineTo(p[i * 2] * lado, p[i * 2 + 1] * lado);
  }
  pincel.stroke();
}

// Borra el canvas (con el color de fondo) y dibuja todos los trazos
export function pintarTodo(pincel, trazos, lado, fondo = '#ffffff') {
  pincel.fillStyle = fondo;
  pincel.fillRect(0, 0, lado, lado);
  for (const trazo of trazos) pintarTrazo(pincel, trazo, lado);
}

// -------------------------------------------------------------
//  COMPROBAR lo que llega de un móvil (¡nunca te fíes del todo!)
// -------------------------------------------------------------

// Devuelve un trazo limpio, o null si no vale
export function limpiarTrazo(trazo) {
  if (!trazo || typeof trazo !== 'object') return null;
  if (typeof trazo.color !== 'string' || !COLOR_VALIDO.test(trazo.color)) return null;
  const grosor = Number(trazo.grosor);
  if (!Number.isFinite(grosor)) return null;
  return {
    color: trazo.color,
    grosor: Math.min(GROSOR_MAX, Math.max(GROSOR_MIN, grosor)),
    puntos: limpiarPuntos(trazo.puntos, MAX_PUNTOS_TRAZO),
  };
}

// Devuelve una lista de puntos válidos (números de 0 a 1), como mucho "max" puntos
function limpiarPuntos(puntos, max) {
  if (!Array.isArray(puntos)) return [];
  const limpios = [];
  for (let i = 0; i + 1 < puntos.length && limpios.length < max * 2; i += 2) {
    const x = Number(puntos[i]);
    const y = Number(puntos[i + 1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    limpios.push(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)));
  }
  return limpios;
}

// Devuelve una lista de trazos limpia (para { accion: 'dibujo', trazos })
export function limpiarDibujo(trazos) {
  if (!Array.isArray(trazos)) return [];
  return trazos.slice(0, MAX_TRAZOS).map(limpiarTrazo).filter(Boolean);
}

// -------------------------------------------------------------
//  LIENZO PARA LA TELE
//  Crea un <canvas> que entiende lo que manda el mando "dibujo":
//    { accion: 'dibujo', trazos }      → el dibujo entero (al pulsar el botón)
//    { accion: 'trazo', id, color, grosor, puntos } → trozos en directo (enVivo)
//    { accion: 'deshacer' } / { accion: 'borrar' }   → en directo (enVivo)
//
//  opciones: { fondo: '#ffffff', resolucion: 800 }
//  (resolucion = píxeles del canvas por dentro; el tamaño en pantalla
//   se lo das tú con CSS, p. ej. canvas.style.width = '40vh')
//
//  Devuelve:
//    canvas          → el elemento <canvas> para meterlo donde quieras
//    trazos          → la lista de trazos que hay ahora
//    recibir(datos)  → dale lo que llega en alRecibirInput. Devuelve true
//                      si era algo de dibujo (y lo ha pintado).
//    borrar()        → dejarlo en blanco
//    cargar(trazos)  → poner un dibujo entero (p. ej. el de otro jugador)
//    aImagen()       → el dibujo como imagen ('data:image/png;base64,…')
// -------------------------------------------------------------
export function crearLienzo(opciones = {}) {
  const fondo = opciones.fondo || '#ffffff';
  const lado = opciones.resolucion || 800;

  const canvas = document.createElement('canvas');
  canvas.width = lado;
  canvas.height = lado;
  canvas.style.aspectRatio = '1';
  const pincel = canvas.getContext('2d');

  // Los trazos que se están dibujando en directo, por su id
  let enCurso = new Map();

  const lienzo = {
    canvas,
    trazos: [],

    borrar() {
      lienzo.trazos = [];
      enCurso = new Map();
      pintarTodo(pincel, lienzo.trazos, lado, fondo);
    },

    cargar(trazos) {
      lienzo.trazos = limpiarDibujo(trazos);
      enCurso = new Map();
      pintarTodo(pincel, lienzo.trazos, lado, fondo);
    },

    aImagen() {
      return canvas.toDataURL('image/png');
    },

    recibir(datos) {
      if (!datos || typeof datos !== 'object') return false;

      if (datos.accion === 'dibujo') {
        lienzo.cargar(datos.trazos);
        return true;
      }

      if (datos.accion === 'borrar') {
        lienzo.borrar();
        return true;
      }

      if (datos.accion === 'deshacer') {
        const quitado = lienzo.trazos.pop();
        // Si era uno que estaba en directo, lo olvidamos también
        for (const [id, trazo] of enCurso) if (trazo === quitado) enCurso.delete(id);
        pintarTodo(pincel, lienzo.trazos, lado, fondo);
        return true;
      }

      if (datos.accion === 'trazo') {
        // Un trozo de trazo en directo: si es nuevo lo creamos; si no, le añadimos puntos
        let trazo = enCurso.get(datos.id);
        if (!trazo) {
          if (lienzo.trazos.length >= MAX_TRAZOS) return true;
          trazo = limpiarTrazo({ color: datos.color, grosor: datos.grosor, puntos: [] });
          if (!trazo) return true;
          enCurso.set(datos.id, trazo);
          lienzo.trazos.push(trazo);
        }
        const yaHabia = trazo.puntos.length / 2;
        const caben = MAX_PUNTOS_TRAZO - yaHabia;
        if (caben <= 0) return true;
        trazo.puntos.push(...limpiarPuntos(datos.puntos, caben));
        pintarTrazo(pincel, trazo, lado, yaHabia); // solo pintamos lo nuevo
        return true;
      }

      return false; // no era nada de dibujo
    },
  };

  lienzo.borrar(); // empezar con el fondo pintado
  return lienzo;
}
