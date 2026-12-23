// =============================================================
//  ICONOS DEL JUEGO (tele y móvil)
//
//  Los emojis se ven distintos en cada aparato y no pegan con el diseño.
//  Aquí están los nuestros: bordes gordos azul oscuro y colores vivos.
//
//  CÓMO SE USAN: no hay que hacer nada. Escribid el emoji en el texto,
//  como siempre ('🍺 ¡Bebe!'), y este archivo lo cambia por su dibujo en
//  cuanto sale en la pantalla. Si un emoji no está aquí, se queda como es.
//
//  CÓMO AÑADIR UNO: una línea nueva en ICONOS, con el emoji (sin espacios)
//  y su dibujo en SVG, en un cuadrado de 64×64. El borde ya viene puesto.
//  Si en un sitio el emoji de verdad es importante (p. ej. los acertijos del Quiz),
//  poned data-emojis en su etiqueta y ahí dentro no se cambia nada.
//  Para verlos todos juntos: http://localhost:3000/comun/iconos.html
// =============================================================

const TINTA = '#152f59';
const SOL = '#ffda38', AZUL = '#3b82f6', ROJO = '#ff5a5f', VERDE = '#35c987', ROSA = '#ff82a5';
const MORADO = '#8b6cff', NARANJA = '#ff9f1c', CIELO = '#8fdcff', GRIS = '#cddaec', PIEL = '#ffd0a3', MADERA = '#c98546';

// ----------------- Piezas que se repiten -----------------

// Una línea de color con borde (para flechas, interrogantes…)
const linea = (d, color, grosor = 6) =>
  `<path d="${d}" stroke-width="${grosor + 8}"/><path d="${d}" stroke="${color}" stroke-width="${grosor}"/>`;

// Una línea sin borde (para brillos y detalles)
const trazo = (d, color = '#fff', grosor = 4) => `<path d="${d}" stroke="${color}" stroke-width="${grosor}"/>`;

