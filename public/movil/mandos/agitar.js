// =============================================================
//  MANDO "agitar": agitar el móvil (o quedarse quieto)
//  Opciones:
//    pantalla.estado  'preparar' (sale «¡Listo!», para dar permiso al sensor)
//                     'verde'    (a agitar)
//                     'rojo'     (quietos)
//    pantalla.titulo  (opcional) texto de arriba
//  Envía:
//    { accion: 'listo', sensor }   al tocar «¡Listo!». sensor = false → irá con el botón
//    { accion: 'agitar', fuerza }  de 0 (quieto) a 1 (a tope), 10 veces por segundo
//                                  mientras se mueve, y un 0 al parar.
//
//  OJO: los móviles solo dan el sensor en páginas con HTTPS. Si no hay sensor (o no
//  dan permiso), sale un botón para aporrear: cuanto más rápido, más fuerza.
//
//  Mientras se juega NO hacemos vibrar el móvil: el propio sensor lo notaría.
// =============================================================

const CADA_MS = 100;            // 10 veces por segundo
const RUIDO = 1.2;              // en m/s²: lo que se mueve un móvil quieto en la mano
const TOPE = 19;                // en m/s²: agitar así ya es ir a tope
const MS_ESPERA_SENSOR = 1000;  // si en este tiempo no llega nada, no hay sensor
const MS_TOQUES = 450;          // con el botón, contamos los toques de este rato…
const TOQUES_TOPE = 4;          // …y con estos ya es ir a tope

// Si ya ha dado permiso en otra ronda, no se lo volvemos a pedir
let permitido = false;

export default function (contenedor, pantalla, enviar) {
  let vivo = true;
  let hayDatos = false;         // ¿ha llegado algo del sensor?
  let conBoton = false;         // ¿va con el botón en vez de con el sensor?
  let pico = 0;                 // el movimiento más fuerte desde el último envío
  let toques = [];              // cuándo han sido los últimos toques del botón
  let enviada = 0;              // la última fuerza enviada
  let listo = false;

  // ---------- Elementos ----------
  const caja = crear('div', 'mando-agitar');
  const titulo = crear('h2', 'mando-titulo');
  const cartel = crear('div', 'agitar-cartel');
  const dibujo = crear('div', 'agitar-dibujo');
  const texto = crear('div', 'agitar-texto');
  cartel.append(dibujo, texto);
  const boton = crear('button', 'boton-accion');
  boton.type = 'button';
  caja.append(titulo, cartel, boton);
  contenedor.append(caja);

  boton.addEventListener('click', async () => {
    if (pantalla.estado !== 'preparar' || listo) return;
    listo = true;
    pintar();
    const sensor = await activarSensor(true);
    if (!vivo) return;
    conBoton = !sensor;
    enviar({ accion: 'listo', sensor });
    pintar();
  });
  // pointerdown (al tocar) es más rápido que "click" (al soltar)
  cartel.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    if (conBoton && pantalla.estado !== 'preparar') toques.push(performance.now());
  });

  pintar();
  // Si llega ya empezado (o en la segunda carrera), el sensor se pone solo
  if (pantalla.estado !== 'preparar') sensorSinPreguntar();
  const intervalo = setInterval(mandar, CADA_MS);

  // ---------- El sensor ----------
  // Devuelve si funciona. En iPhone hay que pedir permiso, y solo dejan al tocar un botón.
  async function activarSensor(conToque) {
    const Sensor = window.DeviceMotionEvent;
    if (!Sensor || !window.isSecureContext) return false;
    if (!permitido && conToque && typeof Sensor.requestPermission === 'function') {
      if (await Sensor.requestPermission().catch(() => 'denied') !== 'granted') return false;
    }
    if (!vivo) return false;
    window.addEventListener('devicemotion', alMover);
    const limite = Date.now() + MS_ESPERA_SENSOR;
    while (!hayDatos && Date.now() < limite) await new Promise((seguir) => setTimeout(seguir, 50));
    if (hayDatos) permitido = true;
    return hayDatos;
  }

  async function sensorSinPreguntar() {
    const sensor = await activarSensor(false);
    if (!vivo) return;
    conBoton = !sensor;
    pintar();
  }

  function alMover({ acceleration: a, accelerationIncludingGravity: g }) {
    let fuerza = null;
    if (a && a.x != null) fuerza = Math.hypot(a.x, a.y, a.z);
    else if (g && g.x != null) fuerza = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81); // los que no saben quitar la gravedad
    if (fuerza == null) return;
    hayDatos = true;
    pico = Math.max(pico, fuerza);
  }

  function mandar() {
    let fuerza;
    if (conBoton) {
      const ahora = performance.now();
      toques = toques.filter((cuando) => ahora - cuando < MS_TOQUES);
      fuerza = toques.length / TOQUES_TOPE;
    } else {
      fuerza = (pico - RUIDO) / (TOPE - RUIDO);
      pico = 0;
    }
    fuerza = Math.round(Math.max(0, Math.min(1, fuerza)) * 100) / 100;
    if (pantalla.estado === 'preparar' || (fuerza === 0 && enviada === 0)) return;
    enviada = fuerza;
    enviar({ accion: 'agitar', fuerza });
    caja.style.setProperty('--fuerza', fuerza);
  }

  // ---------- Pintar ----------
  function pintar() {
    const { estado } = pantalla;
    caja.dataset.estado = estado;
    titulo.textContent = pantalla.titulo || '';
    titulo.hidden = !pantalla.titulo;
    boton.hidden = estado !== 'preparar';
    boton.disabled = listo;
    boton.textContent = listo ? '⏱️ Esperando a los demás' : '👉 ¡Listo!';
    if (estado === 'preparar') {
      dibujo.textContent = conBoton ? '👉' : '📱';
      texto.textContent = conBoton ? 'En este móvil: toca muy rápido para correr' : 'Agita el móvil para correr';
    } else if (estado === 'rojo') {
      dibujo.textContent = '✋';
      texto.textContent = '¡QUIETO!';
    } else {
      dibujo.textContent = conBoton ? '👉' : '📱';
      texto.textContent = conBoton ? '¡TOCA!' : '¡AGITA!';
    }
  }

  function crear(etiqueta, clase) {
    const e = document.createElement(etiqueta);
    e.className = clase;
    return e;
  }

  return {
    actualizar(nueva) {
      // Los toques de antes de ponerse en rojo no cuentan como moverse
      if (nueva.estado === 'rojo' && pantalla.estado !== 'rojo') toques = [];
      const empieza = pantalla.estado === 'preparar' && nueva.estado !== 'preparar';
      pantalla = nueva;
      if (empieza && !listo) sensorSinPreguntar(); // no ha tocado «¡Listo!»
      if (nueva.estado === 'preparar') listo = false;
      pintar();
    },
    destruir() {
      vivo = false;
      clearInterval(intervalo);
      window.removeEventListener('devicemotion', alMover);
    },
  };
}
