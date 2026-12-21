// =============================================================
//  MANDO "joystick"
//  Opciones:
//    pantalla.titulo (opcional)
//    pantalla.boton  (opcional) texto de un botón de acción
//  Envía:
//    { accion: 'joystick', x, y }  x: izq -1 → der +1
//                                  y: arriba -1 → abajo +1 (como la pantalla)
//      unas 20 veces por segundo, solo si ha cambiado,
//      y { accion: 'joystick', x: 0, y: 0 } en cuanto se suelta.
//    { accion: 'boton', pulsado: true / false } si hay botón.
//  Funciona con el dedo y también con el ratón (para probar en el PC).
// =============================================================

const CADA_MS = 50;      // cada cuánto miramos si hay que enviar (50 ms = 20 veces/s)
const CAMBIO_MINIMO = 0.02; // si se mueve menos que esto, no enviamos

export default function (contenedor, pantalla, enviar) {
  // Posición actual de la palanca y la última que enviamos
  let x = 0;
  let y = 0;
  let enviadoX = 0;
  let enviadoY = 0;
  let dedoJoystick = null; // id del dedo/ratón que mueve la palanca
  let dedoBoton = null;    // id del dedo que pulsa el botón
  let destruido = false;   // cuando la tele cambia de mando, dejamos de enviar

  // ---------- Elementos ----------
  const caja = document.createElement('div');
  caja.className = 'mando-joystick';

  if (pantalla.titulo) {
    const titulo = document.createElement('h2');
    titulo.className = 'mando-titulo';
    titulo.textContent = pantalla.titulo;
    caja.append(titulo);
  }

  const zona = document.createElement('div');
  zona.className = 'zona-joystick';

  const base = document.createElement('div');
  base.className = 'base-joystick';

  const palanca = document.createElement('div');
  palanca.className = 'palanca-joystick'; // su color es --mi-color (en el CSS)

  base.append(palanca);
  zona.append(base);
  caja.append(zona);

  let botonAccion = null;
  if (pantalla.boton) {
    botonAccion = document.createElement('button');
    botonAccion.type = 'button';
    botonAccion.className = 'boton-accion';
    botonAccion.textContent = pantalla.boton;
    caja.append(botonAccion);
  }

  contenedor.append(caja);

  // ---------- Palanca ----------
  // Calcula x/y (-1..1) según dónde está el dedo y mueve la palanca.
  function moverPalanca(evento) {
    const rect = base.getBoundingClientRect();
    const centroX = rect.left + rect.width / 2;
    const centroY = rect.top + rect.height / 2;
    // Hasta dónde puede ir la palanca (así no se sale del círculo)
    const recorrido = (rect.width / 2) * 0.6;

    let dx = (evento.clientX - centroX) / recorrido;
    let dy = (evento.clientY - centroY) / recorrido;

    // Limitar al círculo: si se pasa de 1, lo dejamos justo en el borde
    const distancia = Math.hypot(dx, dy);
    if (distancia > 1) {
      dx /= distancia;
      dy /= distancia;
    }

    x = dx;
    y = dy;
    dibujarPalanca(dx * recorrido, dy * recorrido);
  }

  function dibujarPalanca(px, py) {
    palanca.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
  }

  function soltarPalanca() {
    dedoJoystick = null;
    x = 0;
    y = 0;
    dibujarPalanca(0, 0);
    base.classList.remove('activa');
    // Al soltar avisamos YA, sin esperar al intervalo
    enviar({ accion: 'joystick', x: 0, y: 0 });
    enviadoX = 0;
    enviadoY = 0;
  }

  base.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    if (dedoJoystick !== null) return; // ya hay un dedo moviéndola
    dedoJoystick = evento.pointerId;
    // Capturar el puntero: aunque el dedo salga del círculo, seguimos recibiendo sus movimientos
    base.setPointerCapture(evento.pointerId);
    base.classList.add('activa');
    moverPalanca(evento);
  });

  base.addEventListener('pointermove', (evento) => {
    if (evento.pointerId === dedoJoystick) moverPalanca(evento);
  });

  const alSoltarJoystick = (evento) => {
    if (destruido) return;
    if (evento.pointerId === dedoJoystick) soltarPalanca();
  };
  base.addEventListener('pointerup', alSoltarJoystick);
  base.addEventListener('pointercancel', alSoltarJoystick);
  base.addEventListener('lostpointercapture', alSoltarJoystick);

  // Cada 50 ms: si la palanca se ha movido lo suficiente, enviamos.
  const redondear = (n) => Math.round(n * 100) / 100;
  const intervalo = setInterval(() => {
    if (Math.abs(x - enviadoX) > CAMBIO_MINIMO || Math.abs(y - enviadoY) > CAMBIO_MINIMO) {
      enviadoX = x;
      enviadoY = y;
      enviar({ accion: 'joystick', x: redondear(x), y: redondear(y) });
    }
  }, CADA_MS);

  // ---------- Botón de acción (opcional) ----------
  if (botonAccion) {
    botonAccion.addEventListener('pointerdown', (evento) => {
      evento.preventDefault();
      if (dedoBoton !== null) return;
      dedoBoton = evento.pointerId;
      botonAccion.setPointerCapture(evento.pointerId);
      botonAccion.classList.add('pulsado');
      enviar({ accion: 'boton', pulsado: true });
      navigator.vibrate?.(15);
    });

    const alSoltarBoton = (evento) => {
      if (destruido || evento.pointerId !== dedoBoton) return;
      dedoBoton = null;
      botonAccion.classList.remove('pulsado');
      enviar({ accion: 'boton', pulsado: false });
    };
    botonAccion.addEventListener('pointerup', alSoltarBoton);
    botonAccion.addEventListener('pointercancel', alSoltarBoton);
    botonAccion.addEventListener('lostpointercapture', alSoltarBoton);
  }

  return {
    destruir() {
      destruido = true;
      clearInterval(intervalo); // ¡importante! si no, seguiría enviando para siempre
    },
  };
}
