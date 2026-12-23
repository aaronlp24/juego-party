// =============================================================
//  MANDO "camara": hacer una foto y mandarla a la tele
//  Opciones:
//    pantalla.titulo    lo que hay que fotografiar
//    pantalla.foto      número de la foto que se pide. Si cambia, se empieza otra
//    pantalla.camara    'delante' (por defecto, para selfis) o 'detras'
//    pantalla.preparar  (opcional) true = ya se ve la cámara, pero aún no se puede disparar
//    pantalla.recibida  (opcional) true = la tele ya tiene la foto
//  Envía: { accion: 'foto', foto, imagen }   (imagen = un JPG cuadrado, en ArrayBuffer)
//    Se envía sola al hacerla. Si se repite, se envía otra vez y vale la última.
//    La tele tiene que contestar con la misma pantalla y recibida: true. Si no
//    contesta (se ha cortado la conexión), la foto se vuelve a mandar.
//
//  HAY DOS FORMAS DE HACER LA FOTO:
//    - Con HTTPS (el servidor de Jan) o en el propio PC: la cámara se ve aquí dentro.
//    - Sin HTTPS (en casa, por WiFi) o sin permiso: los navegadores no dejan. Sale
//      un botón que abre la cámara normal del móvil.
//  Las fotos no se guardan en ningún sitio: van a la tele y ya está.
// =============================================================

const LADO = 800;             // tamaño de la foto, en píxeles
const MAX_BYTES = 400_000;    // el servidor corta los mensajes de más de 1 MB
const MS_REINTENTO = 4000;    // si la tele no contesta en este tiempo, se manda otra vez
const MAX_REINTENTOS = 3;

