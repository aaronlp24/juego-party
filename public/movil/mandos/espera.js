// =============================================================
//  MANDO "espera"
//  No hay nada que pulsar: solo un emoji grande y un texto.
//  Opciones: pantalla.emoji (por defecto 👀), pantalla.texto
//  (por defecto 'Mira la tele'). No envía nada.
// =============================================================

export default function (contenedor, pantalla, enviar) {
  const caja = document.createElement('div');
  caja.className = 'mando-espera';

  const emoji = document.createElement('div');
  emoji.className = 'espera-emoji';
  emoji.textContent = pantalla.emoji || '👀';

  const texto = document.createElement('p');
  texto.className = 'espera-texto';
  texto.textContent = pantalla.texto || 'Mira la tele';

  caja.append(emoji, texto);
  contenedor.append(caja);

  return {
    destruir() {
      // No hay nada que limpiar (main.js ya vacía el contenedor).
    },
  };
}
