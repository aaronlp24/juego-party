// Dibujamos el original una vez. Los efectos nunca modifican la imagen fuente.
export function crearPista(contenedor, ficha, mezclar, listo) {
  contenedor.replaceChildren();
  if (!ficha.imagen && !ficha.icono) {
    contenedor.textContent = ficha.pista || (ficha.cantidad ? '🎧' : '');
    listo();
    return null;
  }

  // Foto normal (sin efectos): la enseñamos tal cual, con su forma real
  // (los carteles de pelis son verticales y en el lienzo apaisado salían pequeños).
  const conEfecto = ['Pixelada', 'Zoom', 'Revelación', 'Silueta', 'Imagen'].includes(ficha.tipo);
  if (ficha.imagen && !conEfecto) {
    const foto = new Image();
    foto.className = 'foto-pregunta';
    foto.alt = '';
    foto.referrerPolicy = 'no-referrer';
    const acabar = (ok) => {
      clearTimeout(limite);
      foto.onload = foto.onerror = null;
      if (contenedor.isConnected) listo(ok);
    };
    // Un enlace externo caído no puede bloquear una ronda.
    const limite = setTimeout(() => { foto.remove(); acabar(false); }, 4500);
    foto.onload = () => acabar(true);
    foto.onerror = () => { foto.remove(); acabar(false); };
    foto.src = new URL(ficha.imagen, import.meta.url).href;
    contenedor.append(foto);
    return null;
  }

  const original = document.createElement('canvas');
  original.width = 600;
  original.height = 360;
  const pincel = original.getContext('2d');
  const vista = original.cloneNode();
  const g = vista.getContext('2d');
  const mini = document.createElement('canvas');
  const orden = mezclar(Array.from({ length: 60 }, (_, i) => i));
  contenedor.append(vista);

  function pintar(progreso) {
    g.clearRect(0, 0, 600, 360);
    g.save();
    if (progreso < 1 && ficha.tipo === 'Silueta') g.filter = 'brightness(0)';
    if (ficha.tipo === 'Pixelada' && progreso < 1) {
      mini.width = 10 + Math.floor(190 * progreso ** 3);
      mini.height = Math.round(mini.width * 0.6);
      mini.getContext('2d').drawImage(original, 0, 0, mini.width, mini.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(mini, 0, 0, 600, 360);
    } else if (ficha.tipo === 'Revelación' && progreso < 1) {
      for (const i of orden.slice(0, 6 + Math.floor(54 * progreso))) {
        const x = i % 10 * 60;
        const y = Math.floor(i / 10) * 60;
        g.drawImage(original, x, y, 60, 60, x, y, 60, 60);
      }
    } else {
      const escala = ficha.tipo === 'Zoom' ? 1 + (ficha.imagen ? 1.8 : 5) * (1 - progreso) ** 2 : 1;
      g.translate(300, 180);
      g.scale(escala, escala);
      g.drawImage(original, -300, -180);
    }
    g.restore();
  }

  if (ficha.imagen) {
    const imagen = new Image();
    // Un enlace externo caído no puede bloquear una ronda.
    imagen.referrerPolicy = 'no-referrer';
    const fallo = () => {
      clearTimeout(limite);
      imagen.onload = imagen.onerror = null;
      if (vista.isConnected) listo(false);
    };
    const limite = setTimeout(fallo, 4500);
    imagen.onload = () => {
      clearTimeout(limite);
      if (!vista.isConnected) return;
      const escala = Math.min(560 / imagen.width, 320 / imagen.height);
      const w = imagen.width * escala;
      const h = imagen.height * escala;
      pincel.drawImage(imagen, (600 - w) / 2, (360 - h) / 2, w, h);
      pintar(0);
      listo();
    };
    imagen.onerror = fallo;
    imagen.src = new URL(ficha.imagen, import.meta.url).href;
  } else {
    pincel.font = '265px "Segoe UI Emoji", sans-serif';
    pincel.textAlign = 'center';
    pincel.textBaseline = 'middle';
    pincel.fillText(ficha.icono, 300, 185);
    pintar(0);
    listo();
  }
  return pintar;
}
