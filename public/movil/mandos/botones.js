// =============================================================
//  MANDO "botones"
//  Opciones:
//    pantalla.titulo   (opcional) texto encima de los botones
//    pantalla.opciones ["A","B"] o [{ texto, color? }]
//    pantalla.unaVez   (por defecto true) tras pulsar uno, se bloquean
//  Envía: { accion: 'boton', indice }
// =============================================================

import { COLORES } from '/comun/colores.js';

export default function (contenedor, pantalla, enviar) {
  const opciones = Array.isArray(pantalla.opciones) ? pantalla.opciones : [];
  const unaVez = pantalla.unaVez !== false; // si no dicen nada → true
  let bloqueado = false;

  const caja = document.createElement('div');
  caja.className = 'mando-botones';

  // Título opcional
  if (pantalla.titulo) {
    const titulo = document.createElement('h2');
    titulo.className = 'mando-titulo';
    titulo.textContent = pantalla.titulo;
    caja.append(titulo);
  }

  // Con 4 opciones → rejilla 2x2; si no → una columna.
  const rejilla = document.createElement('div');
  rejilla.className = 'rejilla-botones ' + (opciones.length === 4 ? 'en-rejilla' : 'en-columna');
  caja.append(rejilla);

  const botones = [];

  opciones.forEach((opcion, indice) => {
    // La opción puede ser un texto o un objeto { texto, color }
    const textoBoton = opcion && typeof opcion === 'object' ? String(opcion.texto ?? '') : String(opcion);
    // Si no trae color, usamos los colores vivos de los jugadores (uno distinto cada uno).
    const color = (typeof opcion === 'object' && opcion?.color) || COLORES[indice % COLORES.length].hex;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton-opcion';
    boton.textContent = textoBoton;
    boton.style.backgroundColor = color;

    // pointerdown (al tocar) es más rápido que "click" (al soltar).
    boton.addEventListener('pointerdown', (evento) => {
      evento.preventDefault();
      if (bloqueado) return;

      enviar({ accion: 'boton', indice });

      if (unaVez) {
        // Bloqueamos: el pulsado se marca y los demás se apagan.
        bloqueado = true;
        botones.forEach((b, i) => b.classList.add(i === indice ? 'pulsado' : 'atenuado'));
      } else {
        // Se puede pulsar muchas veces: solo un destello para notar el toque.
        boton.classList.remove('destello');
        void boton.offsetWidth; // truco para reiniciar la animación
        boton.classList.add('destello');
      }
      navigator.vibrate?.(15);
    });

    botones.push(boton);
    rejilla.append(boton);
  });

  contenedor.append(caja);

  return {
    destruir() {
      // Los botones se van con el contenedor; no hay intervalos que parar.
      bloqueado = true;
    },
  };
}
