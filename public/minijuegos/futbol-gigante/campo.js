// =============================================================
//  FÚTBOL GIGANTE · CAMPO
//  Aquí está todo lo que SE VE del campo y no cambia durante el partido:
//  césped, vallas, porterías, grada y el dibujo del balón.
//  (Las reglas y las físicas están en index.js)
// =============================================================

import * as THREE from 'three';

const TINTA = '#152f59'; // el azul oscuro de los bordes del juego

// Medidas del campo (las usan también las físicas de index.js)
export const CAMPO = {
  largo: 32,          // de portería a portería (eje X)
  ancho: 21,          // eje Z
  esquina: 3,         // cuánto recortan las esquinas (así el balón no se atasca)
  porteria: 9.6,      // ancho de la portería
  altoPorteria: 4.4,
  fondoPorteria: 3.6, // cuánto se mete hacia atrás
};

// Dibuja el campo dentro de "escena".
//   colores: [color del equipo de la izquierda, color del de la derecha]
//   guardar: función a la que se le pasa cada geometría, material o textura
//            para liberarlos al acabar
// Devuelve { helar(sí o no) } para cambiar el césped por hielo.
export function crearCampo(escena, colores, guardar) {
  const malla = (geometria, material) => new THREE.Mesh(guardar(geometria), material);
  const material = (color) => guardar(new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }));
  const { largo, ancho, esquina, porteria, altoPorteria, fondoPorteria } = CAMPO;

  // --- Césped con sus líneas (pintadas en un canvas) ---
  const [hierba, hielo] = [['#5fce6b', '#4fbf5f'], ['#d5f3ff', '#b9e6fb']].map((rayas) => {
    const textura = guardar(new THREE.CanvasTexture(pintarCesped(rayas)));
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = 8;
    return textura;
  });
  const cesped = guardar(new THREE.MeshStandardMaterial({ map: hierba, roughness: 0.95, alphaTest: 0.5 }));
  const suelo = malla(new THREE.PlaneGeometry(largo, ancho), cesped);
  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  escena.add(suelo);

  // Terreno de alrededor (debajo de la grada)
  const alrededor = malla(new THREE.BoxGeometry(largo + 26, 1, ancho + 26), material('#3f9c5a'));
  alrededor.position.y = -0.56;
  alrededor.receiveShadow = true;
  escena.add(alrededor);

  // --- Vallas: blancas con una raya oscura arriba ---
  const blanco = material('#ffffff');
  const oscuro = material(TINTA);
  function valla(x1, z1, x2, z2) {
    const largoValla = Math.hypot(x2 - x1, z2 - z1);
    const grupo = new THREE.Group();
    const tabla = malla(new THREE.BoxGeometry(largoValla, 0.8, 0.35), blanco);
    tabla.position.y = 0.4;
    const remate = malla(new THREE.BoxGeometry(largoValla + 0.3, 0.22, 0.6), oscuro);
    remate.position.y = 0.88;
    tabla.castShadow = tabla.receiveShadow = true;
    grupo.add(tabla, remate);
    grupo.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    grupo.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    escena.add(grupo);
  }
  const X = largo / 2;
  const Z = ancho / 2;
  for (const s of [-1, 1]) {
    valla(-X + esquina, s * Z, X - esquina, s * Z);                         // bandas
    for (const t of [-1, 1]) {
      valla(s * X, t * porteria / 2, s * X, t * (Z - esquina));             // al lado de la portería
      valla(s * X, t * (Z - esquina), s * (X - esquina), t * Z);            // esquinas en diagonal
    }
  }

  // --- Porterías: postes gordos del color de su equipo y red ---
  [-1, 1].forEach((s, i) => {
    const color = material(colores[i]);
    const poste = (x, y, z, sx, sy, sz) => {
      const p = malla(new THREE.BoxGeometry(sx, sy, sz), color);
      p.position.set(x, y, z);
      p.castShadow = true;
      escena.add(p);
    };
    const mitad = porteria / 2 + 0.25;
    poste(s * X, altoPorteria / 2, -mitad, 0.5, altoPorteria, 0.5);
    poste(s * X, altoPorteria / 2, mitad, 0.5, altoPorteria, 0.5);
    poste(s * X, altoPorteria + 0.25, 0, 0.5, 0.5, porteria + 1);

    // Suelo de la portería, del color del equipo
    const fondo = malla(new THREE.BoxGeometry(fondoPorteria, 0.1, porteria + 0.5), color);
    fondo.position.set(s * (X + fondoPorteria / 2), -0.03, 0);
    fondo.receiveShadow = true;
    escena.add(fondo);

    // Red: líneas blancas
    const puntos = [];
    const atras = s * (X + fondoPorteria);
    const linea = (...p) => puntos.push(...p);
    for (let z = -porteria / 2; z <= porteria / 2 + 0.01; z += porteria / 14) {
      linea(atras, 0, z, atras, altoPorteria, z);               // fondo, verticales
      linea(s * X, altoPorteria, z, atras, altoPorteria, z);    // techo
    }
    for (let k = 0; k <= 7; k++) {
      const y = (altoPorteria * k) / 7;
      linea(atras, y, -porteria / 2, atras, y, porteria / 2);   // fondo, horizontales
      const x = s * (X + (fondoPorteria * k) / 7);
      linea(x, altoPorteria, -porteria / 2, x, altoPorteria, porteria / 2);
      for (const t of [-1, 1]) {
        linea(s * X, y, t * porteria / 2, atras, y, t * porteria / 2); // lados
        linea(x, 0, t * porteria / 2, x, altoPorteria, t * porteria / 2);
      }
    }
    const geometria = guardar(new THREE.BufferGeometry());
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
    const red = guardar(new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }));
    escena.add(new THREE.LineSegments(geometria, red));
  });

  crearGrada(escena, colores, guardar, material);
  return { helar(si) { cesped.map = si ? hielo : hierba; } };
}