export default function (contenedor, pantalla, enviar) {
  let vivo = true;
  let flujo = null;           // lo que da la cámara (MediaStream)
  let abriendo = false;       // esperando a que la cámara se ponga (o a que den permiso)
  let intento = 0;            // cambia cada vez que se abre: así una apertura vieja no hace nada
  let dentro = Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia); // ¿cámara aquí dentro?
  let lado = pantalla.camara === 'detras' ? 'environment' : 'user';
  let imagen = null;          // la foto hecha (ArrayBuffer)
  let reintento = null;
  let reintentos = 0;

  // ---------- Elementos ----------
  const caja = crear('div', 'mando-camara');
  const titulo = crear('h2', 'mando-titulo');
  const zona = crear('div', 'zona-camara');
  const visor = crear('div', 'visor-camara');
  const video = document.createElement('video');
  video.muted = true;
  video.autoplay = true;
  video.setAttribute('playsinline', ''); // en iPhone, para que no se ponga a pantalla completa
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = LADO;
  const dibujo = crear('div', 'dibujo-camara', '📷');
  const aviso = crear('div', 'aviso-camara');
  visor.append(video, lienzo, dibujo, aviso);
  zona.append(visor);

  const fila = crear('div', 'fila-camara');
  const girar = crear('button', 'boton-accion boton-girar', '🔁');
  girar.type = 'button';
  girar.setAttribute('aria-label', 'Cambiar de cámara');
  const disparar = crear('button', 'boton-accion boton-disparar');
  disparar.type = 'button';
  // El que abre la cámara normal del móvil (cuando no puede salir aquí dentro)
  const archivo = document.createElement('input');
  archivo.type = 'file';
  archivo.accept = 'image/*';
  archivo.hidden = true;
  fila.append(girar, disparar, archivo);

  caja.append(titulo, zona, fila);
  contenedor.append(caja);

  girar.addEventListener('click', () => {
    lado = lado === 'user' ? 'environment' : 'user';
    abrirCamara();
  });
  disparar.addEventListener('click', () => {
    if (pantalla.preparar) return;
    if (!dentro) {
      archivo.value = ''; // para que avise aunque se elija la misma foto
      archivo.click();
    } else if (imagen) {
      repetir();
    } else if (video.videoWidth) {
      hacerFoto(video, video.videoWidth, video.videoHeight);
    }
  });
  archivo.addEventListener('change', () => {
    if (archivo.files[0]) leerArchivo(archivo.files[0]);
  });
  document.addEventListener('visibilitychange', alVolver);

  pintar();
  if (dentro) abrirCamara();

  // ---------- Cámara ----------
  async function abrirCamara() {
    cerrarCamara();
    const este = ++intento;
    abriendo = true;
    try {
      const nuevo = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: lado, width: { ideal: 1280 }, height: { ideal: 1280 } },
      });
      if (!vivo || este !== intento) { // ya no hace falta: la apagamos
        nuevo.getTracks().forEach((pista) => pista.stop());
        return;
      }
      abriendo = false;
      flujo = nuevo;
      video.srcObject = flujo;
      video.classList.toggle('espejo', lado === 'user'); // como en un espejo, igual que en todos los móviles
      video.play().catch(() => { /* ya se pondrá: tiene autoplay */ });
    } catch (error) {
      if (!vivo || este !== intento) return;
      console.warn('📷 La cámara no se puede ver aquí dentro:', error);
      abriendo = false;
      dentro = false; // queda la cámara normal del móvil
      pintar();
    }
  }

  function cerrarCamara() {
    intento++;
    flujo?.getTracks().forEach((pista) => pista.stop());
    flujo = null;
    video.srcObject = null;
  }

  // Al bloquear el móvil o cambiar de app, algunos apagan la cámara: se vuelve a abrir
  function alVolver() {
    if (document.visibilityState !== 'visible' || !dentro || imagen) return;
    if (abriendo) return;
    if (!flujo || flujo.getTracks().some((pista) => pista.readyState === 'ended')) abrirCamara();
  }

  // ---------- Foto ----------
  // Recorta el centro en cuadrado, la hace pequeña y la manda
  async function hacerFoto(origen, ancho, alto) {
    const corte = Math.min(ancho, alto);
    lienzo.getContext('2d').drawImage(origen, (ancho - corte) / 2, (alto - corte) / 2, corte, corte, 0, 0, LADO, LADO);
    let trozo = null;
    for (const calidad of [0.82, 0.6, 0.35]) {
      trozo = await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', calidad));
      if (trozo && trozo.size <= MAX_BYTES) break;
    }
    if (!vivo || !trozo) return;
    imagen = await trozo.arrayBuffer();
    if (!vivo) return;
    pantalla = { ...pantalla, recibida: false };
    reintentos = 0;
    navigator.vibrate?.(30);
    cerrarCamara();
    pintar();
    mandar();
  }

  function leerArchivo(foto) {
    const direccion = URL.createObjectURL(foto);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(direccion);
      if (vivo && !pantalla.preparar) hacerFoto(img, img.naturalWidth, img.naturalHeight);
    };
    img.onerror = () => {
      URL.revokeObjectURL(direccion);
      aviso.textContent = 'Esa foto no vale. ¡Prueba otra vez!';
    };
    img.src = direccion;
  }

  function mandar() {
    clearTimeout(reintento);
    enviar({ accion: 'foto', foto: pantalla.foto, imagen });
    reintento = setTimeout(() => {
      if (vivo && imagen && !pantalla.recibida && reintentos++ < MAX_REINTENTOS) mandar();
    }, MS_REINTENTO);
  }

  function repetir() {
    clearTimeout(reintento);
    imagen = null;
    pintar();
    abrirCamara();
  }

  // ---------- Pintar ----------
  function pintar() {
    titulo.textContent = pantalla.titulo || '';
    caja.dataset.estado = imagen ? 'hecha' : dentro ? 'camara' : 'boton';
    girar.hidden = !dentro || Boolean(imagen);
    disparar.disabled = Boolean(pantalla.preparar);
    disparar.textContent = pantalla.preparar ? '¡Preparados…!' : imagen ? '🔁 Repetir' : dentro ? '📷 ¡Foto!' : '📷 Abrir la cámara';
    aviso.textContent = !imagen ? '' : pantalla.recibida ? '✅ ¡Enviada!' : 'Enviando…';
    archivo.setAttribute('capture', lado);
  }

  function crear(etiqueta, clase, texto) {
    const e = document.createElement(etiqueta);
    e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  return {
    actualizar(nueva) {
      const otra = nueva.foto !== pantalla.foto;
      const cambiaLado = nueva.camara !== pantalla.camara;
      pantalla = nueva;
      if (otra) { // piden una foto nueva
        clearTimeout(reintento);
        const habiaFoto = Boolean(imagen);
        imagen = null;
        if (cambiaLado) lado = pantalla.camara === 'detras' ? 'environment' : 'user';
        if (dentro && (habiaFoto || cambiaLado || (!flujo && !abriendo))) abrirCamara();
      } else if (imagen && !pantalla.recibida) {
        mandar(); // hemos vuelto de un corte y la tele no la tiene
      }
      pintar();
    },
    destruir() {
      vivo = false;
      clearTimeout(reintento);
      document.removeEventListener('visibilitychange', alVolver);
      cerrarCamara();
    },
  };
}
