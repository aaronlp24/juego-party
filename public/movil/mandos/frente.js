// =============================================================
//  MANDO "frente": el móvil en la frente, con una palabra enorme
//  que leen los demás. Agachar la cabeza = acertada; mirar arriba = pasar.
//  Opciones:
//    pantalla.estado   'preparar' (explica cómo va y sale «¡Listo!»)
//                      'colocar'  (unos segundos para ponérselo)
//                      'jugar'    (sale la palabra)
//    pantalla.titulo   (en 'preparar') texto de arriba
//    pantalla.palabra  (en 'jugar') lo que hay que adivinar
//    pantalla.n        (en 'jugar') número de la palabra: si cambia, es otra
//    pantalla.color    color del fondo
//  Envía:
//    { accion: 'listo', sensor }     al tocar «¡Listo!». sensor = false → este móvil
//                                    no nota si se inclina: la tele tiene que dejar que
//                                    otro diga si está acertada (ver minijuego movil-frente)
//    { accion: 'gesto', gesto, n }   gesto = 'abajo' (acertada) o 'arriba' (pasar)
//
//  OJO: los móviles solo dan el sensor en páginas con HTTPS.
// =============================================================

const INCLINADO = 0.64;        // cuánto hay que inclinarlo para que cuente (unos 40 grados)
const DERECHO = 0.4;           // hasta que no baja de aquí, no vale otro gesto
const MS_ESPERA_SENSOR = 1000; // si en este tiempo no llega nada, no hay sensor
const MS_DESTELLO = 700;       // lo mínimo que se ve el «¡Bien!»

