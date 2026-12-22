// Pixelada: cuántos cuadros tiene de ancho la imagen en cada paso. Empieza con
// cuadros enormes y cada paso son más pequeños (el último casi se ve bien).
const CUADROS = [3, 4, 5, 7, 9, 12, 16, 22, 32, 50];

// Pinta la imagen con cuadros. Devuelve pintar(progreso): 0 = muy tapada, 1 = se ve entera.
function crearPixelada(contenedor, ficha, listo) {
  const vista = document.createElement('canvas');
  vista.className = 'imagen-pixelada';
  const g = vista.getContext('2d');
  const mini = document.createElement('canvas');
  const imagen = new Image();
  imagen.referrerPolicy = 'no-referrer';
  contenedor.append(vista);
  let pasoPintado = -1;

  function pintar(progreso) {
    const paso = Math.min(CUADROS.length, Math.floor(progreso * CUADROS.length));
    if (paso === pasoPintado) return;   // solo se repinta al cambiar de paso
    pasoPintado = paso;
    // Fondo blanco: si la imagen es transparente, que no se vea lo pintado antes
    g.fillStyle = '#fff';
    g.fillRect(0, 0, vista.width, vista.height);
    if (progreso >= 1) return g.drawImage(imagen, 0, 0, vista.width, vista.height);
    // Se dibuja en pequeñito y se estira sin suavizar: así salen los cuadros
    mini.width = CUADROS[Math.min(paso, CUADROS.length - 1)];
    mini.height = Math.max(1, Math.round(mini.width * vista.height / vista.width));
    const m = mini.getContext('2d');
    m.imageSmoothingQuality = 'high';
    m.drawImage(imagen, 0, 0, mini.width, mini.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(mini, 0, 0, vista.width, vista.height);
    g.imageSmoothingEnabled = true;
  }

  const acabar = (ok) => {
    clearTimeout(limite);
    imagen.onload = imagen.onerror = null;
    if (!vista.isConnected) return;
    if (ok) {
      // El lienzo coge la forma de la imagen (las de pelis son verticales)
      vista.height = 720;
      vista.width = Math.round(720 * imagen.width / imagen.height);
      pintar(0);
    }
    listo(ok);
  };
  // Un enlace externo caído no puede bloquear una ronda.
  const limite = setTimeout(() => acabar(false), 4500);
  imagen.onload = () => acabar(true);
  imagen.onerror = () => acabar(false);
  imagen.src = ficha.imagen;
  return pintar;
}

// Dibujamos el original una vez. Los efectos nunca modifican la imagen fuente.
export function crearPista(contenedor, ficha, listo) {
  contenedor.replaceChildren();
  if (!ficha.imagen && !ficha.icono) {
    contenedor.textContent = ficha.pista || (ficha.cantidad ? '🎧' : '');
    listo();
    return null;
  }

  if (ficha.tipo === 'Pixelada') return crearPixelada(contenedor, ficha, listo);

  // Foto normal (sin efectos): la enseñamos tal cual, con su forma real
  // (los carteles de pelis son verticales y en el lienzo apaisado salían pequeños).
  const conEfecto = ['Silueta', 'Imagen'].includes(ficha.tipo);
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
  contenedor.append(vista);

  function pintar(progreso) {
    g.clearRect(0, 0, 600, 360);
    g.save();
    if (progreso < 1 && ficha.tipo === 'Silueta') g.filter = 'brightness(0)';
    g.drawImage(original, 0, 0);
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
