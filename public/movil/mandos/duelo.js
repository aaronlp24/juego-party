// =============================================================
//  MANDO "duelo": el móvil es una pistola
//  Opciones:
//    pantalla.estado    'preparar' (sale «¡Listo!», para dar permiso al sensor)
//                       'abajo'    (a bajar el brazo, con el móvil mirando al suelo)
//                       'atento'   (quieto hasta que la tele diga «¡YA!»)
//    pantalla.conBoton  true = se dispara tocando la pantalla, sin levantar el móvil
//    pantalla.titulo    (opcional) texto de arriba
//  Envía:
//    { accion: 'listo', sensor }                   al tocar «¡Listo!» (o al recargar la página)
//    { accion: 'duelo', gesto: 'abajo'|'arriba' }  cada vez que baja o levanta el móvil
//                                                  (con el botón: 'arriba' al tocar)
//
//  OJO: los móviles solo dan el sensor en páginas con HTTPS. Si uno de los dos no lo
//  tiene, la tele pone conBoton en los dos: así nadie juega con ventaja.
// =============================================================

const ABAJO = -0.6;             // -1 = el móvil mira recto al suelo
const ARRIBA = -0.2;            //  0 = tumbado, apuntando al frente; 1 = de pie
const MS_ESPERA_SENSOR = 1000;  // si en este tiempo no llega nada, no hay sensor

// Si ya ha dado permiso en otro duelo, no se lo volvemos a pedir
let permitido = false;

export default function (contenedor, pantalla, enviar) {
  let vivo = true;
  let hayDatos = false;
  let listo = false;
  let postura = null;           // 'abajo', 'arriba' o null (aún no lo sabemos)
  let disparado = false;        // con el botón: ya ha disparado en este duelo

  const caja = crear('div', 'mando-duelo');
  const titulo = crear('h2', 'mando-titulo');
  const cartel = crear('div', 'duelo-cartel');
  const dibujo = crear('div', 'duelo-dibujo');
  const texto = crear('div', 'duelo-texto');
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
    if (vivo) enviar({ accion: 'listo', sensor });
  });
  // pointerdown (al tocar) es más rápido que "click" (al soltar)
  cartel.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    if (!pantalla.conBoton || pantalla.estado !== 'atento' || disparado) return;
    disparado = true;
    enviar({ accion: 'duelo', gesto: 'arriba' });
    navigator.vibrate?.(120);
    pintar();
  });

  pintar();
  // Si llega ya empezado (se ha recargado la página), el sensor se pone solo
  if (pantalla.estado !== 'preparar') activarSensor(false).then((sensor) => vivo && enviar({ accion: 'listo', sensor }));

  // ---------- El sensor ----------
  // Devuelve si funciona. En iPhone hay que pedir permiso, y solo dejan al tocar un botón.
  async function activarSensor(conToque) {
    const Sensor = window.DeviceOrientationEvent;
    if (!Sensor || !window.isSecureContext) return false;
    if (!permitido && conToque && typeof Sensor.requestPermission === 'function') {
      if (await Sensor.requestPermission().catch(() => 'denied') !== 'granted') return false;
    }
    if (!vivo) return false;
    window.addEventListener('deviceorientation', alInclinar);
    const limite = Date.now() + MS_ESPERA_SENSOR;
    while (!hayDatos && Date.now() < limite) await new Promise((seguir) => setTimeout(seguir, 50));
    if (hayDatos) permitido = true;
    return hayDatos;
  }

  function alInclinar({ beta }) {
    if (beta == null) return;
    hayDatos = true;
    // Cuánto apunta hacia arriba la parte de arriba del móvil (de -1 a 1)
    const altura = Math.sin((beta * Math.PI) / 180);
    const nueva = altura < ABAJO ? 'abajo' : altura > ARRIBA ? 'arriba' : postura;
    if (nueva === postura) return;
    postura = nueva;
    if (pantalla.estado === 'preparar' || pantalla.conBoton) return;
    enviar({ accion: 'duelo', gesto: postura });
    if (postura === 'arriba' && pantalla.estado === 'atento') navigator.vibrate?.(120);
    pintar();
  }

  // ---------- Pintar ----------
  function pintar() {
    const { estado, conBoton } = pantalla;
    titulo.textContent = pantalla.titulo || '';
    titulo.hidden = !pantalla.titulo;
    boton.hidden = estado !== 'preparar';
    boton.disabled = listo;
    boton.textContent = listo ? '⏱️ Esperando a los demás' : '👉 ¡Listo!';

    let aspecto = estado;
    if (estado === 'preparar') poner('📱', 'Baja el brazo con el móvil mirando al suelo. Cuando la tele diga «¡YA!», ¡levántalo!');
    else if (conBoton && disparado) poner('💥', '¡BANG!');
    else if (conBoton) {
      poner('👉', estado === 'atento' ? 'Toca aquí cuando diga «¡YA!»' : 'Prepárate…');
      aspecto = estado === 'atento' ? 'boton' : 'abajo';
    } else if (estado === 'atento' && postura === 'arriba') poner('💥', '¡BANG!');
    else if (postura === 'abajo') {
      poner('🤫', 'Quieto… ¡Mira la tele!');
      aspecto = 'atento';
    } else poner('⬇️', 'Baja el brazo: el móvil, mirando al suelo');
    caja.dataset.estado = 'duelo-' + aspecto;
  }

  function poner(emoji, frase) {
    dibujo.textContent = emoji;
    texto.textContent = frase;
  }

  function crear(etiqueta, clase) {
    const e = document.createElement(etiqueta);
    e.className = clase;
    return e;
  }

  return {
    actualizar(nueva) {
      const empiezaDuelo = nueva.estado === 'abajo';
      pantalla = nueva;
      if (empiezaDuelo) {
        disparado = false;
        // Si ya lo tiene bajado de antes, que la tele se entere
        if (postura && !nueva.conBoton) enviar({ accion: 'duelo', gesto: postura });
      }
      if (nueva.estado === 'preparar') listo = false;
      pintar();
    },
    destruir() {
      vivo = false;
      window.removeEventListener('deviceorientation', alInclinar);
    },
  };
}