const circulo = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const punto = (x, y, r, color = TINTA) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="none"/>`;

// Una cara redonda con lo que le pongas dentro
const cara = (rasgos, color = SOL) => circulo(32, 34, 24, color) + trazo('M17 26q3-6 8-8') + rasgos;
const OJOS = punto(24, 32, 3.4) + punto(40, 32, 3.4);
const OJOS_FELICES = '<path d="M19 33q5-7 10 0M35 33q5-7 10 0"/>';
const SONRISA = '<path d="M22 42q10 9 20 0"/>';

// Una persona (cabeza y hombros)
const persona = (color, x = 0, y = 0, escala = 1) => `<g transform="translate(${x} ${y}) scale(${escala})">
  <path d="M9 57q0-22 23-22t23 22z" fill="${color}"/>${circulo(32, 21, 13, PIEL)}</g>`;

// Medalla con cinta. El número va dibujado, no escrito
const medalla = (color, numero) => `<path d="M18 5l10 21M46 5L36 26" stroke-width="15"/>
  <path d="M18 5l10 21M46 5L36 26" stroke="${AZUL}" stroke-width="7"/>
  ${circulo(32, 40, 18, color)}<path d="${numero}" stroke-width="5"/>`;

const altavoz = `<path d="M8 25h10l15-13v40L18 39H8z" fill="${SOL}"/>`;
const movil = (color) => `<rect x="17" y="5" width="30" height="54" rx="7" fill="${color}"/>
  <path d="M23 14h18v32H23z" fill="#fff" stroke-width="3"/>${punto(32, 52.5, 2.4)}`;
const pulgar = `<path d="M23 30l9-21q9 0 8 10l-1 8h12q7 0 6 7l-3 17q-1 6-7 6H23z" fill="${SOL}"/>
  <path d="M7 29h14v29H7z" fill="${AZUL}"/>`;
const mano = `<path d="M17 36V20q0-4 4-4t4 4v10V11q0-4 4-4t4 4v18V13q0-4 4-4t4 4v18V20q0-4 4-4t4 4v21q0 17-15 17-10 0-15-8L9 39q-1-5 3-6 3 0 5 3z" fill="${SOL}"/>`;
const flecha = (color, giro) => `<path transform="rotate(${giro} 32 32)" d="M32 7l22 24H42v25H22V31H10z" fill="${color}"/>`;
const ficha = (color) => circulo(32, 32, 24, color) + trazo('M17 27q3-8 11-11', '#fff', 5);

// ----------------- La lista -----------------
export const ICONOS = {
  // Partida y menús
  '🍺': `<path d="M43 27h5q8 0 8 8v5q0 8-8 8h-5" stroke-width="5"/><path d="M12 22h32v31q0 6-6 6H18q-6 0-6-6z" fill="#ffb52e"/>
    ${trazo('M22 33v16M33 33v16', '#ffe08a')}<path d="M10 25q-5-10 5-13 4-8 13-5 8-4 12 4 10 1 7 11-3 5-8 2-4 7-10 1-9 7-13 0-4 3-6 0z" fill="#fff"/>`,
  '🎉': `<path d="M7 57L21 23q14 5 20 20z" fill="${ROSA}"/>${trazo('M17 34l13 13M12 46l6 6', SOL, 5)}
    ${linea('M35 24q0-11 9-14M44 34q8-3 12 3', CIELO, 3)}${circulo(26, 11, 4, VERDE)}${circulo(54, 20, 4.5, SOL)}`,
  '▶': `<rect x="5" y="5" width="54" height="54" rx="16" fill="${VERDE}"/><path d="M25 18v28l22-14z" fill="#fff"/>`,
  '⚙': `<path d="M27 5h10l2 8 6 3 8-3 6 9-6 6v8l6 6-6 9-8-3-6 3-2 8H27l-2-8-6-3-8 3-6-9 6-6v-8l-6-6 6-9 8 3 6-3z" fill="${GRIS}"/>${circulo(32, 32, 9, AZUL)}`,
  '👤': persona(AZUL),
  '👥': persona(ROSA, 22, 2, .72) + persona(AZUL, -3, 8, .9),
  '🤝': persona(ROJO, -5, 9, .72) + persona(AZUL, 23, 9, .72) + `<path d="M32 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="${SOL}" stroke-width="3.5"/>`,
  '🎲': `<rect x="8" y="8" width="48" height="48" rx="12" fill="#fff"/>${punto(21, 21, 4.5, ROJO)}${punto(43, 21, 4.5, ROJO)}${punto(32, 32, 4.5, ROJO)}${punto(21, 43, 4.5, ROJO)}${punto(43, 43, 4.5, ROJO)}`,
  '🧩': `<path d="M8 20h14q-5-13 6-13t6 13h14v13q13-5 13 6t-13 6v13H34q4-11-6-11t-6 11H8V44q11 4 11-6T8 33z" fill="${VERDE}"/>`,
  '❓': linea('M20 22q0-13 13-13t12 13q0 8-8 12-5 3-5 9M32 55v.1', ROSA, 7),
  '❔': linea('M20 22q0-13 13-13t12 13q0 8-8 12-5 3-5 9M32 55v.1', '#ffffff', 7),
  '⭐': `<path d="M32 5l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z" fill="${SOL}"/>${trazo('M21 28l6-1')}`,
  '👑': `<path d="M11 52L5 19l15 12L32 9l12 22 15-12-6 33z" fill="${SOL}"/><path d="M11 43h42"/>${circulo(32, 34, 3.5, ROJO)}`,
  '🏆': `<path d="M18 13H7q0 16 13 17M46 13h11q0 16-13 17" stroke-width="5"/><path d="M17 7h30v15q0 17-15 17T17 22z" fill="${SOL}"/><path d="M32 39v10"/><path d="M19 49h26v9H19z" fill="${NARANJA}"/>${trazo('M25 15v8')}`,
  '🥇': medalla(SOL, 'M28 35l5-3v16'),
  '🥈': medalla('#dfe8f5', 'M27 36q0-4 5-4t5 4q0 3-10 12h11'),
  '🥉': medalla('#f0a468', 'M27 34q2-3 5-3 5 0 5 4t-5 4q6 0 6 5t-6 5q-4 0-6-3'),
  '✅': `<rect x="7" y="7" width="50" height="50" rx="14" fill="${VERDE}"/>${trazo('M20 33l9 9 16-19', '#fff', 7)}`,
  '❌': `<rect x="7" y="7" width="50" height="50" rx="14" fill="${ROJO}"/>${trazo('M22 22l20 20M42 22L22 42', '#fff', 7)}`,
  '⬜': '<rect x="7" y="7" width="50" height="50" rx="14" fill="#fff"/>',
  '✔': linea('M13 34l13 13 26-30', VERDE, 7),
  '⚠': `<path d="M32 8l26 46q1 3-2 3H8q-3 0-2-3z" fill="${SOL}"/><path d="M32 25v14M32 47.5v.1" stroke-width="6"/>`,
  '🔀': linea('M7 20h10q6 0 10 6l8 12q4 6 10 6h9M47 36l9 8-9 8', ROSA, 5) + linea('M7 44h10q6 0 10-6l8-12q4-6 10-6h9M47 12l9 8-9 8', CIELO, 5),
  '🔁': linea('M12 29q0-13 14-13h24M42 8l9 8-9 8', CIELO, 5) + linea('M52 36q0 13-14 13H14M22 41l-9 8 9 8', ROSA, 5),
  '↩': linea('M12 25h27q14 0 14 13T39 51H24M23 13L11 25l12 12', CIELO, 6),
  '🌍': circulo(32, 32, 25, CIELO) + `<path d="M12 20q8-12 19-12 5 5-2 9 6 5-1 9-9 1-8 9-7 2-12-4M40 26q9-6 15 0 3 14-9 25-9-2-6-11-6-7 0-14z" fill="${VERDE}" stroke-width="4"/>`,
  '🏠': `<path d="M13 30v27h38V30" fill="#fff"/><path d="M26 57V41h12v16" fill="${AZUL}"/><path d="M5 32L32 8l27 24-5 5-22-19L10 37z" fill="${ROJO}"/>`,
  '📱': movil(AZUL),
  '📵': movil(GRIS) + linea('M10 10l44 44', ROJO, 6),
  '📺': `<path d="M22 5l10 11L44 5"/><rect x="5" y="16" width="54" height="38" rx="9" fill="${MORADO}"/><rect x="12" y="23" width="30" height="24" rx="5" fill="${CIELO}"/>${punto(50, 29, 3, SOL)}${punto(50, 40, 3, SOL)}`,
  '🎮': `<path d="M18 17h28q14 0 14 22 0 14-8 14-6 0-11-9H23q-5 9-11 9-8 0-8-14 0-22 14-22z" fill="${MORADO}"/>${trazo('M20 25v12M14 31h12', '#fff', 5)}${punto(43, 34, 3.5, SOL)}${punto(49, 27, 3.5, ROSA)}`,
  '🧪': `<path d="M23 7h18v30l11 14q4 7-4 7H16q-8 0-4-7l11-14z" fill="#fff"/><path d="M19 43h26l7 9q3 6-4 6H16q-7 0-4-6z" fill="${VERDE}"/><path d="M19 7h26"/>${punto(28, 51, 2.5, '#fff')}${punto(37, 48, 2, '#fff')}`,
  '📷': `<path d="M8 19h11l5-8h16l5 8h11q4 0 4 4v27q0 4-4 4H8q-4 0-4-4V23q0-4 4-4z" fill="${ROSA}"/>${circulo(32, 36, 11, CIELO)}${trazo('M27 34q1-4 5-4', '#fff', 3)}`,
  '🔌': `<path d="M22 6v14M42 6v14M32 46v13" stroke-width="7"/><path d="M13 20h38v8q0 18-19 18T13 28z" fill="${NARANJA}"/>`,
  '🔊': altavoz + linea('M42 24q6 8 0 16M50 16q12 16 0 32', CIELO, 3),
  '🔇': altavoz + linea('M43 25l13 14M56 25L43 39', ROJO, 4),
  '⏱': `<path d="M26 5h12M32 5v10M49 14l4 4" stroke-width="6"/>${circulo(32, 37, 21, '#fff')}<path d="M32 25v12l8 5" stroke="${ROJO}"/>`,
  '🔴': ficha(ROJO), '🔵': ficha(AZUL), '🟢': ficha(VERDE), '🟡': ficha(SOL),

  // Dibujar y escribir
  '✏': `<path d="M8 56l4-16L42 10q4-4 9 1l3 3q4 4 0 8L24 52z" fill="${SOL}"/><path d="M36 16l12 12" /><path d="M8 56l4-16 12 12z" fill="#fff"/>`,
  '🎨': `<path d="M32 7C15 7 5 18 5 32s11 25 25 25c8 0 7-6 5-9-2-5 1-8 6-8h8c7 0 10-5 10-11C59 15 47 7 32 7z" fill="#fff"/>${circulo(18, 31, 4.5, ROJO)}${circulo(27, 19, 4.5, SOL)}${circulo(42, 20, 4.5, AZUL)}${circulo(21, 44, 4.5, VERDE)}`,
  '🖼': `<rect x="5" y="10" width="54" height="44" rx="5" fill="${NARANJA}"/><path d="M13 18h38v28H13z" fill="${CIELO}"/><path d="M13 46l12-15 9 10 6-6 11 11z" fill="${VERDE}" stroke-width="3.5"/>${punto(42, 26, 3.5, SOL)}`,
  '🧽': `<path d="M10 20h44q5 0 5 5v21q0 5-5 5H10q-5 0-5-5V25q0-5 5-5z" fill="${SOL}"/><path d="M5 38h54v8q0 5-5 5H10q-5 0-5-5z" fill="${VERDE}"/>${punto(18, 29, 3, NARANJA)}${punto(32, 27, 2.5, NARANJA)}${punto(45, 30, 3, NARANJA)}`,
  '🗑': `<path d="M13 20h38l-4 38H17z" fill="${GRIS}"/><path d="M7 19h50M25 18v-9h14v9M26 30l1 18M38 30l-1 18"/>`,

  // Caras
  '😇': cara(OJOS_FELICES + SONRISA) + `<ellipse cx="32" cy="8" rx="15" ry="4.5" stroke-width="8"/><ellipse cx="32" cy="8" rx="15" ry="4.5" stroke="#fff" stroke-width="3"/>`,
  '😎': cara(`<path d="M12 27h40l-3 10q-7 5-13-1l-4-5-4 5q-6 6-13 1z" fill="${TINTA}"/>${trazo('M19 31l4 4M40 31l4 4', '#fff', 2.5)}<path d="M24 46q9 5 16-2"/>`),
  '😅': cara(OJOS_FELICES + '<path d="M20 41h24q-2 11-12 11T20 41z" fill="#fff" stroke-width="3.5"/>') + `<path d="M53 8q8 11 0 14-8-3 0-14z" fill="${CIELO}" stroke-width="3.5"/>`,
  '😂': cara(OJOS_FELICES + `<path d="M20 40h24q-2 12-12 12T20 40z" fill="${ROJO}" stroke-width="3.5"/>`) + `<path d="M9 34q-9 9-3 14 8 0 3-14zM55 34q9 9 3 14-8 0-3-14z" fill="${CIELO}" stroke-width="3.5"/>`,
  '😏': cara('<path d="M18 26l10 2M37 28l9-3M27 45q10 2 16-6"/>' + punto(26, 34, 3.4) + punto(43, 33, 3.4)),
  '🤔': cara('<path d="M18 25q5-4 10 0M37 23l9 3M25 43q6-4 12 0"/>' + punto(25, 33, 3.4) + punto(42, 33, 3.4)) + `<path d="M17 59q-6-10 3-12l12 1q4 3 0 5l-5 1q-2 6-10 5z" fill="${NARANJA}" stroke-width="3.5"/>`,
  '🤷': cara('<path d="M18 25q5-4 10 0M36 25q5-4 10 0M25 46q7-5 14 0"/>' + OJOS),
  '😴': cara('<path d="M19 34q5 4 10 0M36 34q5 4 10 0"/>' + '<ellipse cx="33" cy="46" rx="4" ry="5" fill="#fff" stroke-width="3.5"/>', CIELO) + linea('M47 6h10L47 17h10', '#ffffff', 3),
  '😵': cara('<path d="M19 28l9 8M28 28l-9 8M36 28l9 8M45 28l-9 8"/><ellipse cx="32" cy="47" rx="6" ry="5" fill="#fff" stroke-width="3.5"/>', ROSA),
  '😮': cara(OJOS + `<ellipse cx="32" cy="46" rx="5" ry="6" fill="${ROJO}" stroke-width="3.5"/>`),
  '💨': '<path d="M8 24h28q9 0 9-8t-8-8M8 35h42M8 46h28q8 0 8 6t-7 6" stroke-width="12"/><path d="M8 24h28q9 0 9-8t-8-8M8 35h42M8 46h28q8 0 8 6t-7 6" stroke="#fff" stroke-width="5"/>',
  '😮‍💨': cara('<path d="M19 33q5 4 10 0M36 33q5 4 10 0"/><circle cx="30" cy="45" r="3.5" fill="#fff" stroke-width="3.5"/>') + '<path d="M39 50q1-7 8-5 6-4 9 2 6 1 4 7-2 5-8 4-13 2-13-8z" fill="#fff" stroke-width="3.5"/>',
  '😈': `<path d="M10 25Q5 13 9 5q8 2 14 10M54 25Q59 13 55 5q-8 2-14 10" fill="${MORADO}"/>` + cara('<path d="M18 26l10 5M46 26l-10 5M20 43q12 10 24 0"/>' + punto(25, 35, 3.2) + punto(39, 35, 3.2), MORADO),
  '🤫': cara(OJOS + '<path d="M26 45q6-3 12 0"/>') + `<path d="M28 48V37q0-4 4-4t4 4v11q9 0 9 8 0 5-6 5H25q-6 0-6-6t9-7z" fill="${PIEL}" stroke-width="3.5"/>`,
  '🤐': cara(OJOS + '<path d="M18 45h28M23 41v8M29 41v8M35 41v8M41 41v8" stroke-width="3.5"/>'),
  '🤞': cara('<path d="M19 26q5-4 9 0M36 26q5-4 9 0"/><path d="M22 43h20M27 43v5M32 43v5M37 43v5" stroke-width="3.5"/>' + OJOS),
  '🙊': circulo(10, 34, 7, MADERA) + circulo(54, 34, 7, MADERA) + cara('<path d="M14 32q4-10 18-3 14-7 18 3 0 23-18 23T14 32z" fill="#ffdcb3" stroke="none"/>' + punto(24, 32, 3.4) + punto(40, 32, 3.4), MADERA) + `<path d="M16 58q-5-13 8-14l8 2 8-2q13 1 8 14z" fill="${MADERA}"/><path d="M32 47v11"/>`,
  '🐔': `<path d="M25 13q-3-8 4-8 3-4 6 1 7-3 5 7z" fill="${ROJO}"/><path d="M32 11q17 0 18 20 8 28-18 28T14 31q1-20 18-20z" fill="#fff"/><path d="M26 33h12l-6 9z" fill="${NARANJA}"/><path d="M32 43q6 9 0 9t0-9z" fill="${ROJO}" stroke-width="3.5"/>${punto(23, 27, 3.4)}${punto(41, 27, 3.4)}`,
  '👀': `<ellipse cx="18" cy="32" rx="13" ry="20" fill="#fff"/><ellipse cx="46" cy="32" rx="13" ry="20" fill="#fff"/>${punto(22, 36, 6.5)}${punto(50, 36, 6.5)}${punto(24, 33, 2, '#fff')}${punto(52, 33, 2, '#fff')}`,

  // Manos
  '👍': pulgar,
  '👎': `<g transform="rotate(180 32 32) translate(64 0) scale(-1 1)">${pulgar}</g>`,
  '✋': mano,
  '👏': `<g transform="rotate(-22 32 32) translate(-3 2) scale(.86)">${mano}</g>${linea('M49 12l5-7M55 24l7-3', SOL, 3)}`,
  '🙋': linea('M43 53L53 15', PIEL, 6) + persona(NARANJA, -5, 7, .9),
  '👉': `<path d="M6 21h11v27H6z" fill="${AZUL}"/><path d="M17 23l13-6q4 0 4 5h20q5 0 5 5t-5 5H43q3 7-2 9-1 7-8 7H17z" fill="${SOL}"/>`,
  '💪': `<path d="M8 53q-2-24 8-41 5-7 13-4l5 3q2 7-6 8l-3 1q-2 8-1 13 10-10 21-5 12 6 10 21-20 11-47 4z" fill="${SOL}"/><path d="M24 33q-1 5 3 8"/>`,
  '🤏': `<path d="M9 9l13 13M22 11v11H11M55 55L42 42M42 53V42h11" stroke-width="6"/>${circulo(32, 32, 9, SOL)}`,

  // Temáticas del Quiz y editores
  '🎬': `<rect x="6" y="26" width="52" height="32" rx="5" fill="${MORADO}"/><path d="M6 25L9 12l48-7 2 11z" fill="#fff"/><path d="M20 10l5 12M35 8l5 11M49 6l4 10" stroke-width="5"/>${trazo('M16 38h22M16 47h14', '#fff', 4)}`,
  '🧠': `<path d="M31 11q-7-7-14 0-9 1-8 11-7 7 0 15-1 11 10 12 6 8 12 1zM33 11q7-7 14 0 9 1 8 11 7 7 0 15 1 11-10 12-6 8-12 1z" fill="${ROSA}"/><path d="M19 22q6 0 6 6M17 39q6 1 8-5M45 22q-6 0-6 6M47 39q-6 1-8-5" stroke-width="3.5"/>`,
  '🥘': `<path d="M12 32H5M52 32h7" stroke-width="7"/><path d="M10 31h44q0 24-13 24H23Q10 55 10 31z" fill="${ROJO}"/><ellipse cx="32" cy="31" rx="22" ry="10" fill="${SOL}"/>${punto(24, 30, 3, ROJO)}${punto(34, 34, 3, VERDE)}${punto(41, 28, 3, ROJO)}<path d="M25 15q-4-4 0-9M37 15q-4-4 0-9" stroke-width="3.5"/>`,
  '🍥': `<path d="M32 5q7 0 10 5 7-1 10 5 6 3 5 10 5 7 0 14 1 7-5 10-3 6-10 5-3 5-10 5t-10-5q-7 1-10-5-6-3-5-10-5-7 0-14-1-7 5-10 3-6 10-5 3-5 10-5z" fill="#fff"/><path d="M42 40q-8 9-17 3-9-8-2-17 8-8 16-2 6 6 0 12-6 4-9-1" stroke="${ROSA}" stroke-width="5.5"/>`,
  '🔎': `<path d="M39 39l17 17" stroke-width="11"/><path d="M41 41l15 15" stroke="${NARANJA}" stroke-width="4"/>${circulo(26, 26, 18, CIELO)}${trazo('M17 25q1-8 9-9', '#fff', 5)}`,
  '➕': linea('M32 13v38M13 32h38', VERDE, 7),
  '⬅': linea('M54 32H12M27 16L11 32l16 16', CIELO, 6),
  '🙈': circulo(10, 34, 7, MADERA) + circulo(54, 34, 7, MADERA) + cara('<path d="M14 40q4-10 18-6 14-4 18 6-2 16-18 16T14 40z" fill="#ffdcb3" stroke="none"/><path d="M25 47q7 5 14 0"/>', MADERA) + `<path d="M8 38q0-17 14-17 9 0 8 8 0 7-7 7-6 0-5 10M56 38q0-17-14-17-9 0-8 8 0 7 7 7 6 0 5 10" fill="${MADERA}"/>`,

  // El súper (Carrito de supermercado)
  '🛒': `<path d="M4 11h8l7 34h34" stroke-width="10"/><path d="M4 11h8l7 34h34" stroke="#fff" stroke-width="3"/><path d="M14 19h45l-6 20H19z" fill="${AZUL}"/><path d="M29 20l2 18M44 20l-2 18" stroke-width="3"/>${circulo(24, 54, 5, '#fff')}${circulo(47, 54, 5, '#fff')}`,
  '📦': `<path d="M6 19h52v38H6z" fill="${MADERA}"/><path d="M6 19l8-12h36l8 12z" fill="#e9b872"/><path d="M26 8h12v24l-6-4-6 4z" fill="${SOL}"/>${trazo('M13 48h9', '#fff', 4)}`,
  '🍎': `<path d="M32 19q-7-5-15-2C7 21 6 34 11 46q5 12 14 12 4 0 7-2 3 2 7 2 9 0 14-12c5-12 4-25-6-29q-8-3-15 2z" fill="${ROJO}"/><path d="M32 19q0-8 5-13"/><path d="M36 13q3-9 14-8-1 10-14 8z" fill="${VERDE}" stroke-width="3.5"/>${trazo('M16 32q0-7 6-8', '#fff', 4.5)}`,
  '🥛': `<path d="M18 23l7-12h14l7 12v34H18z" fill="#fff"/><path d="M18 32h28v14H18z" fill="${CIELO}"/><path d="M25 5h14v7H25z" fill="${ROJO}"/><path d="M18 23h28"/>`,
  '🍞': `<path d="M13 31Q4 27 8 17q5-9 24-9t24 9q4 10-5 14v25H13z" fill="${NARANJA}"/><path d="M20 30q-7-4-4-10 4-5 16-5t16 5q3 6-4 10v19H20z" fill="#ffe9bd" stroke-width="3"/>`,
  '🧀': `<path d="M5 34L44 10q15 4 15 24v20H5z" fill="${SOL}"/><path d="M5 34h54"/>${punto(19, 44, 4.5, NARANJA)}${punto(37, 47, 3.5, NARANJA)}${punto(49, 41, 3.5, NARANJA)}${punto(41, 23, 4.5, NARANJA)}`,
  '🍓': `<path d="M32 59Q8 45 9 28q1-11 12-12h22q11 1 12 12 1 17-23 31z" fill="${ROJO}"/><path d="M32 23l-7 5-3-8-9-2 8-6 8 1 3-8 3 8 8-1 8 6-9 2-3 8z" fill="${VERDE}" stroke-width="3.5"/>${trazo('M20 34v2M32 36v2M44 34v2M26 45v2M38 45v2', '#fff', 4)}`,
  '🥕': `<path d="M42 18l5-13M44 20l15-7M43 19l11 1" stroke-width="10"/><path d="M42 18l5-13M44 20l15-7" stroke="${VERDE}" stroke-width="4"/><path d="M27 20q9-8 17 0t0 17L9 57q-5 1-3-4z" fill="${NARANJA}"/><path d="M25 27l6 5M19 40l7 5M36 35l5 4" stroke-width="3.5"/>`,
  '🍪': `${circulo(32, 32, 26, '#e9a45c')}${punto(23, 22, 4.5)}${punto(41, 25, 4)}${punto(30, 37, 4.5)}${punto(45, 41, 4)}${punto(19, 42, 3.5)}`,

  '🎵': `<path d="M24 47V15l28-7v32" stroke-width="13"/><path d="M24 47V15l28-7v32" stroke="${MORADO}" stroke-width="5"/><ellipse cx="17" cy="49" rx="9" ry="8" fill="${MORADO}"/><ellipse cx="45" cy="42" rx="9" ry="8" fill="${MORADO}"/>`,

  // Cosas de los minijuegos
  '💥': `<path d="M32 3l6 13 13-7-3 14 13 4-11 9 8 12-14-1-1 14-11-9-11 9-1-14-14 1 8-12L3 27l13-4-3-14 13 7z" fill="${NARANJA}"/><path d="M32 20l4 7 8 1-5 6 2 8-9-3-9 3 2-8-5-6 8-1z" fill="${SOL}" stroke="none"/>`,
  '⚡': `<path d="M38 4L13 36h15l-4 24 27-34H35z" fill="${SOL}"/>`,
  '🔥': `<path d="M31 4q3 10 12 17 12 10 11 22-2 17-22 17T10 42q0-10 8-18 0 7 5 8 0-17 8-28z" fill="${NARANJA}"/><path d="M33 34q10 9 7 17-3 5-8 5-9 0-9-9 6 0 10-13z" fill="${SOL}" stroke="none"/>`,
  '✨': `<path d="M25 12l6 16 16 6-16 6-6 16-6-16-16-6 16-6z" fill="${SOL}"/><path d="M48 5l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff" stroke-width="3.5"/>`,
  '💔': `<path d="M32 57C3 37 4 12 20 11q8 0 12 8 4-8 12-8c16 1 17 26-12 46z" fill="${ROJO}"/><path d="M32 19l-7 11 12 7-6 12"/>`,
  '🗳': `<path d="M20 6h24v28H20z" fill="#fff"/><path d="M27 17l4 4 7-8" stroke="${VERDE}"/><path d="M6 30h52v27H6z" fill="${AZUL}"/><path d="M17 38h30"/>`,
  '🎯': circulo(32, 34, 25, ROJO) + `<circle cx="32" cy="34" r="16" fill="#fff" stroke="none"/><circle cx="32" cy="34" r="8" fill="${ROJO}" stroke="none"/><path d="M32 34L52 12M46 6v11h12"/>`,
  '🎡': circulo(32, 32, 26, SOL) + `<path d="M32 32V6A26 26 0 0 1 57 24zM32 32l15 21a26 26 0 0 1-30 0zM32 32L7 24" fill="${ROSA}" stroke-width="3.5"/>${circulo(32, 32, 6, '#fff')}`,
  '🥁': `<path d="M8 24v22q0 12 24 12t24-12V24z" fill="${ROJO}"/><ellipse cx="32" cy="25" rx="24" ry="10" fill="#fff"/><path d="M14 5l14 18M50 5L36 23M20 35v20M44 35v20"/>`,
  '🃏': `<rect x="22" y="9" width="32" height="46" rx="6" transform="rotate(12 38 32)" fill="${ROSA}"/><rect x="9" y="9" width="32" height="46" rx="6" transform="rotate(-6 25 32)" fill="#fff"/><path d="M25 41q-12-9-6-15 4-2 6 3 2-5 6-3 6 6-6 15z" fill="${ROJO}" stroke-width="3"/>`,
  '⬆': flecha(VERDE, 0),
  '⬇': flecha(ROJO, 180),
  '⚽': circulo(32, 32, 26, '#fff') + `<path d="M32 21l11 8-4 13H25l-4-13z" fill="${TINTA}"/><path d="M32 21V7M43 29l13-5M39 42l8 11M25 42l-8 11M21 29L8 24" stroke-width="3.5"/>`,
  '🧊': `<path d="M32 5l25 13v28L32 59 7 46V18z" fill="${CIELO}"/><path d="M7 18l25 13 25-13M32 31v28" stroke-width="3.5"/>${trazo('M15 29v9', '#fff', 5)}`,
  '🎈': `<path d="M32 48q-4 6 1 11" stroke-width="3.5"/><path d="M32 4q19 0 19 20 0 14-15 21l3 5H25l3-5Q13 38 13 24 13 4 32 4z" fill="${ROJO}"/>${trazo('M22 21q1-7 7-8', '#fff', 5)}`,
  '🆓': linea('M12 40q0-14 14-14h24M41 15l11 11-11 11', VERDE, 6),
  '🏗': `<rect x="17" y="6" width="26" height="17" rx="3" fill="${SOL}"/><rect x="21" y="23" width="26" height="17" rx="3" fill="${ROSA}"/><rect x="14" y="40" width="26" height="17" rx="3" fill="${AZUL}"/>`,
  '🚧': `<path d="M15 40v19M49 40v19" stroke-width="7"/><rect x="4" y="16" width="56" height="25" rx="5" fill="#fff"/><path d="M14 16h12L15 41H6zM36 16h12L37 41H25z" fill="${NARANJA}" stroke-width="3"/>${circulo(15, 11, 5, ROJO)}${circulo(49, 11, 5, ROJO)}`,
  '🪢': linea('M4 32h12q8-16 18-10 9 7 0 16-10 6-18-6M60 32H48q-8 16-18 10', MADERA, 7),
  '🚦': `<rect x="19" y="4" width="26" height="56" rx="9" fill="#3f5688"/>${circulo(32, 15, 6.5, ROJO)}${circulo(32, 32, 6.5, SOL)}${circulo(32, 49, 6.5, VERDE)}`,
  '🏁': `<path d="M12 6v53" stroke-width="6"/><path d="M13 9h41v28H13z" fill="#fff"/><path d="M13 9h14v14H13zM40 9h14v14H40zM27 23h13v14H27z" fill="${TINTA}" stroke="none"/>`,
  '💡': `<path d="M22 44q0-6-5-11a18 18 0 1 1 30 0q-5 5-5 11z" fill="${SOL}"/><path d="M23 44h18v7q0 8-9 8t-9-8z" fill="${GRIS}"/>${trazo('M23 22q2-7 9-8', '#fff', 5)}`,
  '🎧': `<path d="M10 40V32q0-22 22-22t22 22v8" stroke-width="6"/><rect x="5" y="34" width="15" height="22" rx="6" fill="${ROSA}"/><rect x="44" y="34" width="15" height="22" rx="6" fill="${ROSA}"/>`,
};

