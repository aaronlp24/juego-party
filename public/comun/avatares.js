// =============================================================
//  AVATARES (compartido entre el móvil y la tele)
//  Cada jugador elige uno al entrar. Las imágenes están en
//  public/avatares/.
//
//  CÓMO PONER LOS VUESTROS:
//    1. Mete la imagen en public/avatares/ (vale .png, .jpg, .webp o .svg;
//       mejor cuadrada, unos 256x256 píxeles, y que no pese mucho).
//    2. Añade una línea aquí abajo: { id: 'mi-avatar', nombre: 'Mi avatar', archivo: 'mi-avatar.png' }
//       - id: sin espacios ni tildes y que no se repita (es lo que viaja por la red)
//       - nombre: lo que se lee si la imagen no carga
//    3. Para quitar uno, borra su línea (y su imagen).
//  Los de ahora son PROVISIONALES.
// =============================================================

export const AVATARES = [
  { id: 'gato', nombre: 'Gato', archivo: 'gato.svg' },
  { id: 'rana', nombre: 'Rana', archivo: 'rana.svg' },
  { id: 'pulpo', nombre: 'Pulpo', archivo: 'pulpo.svg' },
  { id: 'robot', nombre: 'Robot', archivo: 'robot.svg' },
  { id: 'fantasma', nombre: 'Fantasma', archivo: 'fantasma.svg' },
  { id: 'alien', nombre: 'Alien', archivo: 'alien.svg' },
  { id: 'oso', nombre: 'Oso', archivo: 'oso.svg' },
  { id: 'pollito', nombre: 'Pollito', archivo: 'pollito.svg' },
  { id: 'monstruo', nombre: 'Monstruo', archivo: 'monstruo.svg' },
  { id: 'cerdito', nombre: 'Cerdito', archivo: 'cerdito.svg' },
  { id: 'pinguino', nombre: 'Pingüino', archivo: 'pinguino.svg' },
  { id: 'dragon', nombre: 'Dragón', archivo: 'dragon.svg' },
];

// Busca un avatar por su id. Si no existe (o no ha elegido), devuelve el primero.
export function avatarDe(id) {
  return AVATARES.find((a) => a.id === id) || AVATARES[0];
}

// En vez de uno de la lista, el avatar puede ser una foto hecha con el móvil: entonces no es
// un id, sino la propia foto escrita en texto ("data:image/jpeg;base64,…"). La hace
// public/movil/foto-avatar.js y el servidor comprueba que sea eso y no pese mucho.
export const esFoto = (avatar) => typeof avatar === 'string' && avatar.startsWith('data:image/jpeg;base64,');

// La dirección de la imagen de un avatar, p. ej. '/avatares/gato.svg' (o la foto)
export function rutaAvatar(id) {
  if (esFoto(id)) return id;
  return '/avatares/' + avatarDe(id).archivo;
}

// Un avatar al azar (para el que entra por primera vez)
export function avatarAlAzar() {
  return AVATARES[Math.floor(Math.random() * AVATARES.length)].id;
}
