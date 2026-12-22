// =============================================================
//  FÚTBOL GIGANTE · CAMPO
//  Aquí está todo lo que SE VE del campo y no cambia durante el partido:
//  suelo, vallas, porterías, luces y el dibujo de los balones.
//  Los colores y el decorado de cada sitio (estadio, playa…) están en sitios.js.
//  Las reglas y las físicas están en index.js.
// =============================================================

import * as THREE from 'three';
import { SITIOS } from './sitios.js';

// Medidas del campo (las usan también las físicas de index.js)
export const CAMPO = {
  largo: 32,          // de portería a portería (eje X)
  ancho: 21,          // eje Z
  esquina: 3,         // cuánto recortan las esquinas (así el balón no se atasca)
  porteria: 9.6,      // ancho de la portería
  altoPorteria: 4.4,
  fondoPorteria: 3.6, // cuánto se mete hacia atrás
};

// Dibuja el campo de un sitio ("dia", "playa"… de sitios.js) dentro de "escena".
//   colores: [color del equipo de la izquierda, color del de la derecha]
// Devuelve:
//   helar(sí o no)      cambia el suelo por hielo
//   animar(t, fiesta)   mueve el decorado (fiesta = acaban de marcar)
//   quitar()            lo borra todo y libera la memoria
export function crearCampo(escenaEntera, colores, nombreSitio) {
  const sitio = SITIOS[nombreSitio];
  const paraLiberar = [];
  const guardar = (cosa) => { paraLiberar.push(cosa); return cosa; };
  const escena = new THREE.Group(); // todo lo del sitio va aquí dentro, para poder quitarlo de golpe
  escenaEntera.add(escena);

  const malla = (geometria, material) => new THREE.Mesh(guardar(geometria), material);
  const materiales = new Map(); // un material por color, para no repetirlos
  const material = (color) => {
    if (!materiales.has(color)) {
      materiales.set(color, guardar(new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 })));
    }
    return materiales.get(color);
  };
  const { largo, ancho, esquina, porteria, altoPorteria, fondoPorteria } = CAMPO;

  // --- Luces ---
  const { luz } = sitio;
  escena.add(new THREE.HemisphereLight(luz.arriba, luz.abajo, luz.ambiente));
  const sol = guardar(new THREE.DirectionalLight(luz.sol, luz.fuerza));
  sol.position.set(-9, 24, 10);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.04;
  Object.assign(sol.shadow.camera, { left: -25, right: 25, top: 19, bottom: -19, near: 1, far: 60 });
  escena.add(sol);

  // --- Suelo del campo con sus líneas (pintadas en un canvas) ---
  const [normal, hielo] = [[sitio.cesped, sitio.lineas], [['#d5f3ff', '#b9e6fb'], '#4aa8dd']].map(([rayas, lineas]) => {
    const textura = guardar(new THREE.CanvasTexture(pintarCesped(rayas, lineas)));
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = 8;
    return textura;
  });
  const cesped = guardar(new THREE.MeshStandardMaterial({ map: normal, roughness: 0.95, alphaTest: 0.5 }));
  const suelo = malla(new THREE.PlaneGeometry(largo, ancho), cesped);
  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  escena.add(suelo);

  // Terreno de alrededor
  const alrededor = malla(new THREE.BoxGeometry(largo + 40, 1, ancho + 34), material(sitio.fuera));
  alrededor.position.y = -0.56;
  alrededor.receiveShadow = true;
  escena.add(alrededor);

  // --- Vallas, con un remate de otro color arriba ---
  function valla(x1, z1, x2, z2) {
    const largoValla = Math.hypot(x2 - x1, z2 - z1);
    const grupo = new THREE.Group();
    const tabla = malla(new THREE.BoxGeometry(largoValla, 0.8, 0.35), material(sitio.valla));
    tabla.position.y = 0.4;
    const remate = malla(new THREE.BoxGeometry(largoValla + 0.3, 0.22, 0.6), material(sitio.remate));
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

  // --- Decorado: lo que tenga cada sitio ---
  const animar = sitio.decorar({
    escena, colores, guardar, medidas: CAMPO,
    pieza(geometria, color, x, y, z, padre = escena) {
      const p = malla(geometria, typeof color === 'string' ? material(color) : color);
      p.position.set(x, y, z);
      p.castShadow = p.receiveShadow = true;
      padre.add(p);
      return p;
    },
  });

  return {
    animar,
    helar(si) { cesped.map = si ? hielo : normal; },
    quitar() {
      escenaEntera.remove(escena);
      for (const cosa of paraLiberar) cosa.dispose();
    },
  };
}

// Suelo a rayas (de los dos colores que le digan) con las líneas del campo
function pintarCesped(colores, lineas) {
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
  g.strokeStyle = lineas;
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
  g.fillStyle = lineas;
  g.beginPath();
  g.arc(mx, my, 0.3 * e, 0, Math.PI * 2);
  g.fill();
  // Áreas y línea de gol
  const areaAncho = (porteria + 3) * e;
  const areaFondo = 4.2 * e;
  g.strokeRect(-20, my - areaAncho / 2, areaFondo + 20, areaAncho);
  g.strokeRect(canvas.width - areaFondo, my - areaAncho / 2, areaFondo + 20, areaAncho);
  g.fillStyle = lineas;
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

// Balón de playa: gajos de colores
export function pintarBalonPlaya() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  ['#ff5d73', '#ffffff', '#3d8bff', '#ffffff', '#ffda38', '#ffffff', '#46c46d', '#ffffff'].forEach((color, i) => {
    g.fillStyle = color;
    g.fillRect(i * 64, 0, 64, 256);
  });
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 22);
  g.fillRect(0, 234, 512, 22);
  return canvas;
}
