// =============================================================
//  EFECTOS VISUALES DE LA TELE
//  - confeti(...)       → explosión de confeti (canvas-confetti)
//  - lluviaConfeti(...) → confeti saliendo de los lados un rato
//  - contar(el, a, b)   → un número que sube de "a" a "b" animado (GSAP)
//
//  Los minijuegos pueden usar ctx.confeti(...) o importar gsap ellos mismos:
//    import { gsap } from 'gsap';
// =============================================================
import confetti from 'canvas-confetti';
import { gsap } from 'gsap';

// Explosión de confeti.
// opciones: { colores: ['#ff4757', …], cantidad: 150, x: 0.5, y: 0.6 }
// (x e y van de 0 a 1: 0.5 = centro de la pantalla)
export function confeti(opciones = {}) {
  confetti({
    particleCount: opciones.cantidad ?? 150,
    spread: 100,
    startVelocity: 45,
    origin: { x: opciones.x ?? 0.5, y: opciones.y ?? 0.6 },
    colors: opciones.colores,
    zIndex: 1000,
  });
}

// Confeti saliendo desde los dos lados durante unos segundos (para el podio)
export function lluviaConfeti(colores, segundos = 3) {
  const fin = Date.now() + segundos * 1000;
  (function tanda() {
    for (const x of [0, 1]) {
      confetti({
        particleCount: 6,
        angle: x === 0 ? 60 : 120,
        spread: 60,
        origin: { x, y: 0.7 },
        colors: colores,
        zIndex: 1000,
      });
    }
    if (Date.now() < fin) requestAnimationFrame(tanda);
  })();
}

// El número de un elemento sube (o baja) poco a poco de "desde" a "hasta"
export function contar(elemento, desde, hasta, segundos = 1.2, retraso = 0) {
  const numero = { valor: desde };
  elemento.textContent = Math.round(desde);
  gsap.to(numero, {
    valor: hasta,
    duration: segundos,
    delay: retraso,
    ease: 'power2.out',
    onUpdate: () => { elemento.textContent = Math.round(numero.valor); },
  });
}
