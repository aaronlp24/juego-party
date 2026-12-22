// =============================================================
//  TELE — decorado.js
//  Crea las piezas del fondo con movimiento de los menús: nubes,
//  destellos, confeti, mariposas y la ranita. Cómo se mueven está en
//  estilos/decorado.css; aquí solo se decide cuántas hay y dónde.
//
//  ¿Quieres más o menos? Cambia los números de aquí abajo.
// =============================================================

const CONFETIS = 14;
const DESTELLOS = 9;
const COLORES_CONFETI = ['#ff677c', '#ffdf4a', '#5d72eb', '#ff85aa', '#52dfba'];

// Cada nube: a qué altura va, cuánto mide y cuántos segundos tarda en cruzar.
// Las pequeñas van más lentas, así parece que están más lejos.
const NUBES = [
  { arriba: 6, ancho: 17, dura: 150, empieza: 0.62 },
  { arriba: 31, ancho: 22, dura: 125, empieza: 0.2 },
  { arriba: 19, ancho: 27, dura: 105, empieza: 0.86 },
  { arriba: 47, ancho: 36, dura: 85, empieza: 0.05 },
  { arriba: 54, ancho: 40, dura: 80, empieza: 0.55 },
];

const azar = (min, max) => min + Math.random() * (max - min);

// Pone el decorado dentro de "caja" (el <div id="decorado"> de tele.html)
export function montarDecorado(caja) {
  // Crea una pieza con su clase y sus medidas (variables que usa el CSS)
  const pieza = (clase, medidas = {}) => {
    const el = document.createElement('div');
    el.className = clase;
    for (const [nombre, valor] of Object.entries(medidas)) el.style.setProperty('--' + nombre, valor);
    caja.append(el);
  };

  // El "retraso" negativo hace que cada pieza empiece ya a mitad de camino:
  // así al abrir la tele el cielo no está vacío.
  for (const n of NUBES) {
    pieza('deco-nube', { arriba: n.arriba + '%', ancho: n.ancho + 'vh', dura: n.dura + 's', retraso: -n.dura * n.empieza + 's' });
  }
  for (let i = 0; i < DESTELLOS; i++) {
    const dura = azar(2.5, 5);
    pieza('deco-destello', { x: azar(2, 97) + '%', arriba: azar(3, 60) + '%', ancho: azar(2, 4) + 'vh', dura: dura + 's', retraso: -azar(0, dura) + 's' });
  }
  for (let i = 0; i < CONFETIS; i++) {
    const dura = azar(16, 28);
    // Repartidos a lo ancho (uno en cada trozo), para que no se amontonen
    pieza('deco-confeti', { x: ((i + Math.random()) / CONFETIS) * 100 + '%', color: COLORES_CONFETI[i % COLORES_CONFETI.length], dura: dura + 's', retraso: -azar(0, dura) + 's' });
  }

  // De aquí para abajo, por delante del confeti
  pieza('deco-prado');
  pieza('deco-mariposa', { x: '4%', dura: '13s', retraso: '-3s' });
  pieza('deco-mariposa azul', { x: '88%', dura: '17s', retraso: '-9s' });
  pieza('deco-rana');
}
