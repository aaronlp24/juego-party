// =============================================================
//  MANDO "equilibrio"  (inclinar el móvil)  ·  Hecho por Ian
//  Opciones:
//    pantalla.titulo (opcional)
//  Envía:
//    { accion: 'inclinacion', x, y }  x: izq -1 → der +1
//                                     y: arriba -1 → abajo +1
//      como mucho 20 veces por segundo y solo si ha cambiado.
//
//  La postura que tiene el móvil al empezar cuenta como "recto":
//  cada uno lo sujeta como le va bien.
//
//  OJO: los móviles solo dan el sensor en páginas con HTTPS. Si no hay
//  sensor (o no dan permiso), sale un joystick y se inclina con el dedo.
// =============================================================

import joystick from './joystick.js';

const GRADOS_TOPE = 28;       // inclinar esto ya es ir a tope
const CADA_MS = 50;           // 20 veces por segundo
const CAMBIO_MINIMO = 0.02;   // si cambia menos que esto, no enviamos
const MS_ESPERA_SENSOR = 1200; // si en este tiempo no llega nada, no hay sensor

// Si ya ha dado permiso en otra ronda, no se lo volvemos a pedir
let permitido = false;

export default function (contenedor, pantalla, enviar) {
  let mandoDedo = null;       // el joystick, si no hay sensor
  let recto = null;           // cómo estaba el móvil al empezar { x, y }
  let x = 0, y = 0;
  let enviadoX = 0, enviadoY = 0;
  let destruido = false;
  let intervalo = null;
  let espera = null;

  const titulo = pantalla.titulo || '¡Mantén el equilibrio!';

  // ---------- Elementos (con las mismas clases que el joystick) ----------
  const caja = document.createElement('div');
  caja.className = 'mando-joystick';
  const cartel = document.createElement('h2');
  cartel.className = 'mando-titulo';
  cartel.textContent = titulo;
  const zona = document.createElement('div');
  zona.className = 'zona-joystick';
  const base = document.createElement('div');
  base.className = 'base-joystick';
  const bola = document.createElement('div');
  bola.className = 'palanca-joystick';
  base.append(bola);
  zona.append(base);
  caja.append(cartel, zona);
  contenedor.append(caja);

  // ---------- El sensor ----------
  function alInclinar(evento) {
    if (destruido || mandoDedo || evento.beta == null || evento.gamma == null) return;
    // beta: adelante/atrás; gamma: a los lados. Si el móvil está tumbado, van cambiados.
    const giro = screen.orientation?.angle ?? window.orientation ?? 0;
    let ladoX = evento.gamma, ladoY = evento.beta;
    if (giro === 90) [ladoX, ladoY] = [evento.beta, -evento.gamma];
    else if (giro === 270 || giro === -90) [ladoX, ladoY] = [-evento.beta, evento.gamma];

    // La primera vez (o si gira la pantalla) apuntamos cuál es la postura "recta"
    if (!recto || recto.giro !== giro) {
      recto = { x: ladoX, y: ladoY, giro };
      clearTimeout(espera);
      cartel.textContent = `${titulo} Inclina el móvil`;
    }
    x = limitar((ladoX - recto.x) / GRADOS_TOPE);
    y = limitar((ladoY - recto.y) / GRADOS_TOPE);
    bola.style.transform = `translate(calc(-50% + ${x * 75}%), calc(-50% + ${y * 75}%))`;
  }

  function escuchar() {
    window.addEventListener('deviceorientation', alInclinar);
    espera = setTimeout(usarDedo, MS_ESPERA_SENSOR);
    intervalo = setInterval(() => {
      if (Math.abs(x - enviadoX) < CAMBIO_MINIMO && Math.abs(y - enviadoY) < CAMBIO_MINIMO) return;
      enviadoX = x;
      enviadoY = y;
      enviar({ accion: 'inclinacion', x: redondear(x), y: redondear(y) });
    }, CADA_MS);
  }

  function dejarDeEscuchar() {
    window.removeEventListener('deviceorientation', alInclinar);
    clearInterval(intervalo);
    clearTimeout(espera);
  }

  // ---------- Sin sensor: con el dedo ----------
  function usarDedo() {
    if (destruido || mandoDedo) return;
    dejarDeEscuchar();
    caja.remove();
    mandoDedo = joystick(contenedor, { titulo: `${titulo} Mueve el plato con el dedo` },
      (datos) => enviar({ accion: 'inclinacion', x: datos.x, y: datos.y }));
  }

  // ---------- Empezar ----------
  const Sensor = window.DeviceOrientationEvent;
  if (!Sensor || !window.isSecureContext) {
    usarDedo();
  } else if (!permitido && typeof Sensor.requestPermission === 'function') {
    // iPhone y otros móviles: hay que pedir permiso, y solo dejan hacerlo al tocar un botón
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton-accion';
    boton.textContent = '👉 ¡Toca aquí!';
    caja.append(boton);
    boton.addEventListener('click', async () => {
      boton.remove();
      const permiso = await Sensor.requestPermission().catch(() => 'denied');
      if (destruido) return;
      permitido = permiso === 'granted';
      if (permitido) escuchar();
      else usarDedo();
    });
  } else {
    escuchar();
  }

  return {
    destruir() {
      destruido = true;
      dejarDeEscuchar();
      mandoDedo?.destruir();
    },
  };
}

const limitar = (valor) => Math.max(-1, Math.min(1, valor));
const redondear = (valor) => Math.round(valor * 100) / 100;