// Grada con público: muchas bolitas de colores (InstancedMesh = se pintan todas de una vez)
function crearGrada(escena, colores, guardar, material) {
  const { largo, ancho, fondoPorteria } = CAMPO;
  const gris = [material('#dfe9ff'), material('#c3d4f7'), material('#a9bff0')];
  const sitios = [];
  for (let fila = 0; fila < 3; fila++) {
    const alto = 1.3 * (fila + 1);
    // Solo detrás (-Z) y a los lados: delante taparía el campo
    const z = -ancho / 2 - 2.2 - fila * 1.7;
    const escalon = new THREE.Mesh(guardar(new THREE.BoxGeometry(largo - 2, alto, 1.7)), gris[fila]);
    escalon.position.set(0, alto / 2, z);
    escalon.receiveShadow = true;
    escena.add(escalon);
    for (let x = -largo / 2 + 1.8; x < largo / 2 - 1.5; x += 1.15) sitios.push([x, alto, z]);

    for (const s of [-1, 1]) {
      const xLado = s * (largo / 2 + fondoPorteria + 1.6 + fila * 1.7);
      const lado = new THREE.Mesh(guardar(new THREE.BoxGeometry(1.7, alto, ancho - 1)), gris[fila]);
      lado.position.set(xLado, alto / 2, 0);
      escena.add(lado);
      for (let zz = -ancho / 2 + 1.2; zz < ancho / 2 - 1; zz += 1.15) sitios.push([xLado, alto, zz]);
    }
  }
  const publico = new THREE.InstancedMesh(
    guardar(new THREE.IcosahedronGeometry(0.42, 1)),
    guardar(new THREE.MeshStandardMaterial({ flatShading: true })), sitios.length);
  const sitio = new THREE.Matrix4();
  const color = new THREE.Color();
  const variados = ['#ffffff', '#ffda38', '#ff9f43', '#7c5cff'];
  sitios.forEach(([x, y, z], i) => {
    sitio.makeTranslation(x + (Math.random() - 0.5) * 0.3, y + 0.35 + Math.random() * 0.15, z);
    publico.setMatrixAt(i, sitio);
    // Cada afición, en su lado; y unos cuantos de otros colores
    const suyo = x < 0 ? colores[0] : colores[1];
    publico.setColorAt(i, color.set(Math.random() < 0.65 ? suyo : variados[Math.floor(Math.random() * variados.length)]));
  });
  guardar(publico);
  escena.add(publico);
}