// ----------------- Cambiar los emojis por sus dibujos -----------------

const imagenes = new Map(); // emoji → url del dibujo (se prepara la primera vez que sale)

// Devuelve algo como url("data:image/svg+xml,…"), para usarlo de fondo en CSS
export function imagenIcono(emoji) {
  if (!imagenes.has(emoji)) {
    // El filtro dibuja un filo blanco alrededor (como una pegatina): así se ven sobre cualquier color
    const filo = `<filter id="filo" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="gordo"/>
      <feFlood flood-color="#fff"/><feComposite in2="gordo" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 70 70">${filo}<g filter="url(#filo)" fill="none" stroke="${TINTA}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${ICONOS[emoji]}</g></svg>`;
    imagenes.set(emoji, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }
  return imagenes.get(emoji);
}

// Busca cualquiera de los emojis de la lista. Los largos, primero (😮‍💨 son dos juntos).
// El \uFE0F es una marca invisible que llevan algunos emojis detrás.
const BUSCADOR = new RegExp(`(${Object.keys(ICONOS).sort((a, b) => b.length - a.length).join('|')})\\uFE0F?`, 'gu');
const SIN_TOCAR = new Set(['ICONO-JUEGO', 'STYLE', 'SCRIPT', 'TEXTAREA', 'TITLE', 'OPTION']);

// Cambia un trozo de texto por <con-iconos>: el mismo texto con los dibujos en su sitio.
// Va todo dentro de una etiqueta para que siga contando como una sola cosa en los flex.
function cambiarTexto(nodo) {
  const padre = nodo.parentNode;
  if (!padre || SIN_TOCAR.has(padre.nodeName) || padre.closest('[data-emojis]')) return;
  const trozos = nodo.data.split(BUSCADOR); // [texto, emoji, texto, emoji, texto…]
  if (trozos.length === 1) return;
  const caja = document.createElement('con-iconos');
  trozos.forEach((trozo, i) => {
    if (i % 2 === 0) {
      if (trozo) caja.append(trozo); // append con texto: nunca se interpreta como HTML
      return;
    }
    const icono = document.createElement('icono-juego');
    icono.style.backgroundImage = imagenIcono(trozo);
    icono.textContent = trozo; // el emoji sigue dentro, escondido: así el textContent no cambia
    caja.append(icono);
  });
  nodo.replaceWith(caja);
}

function cambiarTodo(raiz) {
  if (raiz.nodeType === Node.TEXT_NODE) return cambiarTexto(raiz);
  if (raiz.nodeType !== Node.ELEMENT_NODE || SIN_TOCAR.has(raiz.nodeName)) return;
  const textos = [];
  const paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (paseo.nextNode()) textos.push(paseo.currentNode); // primero apuntarlos: al cambiarlos se mueve todo
  textos.forEach(cambiarTexto);
}

// Se llama una vez al abrir la página. Desde ahí, vigila todo lo que se escribe
// (el navegador avisa antes de pintar, así que el emoji de verdad no se llega a ver).
export function ponerIconos() {
  cambiarTodo(document.body);
  new MutationObserver((cambios) => {
    for (const cambio of cambios) {
      if (cambio.type === 'characterData') cambiarTexto(cambio.target);
      else cambio.addedNodes.forEach(cambiarTodo);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
