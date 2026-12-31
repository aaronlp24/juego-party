// =============================================================
//  LA FOTO DEL AVATAR
//  Al entrar, en vez de elegir un dibujo, cada uno puede hacerse una foto.
//
//    const foto = await pedirFoto();   // un texto "data:image/jpeg;base64,…" o null si la cierra
//
//  Usa el mismo mando "camara" que el minijuego «Foto reto»: con HTTPS la cámara
//  se ve aquí dentro y, sin HTTPS, se abre la cámara normal del móvil.
//  La foto se hace muy pequeña, porque en la tele sale en un redondel.
//  No se sube a ningún sitio: va a la tele y se borra al cerrar la sala.
// =============================================================

import camara from './mandos/camara.js';

const LADO = 192;                          // tamaño de la foto, en píxeles
const MAX_LETRAS = 38_000;                 // el servidor no acepta más de 40.000

export function pedirFoto() {
  const pantalla = document.getElementById('hacer-foto');
  const cerrar = document.getElementById('cerrar-foto');
  const zona = document.getElementById('zona-foto');

  return new Promise((resolver) => {
    let mando = null;
    let acabado = false;
    const acabar = (foto) => {
      if (acabado) return;                 // ya se había cerrado con la ✕
      acabado = true;
      mando.destruir();                    // apaga la cámara
      zona.replaceChildren();
      pantalla.classList.add('oculto');
      cerrar.onclick = null;
      resolver(foto);
    };
    pantalla.classList.remove('oculto');
    // El mando "manda" la foto nada más hacerla: la hacemos pequeña y listo
    mando = camara(zona, { titulo: '¡Pon tu mejor cara!', foto: 1, camara: 'delante' }, async ({ imagen }) => {
      acabar(await encoger(imagen).catch(() => null));
    });
    cerrar.onclick = () => acabar(null);
  });
}

// De un JPG grande (ArrayBuffer) a uno pequeño escrito en texto
async function encoger(imagen) {
  const direccion = URL.createObjectURL(new Blob([imagen], { type: 'image/jpeg' }));
  try {
    const img = new Image();
    img.src = direccion;
    await img.decode();
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = LADO;
    lienzo.getContext('2d').drawImage(img, 0, 0, LADO, LADO);
    for (const calidad of [0.82, 0.6, 0.35]) {
      const foto = lienzo.toDataURL('image/jpeg', calidad);
      if (foto.length <= MAX_LETRAS) return foto;
    }
    return null;
  } finally {
    URL.revokeObjectURL(direccion);
  }
}
