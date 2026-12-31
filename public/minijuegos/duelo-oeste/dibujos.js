// =============================================================
//  DIBUJOS DEL DUELO DEL OESTE (SVG): el pueblo y los vaqueros
// =============================================================

const TINTA = '#152f59';
const borde = `stroke="${TINTA}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

// Una casa del pueblo: x, ancho, alto y colores. La base está en y = 640.
const casa = (x, ancho, alto, color, tejado) => `
  <rect x="${x}" y="${640 - alto}" width="${ancho}" height="${alto}" fill="${color}"/>
  <rect x="${x - 10}" y="${622 - alto}" width="${ancho + 20}" height="30" rx="6" fill="${tejado}"/>
  <rect x="${x + ancho / 2 - 24}" y="566" width="48" height="74" fill="${tejado}"/>
  <rect x="${x + 18}" y="${670 - alto}" width="36" height="42" fill="#ffe9a8"/>
  <rect x="${x + ancho - 54}" y="${670 - alto}" width="36" height="42" fill="#ffe9a8"/>`;

const cactus = (x, y, tam) => `
  <g transform="translate(${x} ${y}) scale(${tam})">
    <path d="M0 0v-130M0 -50h-38v-42M0 -36h38v-50" fill="none" stroke="${TINTA}" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M0 0v-130M0 -50h-38v-42M0 -36h38v-50" fill="none" stroke="#3fae6a" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

// El fondo entero. "slice" = siempre llena la pantalla, aunque se recorte por los lados.
export const PUEBLO = `
  <svg class="dw-pueblo" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="dw-cielo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff8a5c"/><stop offset=".6" stop-color="#ffc56b"/><stop offset="1" stop-color="#ffe9a8"/>
    </linearGradient></defs>
    <rect width="1600" height="900" fill="url(#dw-cielo)"/>
    <circle cx="800" cy="400" r="150" fill="#fff3c4"/>
    <g fill="#e57f55"><path d="M0 640V450h190l60 190zM1600 640V430h-240l-70 210z"/><path d="M420 640l40-130h150l50 130zM960 640l50-160h130l40 160z" opacity=".7"/></g>
    <g ${borde}>
      ${casa(60, 190, 210, '#d98b52', '#8f4f2a')}
      ${casa(280, 220, 270, '#f0b777', '#a5612f')}
      ${casa(1100, 220, 250, '#e79a62', '#8f4f2a')}
      ${casa(1350, 200, 200, '#f3c083', '#a5612f')}
      <path d="M-20 640h1640v280H-20z" fill="#f0c37e"/>
    </g>
    <g fill="none" stroke="#d9a35c" stroke-width="8" stroke-linecap="round"><path d="M120 740h160M420 820h220M900 730h140M1180 830h200M1400 720h90M680 700h90"/></g>
    ${cactus(560, 668, .8)}${cactus(1050, 664, .6)}
  </svg>
  <svg class="dw-matojo" viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="#a5713a" stroke-width="5">
    <circle r="40"/><ellipse rx="40" ry="16"/><ellipse rx="16" ry="40"/><ellipse rx="40" ry="20" transform="rotate(45)"/><ellipse rx="40" ry="20" transform="rotate(-45)"/></g>
  </svg>`;

// Un vaquero mirando a la derecha. La cara (la imagen del avatar) se pone luego con ponerCara().
let siguiente = 0;
export function vaquero(color) {
  const recorte = 'dw-cara-' + siguiente++;
  return `
    <svg class="dw-vaquero" viewBox="0 0 240 320" aria-hidden="true">
      <defs><clipPath id="${recorte}"><circle cx="110" cy="104" r="50"/></clipPath></defs>
      <ellipse cx="112" cy="308" rx="70" ry="9" fill="${TINTA}" opacity=".22"/>
      <g class="dw-cuerpo" ${borde}>
        <path d="M84 226v66h-14v14h36v-80zM118 226v80h38v-14h-16v-66z" fill="#4a6fb5"/>
        <path d="M72 306v-16h34v16zM118 306v-16h38v16z" fill="#7a431f"/>
        <path d="M74 152h72l14 84H62z" fill="#fff"/>
        <path d="M66 214h90v18H66z" fill="#7a431f"/><rect x="100" y="211" width="22" height="24" rx="4" fill="#ffda38"/>
        <path d="M72 148h78l24 62-64 14-62-14z" fill="${color}"/>
        <path d="M58 188l53 13 54-13" fill="none" stroke="#fff" stroke-width="7"/>
        <g class="dw-brazo">
          <path d="M136 168v52" stroke-width="32"/><path d="M136 168v52" stroke="${color}" stroke-width="20"/>
          <path d="M128 228v50h15v-26h10v-24z" fill="#8894ab"/>
          <circle cx="135" cy="226" r="13" fill="#ffe0bd"/>
          <path class="dw-fogonazo" d="M135 284l-9 8-15-3 7 13-9 13 15-1 11 13 8-14 16 2-9-13 8-13-15 4z" fill="#ffda38"/>
        </g>
        <circle cx="110" cy="104" r="50" fill="#fff"/>
        <image class="dw-cara" x="60" y="54" width="100" height="100" preserveAspectRatio="xMidYMid slice" clip-path="url(#${recorte})" stroke="none"/>
        <circle cx="110" cy="104" r="50" fill="none"/>
        <g class="dw-sombrero">
          <path d="M72 62c0-34 8-50 20-50 8 0 10 6 18 6s10-6 18-6c12 0 20 16 20 50z" fill="#a5612f"/>
          <path d="M71 50h78l1 14H70z" fill="${TINTA}"/>
          <path d="M34 54c4 20 34 26 76 26s72-6 76-26c-14 8-40 12-76 12S48 62 34 54z" fill="#a5612f"/>
        </g>
      </g>
    </svg>`;
}
