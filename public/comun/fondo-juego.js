// =============================================================
//  FONDO CON MOVIMIENTO PARA MINIJUEGOS
//
//  Para los juegos de pantalla quieta (preguntas, cartas, votaciones…):
//  pone un degradado de color con dibujitos blancos que suben despacio.
//
//    import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';
//
//    // en empezar(), DESPUÉS de poner tu HTML en ctx.contenedor:
//    ponerFondo(ctx.contenedor, {
//      colores: ['#ff8fd6', '#c85cf0'],    // de arriba a abajo
//      dibujos: ['jarra', 'corazon'],      // de la lista DIBUJOS
//    });
//
//    aparecer(elemento);                                  // entra dando un saltito
//    aparecer(elemento, { desde: 'lado', retraso: 200 }); // entra desde la derecha
//
//  Tu caja principal tiene que llevar "position: absolute" (o relative)
//  para quedar por encima. Los estilos: comun/estilos/fondo-juego.css
// =============================================================

// Dibujos de línea en un cuadro de 64×64. ¿Quieres otro? Añádelo aquí.
const DIBUJOS = {
  jarra: '<path d="M14 24h28v30H14zM42 30h6q6 0 6 7v3q0 7-6 7h-6M22 32v14M33 32v14M12 24q-2-10 8-9 4-8 12-3 10-2 10 12"/>',
  corazon: '<path d="M32 54C4 34 10 12 24 14q6 1 8 8 2-7 8-8c14-2 20 20-8 40z"/>',
  estrella: '<path d="M32 8l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 26l17-2z"/>',
  rayo: '<path d="M36 6L14 36h15l-4 22 24-32H34z"/>',
  reloj: '<circle cx="32" cy="36" r="21"/><path d="M32 24v12l8 6M26 7h12M32 7v8"/>',
  pregunta: '<path d="M20 22q1-13 13-13t12 12q0 7-7 11-6 3-6 11"/><path d="M32 54v1"/>',
  dedo: '<path d="M24 38V13q0-5 5-5t5 5v17l14 3q6 2 5 8l-3 15H28L15 43q-4-5 1-8 4-1 8 3z"/>',
  halo: '<ellipse cx="32" cy="12" rx="16" ry="5"/><circle cx="32" cy="39" r="17"/><path d="M25 36v2M39 36v2M25 45q7 6 14 0"/>',
  pica: '<path d="M32 8C26 20 10 26 12 38c1 9 13 11 18 3-1 7-3 11-7 14h18c-4-3-6-7-7-14 5 8 17 6 18-3C54 26 38 20 32 8z"/>',
  rombo: '<path d="M32 7l18 25-18 25-18-25z"/>',
  trebol: '<path d="M27 38a11 11 0 1 1-6-19 11 11 0 1 1 22 0 11 11 0 1 1-6 19q0 11 5 17H22q5-6 5-17z"/>',
  dado: '<rect x="11" y="11" width="42" height="42" rx="9"/><path d="M23 23v.1M41 23v.1M32 32v.1M23 41v.1M41 41v.1"/>',
  diana: '<circle cx="32" cy="32" r="23"/><circle cx="32" cy="32" r="12"/><path d="M32 32v.1"/>',
  nota: '<path d="M24 48V16l26-6v32"/><circle cx="17" cy="48" r="7"/><circle cx="43" cy="42" r="7"/>',
  camara: '<path d="M10 20h10l5-8h14l5 8h10q4 0 4 4v24q0 4-4 4H10q-4 0-4-4V24q0-4 4-4z"/><circle cx="32" cy="35" r="10"/>',
  bandera: '<path d="M14 6v52"/><path d="M14 10h38l-9 12 9 12H14z"/>',
  mando: '<path d="M20 18h24q12 0 13 19 0 12-7 12-6 0-10-9H24q-4 9-10 9-7 0-7-12 1-19 13-19zM21 25v9M17 29h9M43 27v.1M46 33v.1"/>',
  bombilla: '<path d="M24 44q0-6-5-11a17 17 0 1 1 26 0q-5 5-5 11zM25 51h14M28 58h8"/>',
};

const azar = (min, max) => min + Math.random() * (max - min);

// Un dibujo convertido en imagen para el CSS
function imagen(nombre) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${DIBUJOS[nombre] || DIBUJOS.estrella}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Pone el fondo detrás de lo que haya en "contenedor" y lo devuelve.
// Sin "colores" es transparente: solo salen los dibujos.
export function ponerFondo(contenedor, { colores = null, dibujos = ['estrella'], cuantos = 16 } = {}) {
  const fondo = document.createElement('div');
  fondo.className = 'fj-fondo';
  if (colores) cambiarColores(fondo, colores);
  else fondo.classList.add('fj-transparente');

  for (let i = 0; i < cuantos; i++) {
    const dibujo = document.createElement('div');
    dibujo.className = 'fj-dibujo';
    const dura = azar(22, 40);
    const medidas = {
      x: ((i + Math.random()) / cuantos) * 100 - 3 + '%', // repartidos a lo ancho
      ancho: azar(5, 10) + 'vh',
      dura: dura + 's',
      retraso: -azar(0, dura) + 's',                      // negativo: ya empiezan a medio camino
      imagen: imagen(dibujos[i % dibujos.length]),
    };
    for (const [nombre, valor] of Object.entries(medidas)) dibujo.style.setProperty('--' + nombre, valor);
    fondo.append(dibujo);
  }
  contenedor.prepend(fondo);
  return fondo;
}

// Cambia el color de un fondo que ya está puesto
export function cambiarColores(fondo, [arriba, abajo]) {
  fondo.style.setProperty('--fj-1', arriba);
  fondo.style.setProperty('--fj-2', abajo);
}

// Un elemento entra en pantalla con gracia. Usa "scale", "rotate" y "translate"
// sueltos, así no estropea el "transform" que tenga puesto en su CSS.
const ENTRADAS = {
  salto: { scale: '.4', opacity: 0 },
  lado: { translate: '40vw 0', rotate: '12deg', opacity: 0 },
  abajo: { translate: '0 12vh', opacity: 0 },
};
export function aparecer(elemento, { desde = 'salto', retraso = 0 } = {}) {
  elemento.animate([ENTRADAS[desde], {}], {
    duration: 500, delay: retraso, easing: 'cubic-bezier(.3, 1.5, .5, 1)', fill: 'backwards',
  });
}