// Suelo a rayas (de los dos colores que le digan) con las líneas del campo
function pintarCesped(colores) {
  const { largo, ancho, porteria, esquina } = CAMPO;
  const e = 48; // píxeles por metro
  const canvas = document.createElement('canvas');
  canvas.width = largo * e;
  canvas.height = ancho * e;
  const g = canvas.getContext('2d');
  const rayas = 12;
  for (let i = 0; i < rayas; i++) {
    g.fillStyle = colores[i % 2];
    g.fillRect((i * canvas.width) / rayas, 0, canvas.width / rayas + 1, canvas.height);
  }
  // Las esquinas recortadas son transparentes: se ve el terreno de fuera
  g.globalCompositeOperation = 'destination-out';
  const c = esquina * e;
  for (const [x, y, sx, sy] of [[0, 0, 1, 1], [canvas.width, 0, -1, 1], [0, canvas.height, 1, -1], [canvas.width, canvas.height, -1, -1]]) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + sx * c, y);
    g.lineTo(x, y + sy * c);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = colores[0] === '#d5f3ff' ? '#4aa8dd' : '#ffffffe6'; // en el hielo, el blanco no se vería
  g.lineWidth = 0.18 * e;
  const mx = canvas.width / 2;
  const my = canvas.height / 2;
  g.beginPath();
  g.moveTo(mx, 0);
  g.lineTo(mx, canvas.height);
  g.stroke();
  g.beginPath();
  g.arc(mx, my, 3.2 * e, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(mx, my, 0.3 * e, 0, Math.PI * 2);
  g.fill();
  // Áreas y línea de gol
  const areaAncho = (porteria + 3) * e;
  const areaFondo = 4.2 * e;
  g.strokeRect(-20, my - areaAncho / 2, areaFondo + 20, areaAncho);
  g.strokeRect(canvas.width - areaFondo, my - areaAncho / 2, areaFondo + 20, areaAncho);
  g.fillStyle = '#fff';
  g.fillRect(0, my - (porteria * e) / 2, 0.18 * e, porteria * e);
  g.fillRect(canvas.width - 0.18 * e, my - (porteria * e) / 2, 0.18 * e, porteria * e);
  return canvas;
}

// Textura de balón de fútbol: 12 pentágonos oscuros y 20 hexágonos blancos.
// Para cada punto de la bola miramos en qué cara cae (la que tiene más cerca),
// y si está casi igual de cerca de dos, es una costura.
export function pintarBalon() {
  const ANCHO = 512;
  const ALTO = 256;
  const canvas = document.createElement('canvas');
  canvas.width = ANCHO;
  canvas.height = ALTO;
  const g = canvas.getContext('2d');
  const dibujo = g.createImageData(ANCHO, ALTO);

  // Direcciones de los 12 pentágonos (las puntas de un icosaedro)…
  const f = (1 + Math.sqrt(5)) / 2;
  const pentagonos = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) pentagonos.push([0, a, b], [a, b, 0], [b, 0, a]);
  // …y de los 20 hexágonos (las puntas de un dodecaedro)
  const hexagonos = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (const c of [-1, 1]) hexagonos.push([a, b, c]);
    hexagonos.push([0, a * f, b / f], [a / f, 0, b * f], [a * f, b / f, 0]);
  }
  const caras = [
    ...pentagonos.map((v) => ({ v: unitario(v), distancia: 2.327, oscuro: true })),
    ...hexagonos.map((v) => ({ v: unitario(v), distancia: 2.267, oscuro: false })),
  ];

  for (let py = 0; py < ALTO; py++) {
    const alfa = ((py + 0.5) / ALTO) * Math.PI;
    for (let px = 0; px < ANCHO; px++) {
      const beta = ((px + 0.5) / ANCHO) * Math.PI * 2;
      const x = -Math.cos(beta) * Math.sin(alfa);
      const y = Math.cos(alfa);
      const z = Math.sin(beta) * Math.sin(alfa);
      let mejor = -9;
      let segundo = -9;
      let cara = null;
      for (const c of caras) {
        const cerca = (x * c.v[0] + y * c.v[1] + z * c.v[2]) / c.distancia;
        if (cerca > mejor) { segundo = mejor; mejor = cerca; cara = c; } else if (cerca > segundo) segundo = cerca;
      }
      const color = cara.oscuro || mejor - segundo < 0.007 ? [21, 47, 89] : [255, 255, 255];
      const i = (py * ANCHO + px) * 4;
      dibujo.data.set([...color, 255], i);
    }
  }
  g.putImageData(dibujo, 0, 0);
  return canvas;
}

function unitario([x, y, z]) {
  const n = Math.hypot(x, y, z);
  return [x / n, y / n, z / n];
}