export default function (contenedor, pantalla, enviar) {
  let vivo = true;
  let hayDatos = false;        // ¿ha llegado algo del sensor?
  let preparado = false;       // ¿está derecho, listo para el siguiente gesto?
  let vertical = 0;            // hacia dónde mira la pantalla: 1 = al techo, 0 = al frente, −1 = al suelo
  let giro = null;             // qué lado del móvil está arriba: 0, 90, 180 o −90 (null = no se sabe)
  let gestoDe = null;          // número de la última palabra en la que se ha hecho un gesto
  let finDestello = 0;
  let tiempoDestello = null;

  // ---------- Elementos ----------
  const caja = crear('div', 'mando-frente');
  const titulo = crear('h2', 'mando-titulo');
  const pasos = crear('div', 'frente-pasos');
  pasos.append(
    crear('p', '', '📱 Ponlo tumbado en la frente, con la pantalla hacia los demás'),
    crear('p', '', '✅ ¿La sabes? Agacha la cabeza'),
    crear('p', '', '❌ ¿Pasas? Mira al techo'),
  );
  const boton = crear('button', 'boton-accion', '👉 ¡Listo!');
  boton.type = 'button';
  // El cartel ocupa toda la pantalla, también la cabecera (así no se toca la ✕ sin querer)
  const cartel = crear('div', 'frente-cartel');
  const texto = crear('div', 'frente-texto');
  const palabra = crear('span');
  texto.append(palabra);
  cartel.append(texto);
  caja.append(titulo, pasos, boton, cartel);
  contenedor.append(caja);

  boton.addEventListener('click', async () => {
    boton.disabled = true;
    const sensor = await activarSensor(true);
    if (vivo) enviar({ accion: 'listo', sensor });
  });
  window.addEventListener('resize', colocarTexto);

  pintar();
  // Si se ha recargado la página a media palabra, le decimos a la tele si hay sensor
  if (pantalla.estado !== 'preparar') activarSensor(false).then((sensor) => vivo && enviar({ accion: 'listo', sensor }));

  // ---------- El sensor ----------
  // Devuelve si funciona. En iPhone hay que pedir permiso, y solo dejan al tocar un botón.
  async function activarSensor(conToque) {
    const Sensor = window.DeviceOrientationEvent;
    if (!Sensor || !window.isSecureContext) return false;
    if (typeof Sensor.requestPermission === 'function' && conToque) {
      const permiso = await Sensor.requestPermission().catch(() => 'denied');
      if (permiso !== 'granted') return false;
    }
    if (!vivo) return false;
    window.addEventListener('deviceorientation', alInclinar);
    const limite = Date.now() + MS_ESPERA_SENSOR;
    while (!hayDatos && Date.now() < limite) await new Promise((listo) => setTimeout(listo, 50));
    return hayDatos;
  }

  function alInclinar({ beta, gamma }) {
    if (beta == null || gamma == null) return;
    hayDatos = true;
    // Con los dos ángulos sacamos hacia dónde queda «arriba» visto desde el móvil.
    // (Con los ángulos sueltos no vale: tumbado de lado, dan saltos.)
    const b = (beta * Math.PI) / 180, g = (gamma * Math.PI) / 180;
    const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b);
    vertical = Math.cos(b) * Math.cos(g);

    // El lado que está arriba, para que la palabra se lea derecha
    if (Math.hypot(x, y) > 0.8) {
      const nuevo = Math.abs(x) > Math.abs(y) ? (x > 0 ? 90 : -90) : (y > 0 ? 0 : 180);
      if (nuevo !== giro) {
        giro = nuevo;
        colocarTexto();
      }
    }
    if (pantalla.estado !== 'jugar') return;
    if (Math.abs(vertical) < DERECHO) {
      preparado = true;
      quitarDestello();
    } else if (preparado && Math.abs(vertical) > INCLINADO && gestoDe !== pantalla.n) {
      preparado = false;
      gestoDe = pantalla.n;
      const gesto = vertical < 0 ? 'abajo' : 'arriba';
      enviar({ accion: 'gesto', gesto, n: pantalla.n });
      destello(gesto === 'abajo');
    }
  }

  // ---------- Pintar ----------
  // El «¡Bien!» o «Paso» se queda hasta que se vuelve a poner derecho
  function destello(bien) {
    finDestello = Date.now() + MS_DESTELLO;
    cartel.dataset.destello = bien ? 'bien' : 'paso';
    navigator.vibrate?.(bien ? 80 : [40, 60, 40]);
    ponerPalabra();
  }

  function quitarDestello() {
    if (!cartel.dataset.destello) return;
    const falta = finDestello - Date.now();
    clearTimeout(tiempoDestello);
    if (falta > 0) {
      tiempoDestello = setTimeout(quitarDestello, falta);
      return;
    }
    delete cartel.dataset.destello;
    ponerPalabra();
  }

  function ponerPalabra() {
    const destellando = cartel.dataset.destello;
    palabra.textContent = destellando === 'bien' ? '✅ ¡Bien!'
      : destellando === 'paso' ? '❌ Paso'
      : pantalla.estado === 'jugar' ? pantalla.palabra : '¡A la frente!';
    colocarTexto();
  }

  // Gira la palabra para que se lea bien y la pone lo más grande que cabe
  function colocarTexto() {
    if (cartel.hidden) return;
    // Lo que ya ha girado el móvil por su cuenta (si no tiene bloqueado el giro)
    const yaGirado = screen.orientation?.angle ?? window.orientation ?? 0;
    const ancho = cartel.clientWidth, alto = cartel.clientHeight;
    // Sin sensor no sabemos cómo está: si la página está de pie, la palabra va tumbada
    let angulo = giro == null ? (alto > ancho ? 90 : 0) : giro - yaGirado;
    angulo = ((angulo % 360) + 360) % 360;
    const cruzado = angulo % 180 !== 0;
    texto.style.width = `${(cruzado ? alto : ancho) * 0.92}px`;
    texto.style.height = `${(cruzado ? ancho : alto) * 0.86}px`;
    texto.style.transform = `translate(-50%, -50%) rotate(${angulo}deg)`;
    let letra = Math.min(ancho, alto) * 0.5;
    do {
      texto.style.fontSize = `${letra}px`;
      letra *= 0.93;
    } while (letra > 12 && (palabra.scrollWidth > texto.clientWidth || palabra.offsetHeight > texto.clientHeight));
  }

  function pintar() {
    const preparar = pantalla.estado === 'preparar';
    titulo.textContent = pantalla.titulo || '¡Te toca!';
    titulo.hidden = pasos.hidden = boton.hidden = !preparar;
    cartel.hidden = preparar;
    cartel.style.backgroundColor = pantalla.color || '';
    if (preparar) boton.disabled = false;
    if (!cartel.dataset.destello) ponerPalabra();
  }

  function crear(etiqueta, clase = '', contenido = '') {
    const e = document.createElement(etiqueta);
    e.className = clase;
    e.textContent = contenido;
    return e;
  }

  return {
    actualizar(nueva) {
      // Al empezar a jugar hay que ponerlo derecho antes de que valga un gesto
      if (nueva.estado !== pantalla.estado) {
        preparado = false;
        gestoDe = null;
        delete cartel.dataset.destello;
      }
      pantalla = nueva;
      pintar();
    },
    destruir() {
      vivo = false;
      clearTimeout(tiempoDestello);
      window.removeEventListener('deviceorientation', alInclinar);
      window.removeEventListener('resize', colocarTexto);
    },
  };
}
