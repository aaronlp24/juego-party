// Mando de inclinacion para No lo sueltes. Las fisicas ocurren en la tele.
export default function (contenedor, pantalla, enviar) {
  const caja = document.createElement('div');
  caja.style.cssText = 'height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;text-align:center;padding:20px;box-sizing:border-box';
  const titulo = document.createElement('h2');
  titulo.textContent = pantalla.titulo || 'Manten el equilibrio';
  const ayuda = document.createElement('p');
  ayuda.textContent = 'Inclina el movil para mover la bola';
  const boton = document.createElement('button');
  boton.type = 'button'; boton.textContent = 'Activar giroscopio';
  boton.style.cssText = 'font-size:1.3rem;padding:18px 26px;border:0;border-radius:16px;background:var(--mi-color);color:var(--mi-color-texto);font-weight:bold';
  caja.append(titulo, ayuda, boton); contenedor.append(caja);
  let destruido = false, oyente = null, ultimoX = 0, ultimoY = 0;
  function alMover(evento) {
    if (destruido || evento.gamma == null || evento.beta == null) return;
    const x = limitar(evento.gamma / 30), y = limitar((evento.beta - 45) / 30);
    if (Math.abs(x - ultimoX) < 0.025 && Math.abs(y - ultimoY) < 0.025) return;
    ultimoX = x; ultimoY = y; enviar({ accion: 'inclinacion', x, y });
  }
  async function activar() {
    if (!window.DeviceOrientationEvent) { ayuda.textContent = 'Este navegador no tiene sensor de inclinacion'; return; }
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const permiso = await DeviceOrientationEvent.requestPermission();
        if (permiso !== 'granted') throw new Error('permiso denegado');
      }
      oyente = alMover; window.addEventListener('deviceorientation', oyente);
      boton.textContent = 'Sensor activado'; boton.disabled = true;
      ayuda.textContent = 'Inclina suavemente el movil';
    } catch (error) { ayuda.textContent = 'No se pudo activar el sensor. Revisa permisos.'; }
  }
  boton.addEventListener('click', activar);
  return { destruir() { destruido = true; if (oyente) window.removeEventListener('deviceorientation', oyente); enviar({ accion: 'inclinacion', x: 0, y: 0 }); } };
}
function limitar(valor) { return Math.max(-1, Math.min(1, Number(valor) || 0)); }
