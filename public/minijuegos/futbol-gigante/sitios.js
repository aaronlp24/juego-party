// =============================================================
//  FÚTBOL GIGANTE · SITIOS
//  Los sitios donde se puede jugar: estadio de día, estadio de noche,
//  playa y salón. Cada uno tiene sus colores, sus luces y su decorado.
//  El campo en sí (medidas, porterías, vallas) está en campo.js.
//
//  Cada partido sale uno al azar.
//
//  PARA HACER UN SITIO NUEVO: copia uno, cámbiale los colores y escribe
//  su "decorar" (entra solo en el sorteo). Ojo: solo se ve lo que está
//  pegado al campo (por detrás, a los lados y en las esquinas), y lo que
//  pongas delante no puede ser alto.
// =============================================================

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TINTA = '#152f59';

export const SITIOS = {
  dia: {
    cielo: 'linear-gradient(#3fb0ff,#bdeaff)',
    cesped: ['#5fce6b', '#4fbf5f'],
    lineas: '#ffffff',
    fuera: '#3f9c5a',
    valla: '#ffffff',
    remate: TINTA,
    luz: { arriba: '#ffffff', abajo: '#9ad6a4', ambiente: 2, sol: '#fff4d6', fuerza: 2.4 },
    balon: 'futbol',
    decorar: (h) => grada(h, ['#dfe9ff', '#c3d4f7', '#a9bff0']),
  },

  noche: {
    cielo: 'linear-gradient(#0a1240,#33256f)',
    cesped: ['#35b878', '#2ba56a'],
    lineas: '#ffffff',
    fuera: '#1d3a63',
    valla: '#f3f6ff',
    remate: '#ffda38',
    luz: { arriba: '#b9c8ff', abajo: '#2b4f7d', ambiente: 1.5, sol: '#e6ecff', fuerza: 2 },
    balon: 'futbol',
    decorar: decorarNoche,
  },

  playa: {
    cielo: 'linear-gradient(#48c4ff,#d7f6ff)',
    cesped: ['#ffe3a3', '#fbd88c'],
    lineas: '#ef7f4d',
    fuera: '#f6cd7d',
    valla: '#e0a063',
    remate: '#9c5a31',
    luz: { arriba: '#ffffff', abajo: '#ffd89a', ambiente: 1.9, sol: '#fff1c9', fuerza: 2.5 },
    balon: 'playa',
    decorar: decorarPlaya,
  },

  salon: {
    cielo: 'linear-gradient(#ffd9b8,#ffeedd)',
    cesped: ['#9486f0', '#8677e4'],
    lineas: '#fff3d0',
    fuera: '#d39a63',
    valla: '#ffda38',
    remate: '#ff9f43',
    luz: { arriba: '#fff6e8', abajo: '#e0a878', ambiente: 1.9, sol: '#ffe9c9', fuerza: 2.1 },
    balon: 'futbol',
    decorar: decorarSalon,
  },
};

// Cada "decorar" recibe h, con lo que necesita para poner cosas:
//   h.medidas   las del campo (CAMPO)
//   h.colores   [equipo izquierda, equipo derecha]
//   h.pieza(geometría, color o material, x, y, z)  → la pone y la devuelve
//   h.guardar(cosa)  → para que se libere sola al acabar
// Puede devolver una función (t, fiesta) que se llama en cada fotograma:
//   t = segundos, fiesta = true cuando acaban de marcar.

// ----------------- Estadio (de día y de noche) -----------------
function grada(h, grises) {
  const { largo, ancho, fondoPorteria } = h.medidas;
  const sitios = [];
  for (let fila = 0; fila < 3; fila++) {
    const alto = 1.3 * (fila + 1);
    // Solo detrás y a los lados: delante taparía el campo
    const z = -ancho / 2 - 2.2 - fila * 1.7;
    h.pieza(new THREE.BoxGeometry(largo - 2, alto, 1.7), grises[fila], 0, alto / 2, z);
    for (let x = -largo / 2 + 1.8; x < largo / 2 - 1.5; x += 1.15) sitios.push([x, alto, z]);
    for (const s of [-1, 1]) {
      const x = s * (largo / 2 + fondoPorteria + 1.6 + fila * 1.7);
      h.pieza(new THREE.BoxGeometry(1.7, alto, ancho - 1), grises[fila], x, alto / 2, 0);
      for (let zz = -ancho / 2 + 1.2; zz < ancho / 2 - 1; zz += 1.15) sitios.push([x, alto, zz]);
    }
  }
  return publico(h, sitios);
}

// Público: bolitas de colores en los sitios que le digan. Botan cuando hay gol.
// (InstancedMesh = se pintan todas de una vez; van en 2 grupos para botar a destiempo)
function publico(h, sitios) {
  const variados = ['#ffffff', '#ffda38', '#ff9f43', '#7c5cff'];
  const geometria = h.guardar(new THREE.IcosahedronGeometry(0.42, 1));
  const material = h.guardar(new THREE.MeshStandardMaterial({ flatShading: true }));
  const lugar = new THREE.Matrix4();
  const color = new THREE.Color();
  const grupos = [0, 1].map((resto) => {
    const suyos = sitios.filter((_, i) => i % 2 === resto);
    const bolitas = h.guardar(new THREE.InstancedMesh(geometria, material, suyos.length));
    suyos.forEach(([x, y, z], i) => {
      lugar.makeTranslation(x + (Math.random() - 0.5) * 0.3, y + 0.35 + Math.random() * 0.15, z);
      bolitas.setMatrixAt(i, lugar);
      // Cada afición, en su lado; y unos cuantos de otros colores
      const suyo = x < 0 ? h.colores[0] : h.colores[1];
      bolitas.setColorAt(i, color.set(Math.random() < 0.65 ? suyo : variados[Math.floor(Math.random() * 4)]));
    });
    h.escena.add(bolitas);
    return bolitas;
  });
  return (t, fiesta) => grupos.forEach((g, i) => {
    g.position.y = fiesta ? Math.abs(Math.sin(t * 9 + i * 1.6)) * 0.7 : Math.abs(Math.sin(t * 2.5 + i * 1.6)) * 0.08;
  });
}

function decorarNoche(h) {
  const animarPublico = grada(h, ['#4c5fb0', '#3f509b', '#334285']);
  const { largo, ancho } = h.medidas;
  const X = largo / 2;
  const Z = ancho / 2;
  const brillo = h.guardar(new THREE.MeshBasicMaterial({ color: '#fffbe0' }));
  const mancha = h.guardar(new THREE.CanvasTexture(pintarMancha()));

  // Focos en las esquinas de atrás
  for (const s of [-1, 1]) {
    h.pieza(new THREE.CylinderGeometry(0.22, 0.3, 5, 8), '#8fa3d9', s * (X + 2), 2.5, -Z - 1.8);
    const panel = h.pieza(new THREE.BoxGeometry(3.4, 2, 0.4), TINTA, s * (X + 2), 5.4, -Z - 1.8);
    panel.rotation.set(0.35, -s * 0.5, 0);
    for (let i = 0; i < 6; i++) {
      const luz = new THREE.Mesh(h.guardar(new THREE.SphereGeometry(0.4, 12, 8)), brillo);
      luz.position.set((i % 3 - 1) * 1.05, i < 3 ? 0.48 : -0.48, 0.2);
      panel.add(luz);
    }
  }
  // Luz de los focos en el césped: cuatro manchas claras
  for (const [x, z] of [[-8, -4], [8, -4], [-8, 5], [8, 5]]) {
    const luz = h.pieza(new THREE.PlaneGeometry(19, 14), h.guardar(new THREE.MeshBasicMaterial({
      map: mancha, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false,
    })), x, 0.02, z);
    luz.rotation.x = -Math.PI / 2;
    luz.castShadow = luz.receiveShadow = false;
  }
  // Flashes de fotos entre el público
  const flashes = Array.from({ length: 14 }, () => {
    const flash = new THREE.Sprite(h.guardar(new THREE.SpriteMaterial({ map: mancha, transparent: true, depthWrite: false, opacity: 0 })));
    flash.scale.setScalar(2.4);
    h.escena.add(flash);
    return { flash, cuando: Math.random() * 3 };
  });
  return (t, fiesta) => {
    animarPublico(t, fiesta);
    for (const f of flashes) {
      if (t > f.cuando) {
        // Salta en otro sitio de la grada dentro de un rato (con un gol, muchos más)
        f.cuando = t + 0.15 + Math.random() * (fiesta ? 0.5 : 5);
        const fila = Math.floor(Math.random() * 3);
        if (Math.random() < 0.5) f.flash.position.set((Math.random() - 0.5) * (largo - 4), 1.3 * fila + 2, -Z - 2.2 - fila * 1.7);
        else f.flash.position.set(Math.sign(Math.random() - 0.5) * (X + 5.2 + fila * 1.7), 1.3 * fila + 2, (Math.random() - 0.5) * (ancho - 3));
        f.flash.material.opacity = 1;
      }
      f.flash.material.opacity *= 0.82;
    }
  };
}

// ----------------- Playa -----------------
function decorarPlaya(h) {
  const { largo, ancho } = h.medidas;
  const X = largo / 2;
  const Z = ancho / 2;

  // El mar, detrás, con su espuma
  const mar = h.pieza(new THREE.BoxGeometry(120, 0.3, 40), '#25b9e0', 0, 0.02, -Z - 22.6);
  const espuma = h.pieza(new THREE.BoxGeometry(120, 0.3, 0.9), '#ffffff', 0, 0.04, -Z - 2.5);
  const olas = [[-9, -4.3], [4, -5.2], [13, -4.2], [-17, -5.4]].map(([x, z]) =>
    h.pieza(new RoundedBoxGeometry(4, 0.3, 0.35, 2, 0.15), '#a5ecfa', x, 0.14, -Z + z));

  // Barquito
  const barco = new THREE.Group();
  barco.position.set(8, 0.3, -Z - 4.6);
  h.escena.add(barco);
  h.pieza(new RoundedBoxGeometry(3.6, 1, 1.4, 3, 0.4), '#ff6b6b', 0, 0.3, 0, barco);
  h.pieza(new THREE.CylinderGeometry(0.09, 0.09, 3, 6), '#9c5a31', 0, 2, 0, barco);
  const vela = h.pieza(new THREE.ConeGeometry(1.2, 2.3, 3), '#ffffff', 0.4, 2.3, 0, barco);
  vela.scale.z = 0.15;

  // Palmeras en las esquinas de atrás
  const hojas = [];
  for (const s of [-1, 1]) {
    const palmera = new THREE.Group();
    palmera.position.set(s * (X + 1.7), 0, -Z - 0.4);
    h.escena.add(palmera);
    for (let i = 0; i < 5; i++) {
      h.pieza(new THREE.CylinderGeometry(0.28, 0.38, 0.85, 7), i % 2 ? '#b0713f' : '#9c5a31', -s * i * i * 0.05, 0.4 + i * 0.8, 0, palmera);
    }
    const copa = new THREE.Group();
    copa.position.set(-s * 1.1, 4.3, 0);
    palmera.add(copa);
    for (let i = 0; i < 7; i++) {
      const giro = (i / 7) * Math.PI * 2;
      const hoja = h.pieza(new THREE.ConeGeometry(0.55, 2.8, 4), i % 2 ? '#2fae5b' : '#46c46d', Math.cos(giro) * 1.25, -0.15, Math.sin(giro) * 1.25, copa);
      hoja.scale.z = 0.35;
      hoja.rotation.set(0, -giro, -Math.PI / 2 - 0.35, 'YXZ');
    }
    for (const c of [-0.25, 0.25]) h.pieza(new THREE.SphereGeometry(0.28, 8, 6), '#7a4526', c, -0.3, 0.3, copa);
    hojas.push(copa);
  }

  // Sombrillas, toallas y gente a los lados
  const gente = [];
  const cosas = [
    [-1, -6, '#ff5d73'], [-1, 1.5, '#3d8bff'], [-1, 8.6, '#ffb02e'],
    [1, -6, '#7c5cff'], [1, 1.5, '#ffb02e'], [1, 8.6, '#ff5d73'],
  ];
  for (const [s, z, color] of cosas) {
    const x = s * (X + 6.2);
    h.pieza(new THREE.CylinderGeometry(0.1, 0.1, 3, 6), '#ffffff', x, 1.5, z);
    sombrilla(h, x, 3, z, color);
    for (const lado of [-1.6, 1.6]) {
      h.pieza(new THREE.BoxGeometry(1.3, 0.08, 2.4), lado < 0 ? '#ffffff' : color, x - s * 1.3, 0.02, z + lado);
      gente.push([x - s * 1.3, 0.05, z + lado]);
    }
  }
  // Delante: cubo, pala y una estrella de mar
  h.pieza(new THREE.CylinderGeometry(0.9, 0.65, 1.3, 14), '#ff6b6b', -X - 1.2, 0.65, Z + 0.9);
  h.pieza(new THREE.CylinderGeometry(0.78, 0.78, 0.1, 14), '#ffe3a3', -X - 1.2, 1.28, Z + 0.9);
  const estrella = h.pieza(estrellaDeMar(), '#ff8a5c', X + 1.4, 0, Z + 1);
  estrella.rotation.set(-Math.PI / 2, 0, 0.3);

  const animarGente = publico(h, gente);
  return (t, fiesta) => {
    animarGente(t, fiesta);
    espuma.position.z = -Z - 2.5 + Math.sin(t * 0.9) * 0.35;
    mar.position.z = -Z - 22.6 + Math.sin(t * 0.9) * 0.35;
    olas.forEach((ola, i) => { ola.scale.x = 0.7 + Math.sin(t * 1.3 + i * 2) * 0.3; });
    barco.rotation.z = Math.sin(t * 1.4) * 0.09;
    barco.position.y = 0.3 + Math.sin(t * 1.4 + 1) * 0.12;
    hojas.forEach((copa, i) => { copa.rotation.z = Math.sin(t * 1.1 + i) * 0.05; });
  };
}

// Sombrilla: gajos de color y blanco
function sombrilla(h, x, y, z, color) {
  for (let i = 0; i < 8; i++) {
    h.pieza(new THREE.ConeGeometry(1.9, 0.9, 3, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? '#ffffff' : color, x, y, z);
  }
}

function estrellaDeMar() {
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 ? 0.45 : 1.1;
    forma[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(forma, { depth: 0.15, bevelSize: 0.08, bevelThickness: 0.08 });
}

// ----------------- Salón: sois juguetes encima de la alfombra -----------------
function decorarSalon(h) {
  const { largo, ancho } = h.medidas;
  const X = largo / 2;
  const Z = ancho / 2;

  // Suelo de parqué
  const parque = h.guardar(new THREE.CanvasTexture(pintarParque()));
  parque.colorSpace = THREE.SRGBColorSpace;
  parque.wrapS = parque.wrapT = THREE.RepeatWrapping;
  parque.repeat.set(5, 4);
  const suelo = h.pieza(new THREE.PlaneGeometry(largo + 40, ancho + 34),
    h.guardar(new THREE.MeshStandardMaterial({ map: parque, roughness: 0.7 })), 0, -0.045, 0);
  suelo.rotation.x = -Math.PI / 2;

  // Sofá enorme detrás, con cojines
  const tela = '#2bb3a3';
  h.pieza(new RoundedBoxGeometry(25, 1.9, 5, 4, 0.5), tela, 0, 0.95, -Z - 4);
  h.pieza(new RoundedBoxGeometry(25, 6, 1.8, 4, 0.7), '#239488', 0, 2.6, -Z - 6.6);
  for (const s of [-1, 1]) {
    h.pieza(new RoundedBoxGeometry(2.2, 3.4, 5.4, 4, 0.8), '#239488', s * 12.9, 1.7, -Z - 4);
    h.pieza(new RoundedBoxGeometry(11.4, 0.9, 4.4, 4, 0.4), '#3cc7b6', s * 5.85, 2.1, -Z - 3.7);
    const cojin = h.pieza(new RoundedBoxGeometry(2.7, 2.7, 0.9, 4, 0.4), s < 0 ? '#ffda38' : '#ff6b9d', s * 9.4, 3.4, -Z - 4.6);
    cojin.rotation.set(-0.35, 0, s * 0.25);
  }

  // Izquierda: torre de bloques de construcción
  const bloque = (x, y, z, ancho1, fondo, color) => {
    h.pieza(new THREE.BoxGeometry(ancho1, 1.3, fondo), color, x, y + 0.65, z);
    for (let i = 0.6; i < ancho1; i += 1.2) for (let k = 0.6; k < fondo; k += 1.2) {
      h.pieza(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 12), color, x - ancho1 / 2 + i, y + 1.42, z - fondo / 2 + k);
    }
  };
  const izquierda = -X - 6.2;
  bloque(izquierda, 0, -5.4, 2.4, 4.8, '#ff5d5d');
  bloque(izquierda, 1.3, -6, 2.4, 3.6, '#ffda38');
  bloque(izquierda, 2.6, -6.6, 2.4, 2.4, '#3d8bff');
  bloque(izquierda, 0, 1.4, 2.4, 2.4, '#46c46d');
  bloque(izquierda - 0.4, 0, 6.6, 2.4, 4.8, '#3d8bff');
  bloque(izquierda - 0.4, 1.3, 7.2, 2.4, 2.4, '#ff9f43');

  // Derecha: libros apilados y una taza
  const derecha = X + 6.5;
  [['#ff6b6b', 5.6, 0.1], ['#4b7bec', 5, -0.12], ['#ffda38', 4.4, 0.15]].forEach(([color, fondo, giro], i) => {
    const tapa = h.pieza(new RoundedBoxGeometry(4, 1, fondo, 2, 0.15), color, derecha, 0.5 + i, -5.2);
    const hojas = h.pieza(new THREE.BoxGeometry(4.06, 0.66, fondo - 0.5), '#fff8e6', -0.12, 0, 0, tapa);
    hojas.position.x = -0.12;
    tapa.rotation.y = giro;
  });
  h.pieza(new THREE.CylinderGeometry(1.5, 1.3, 2.6, 24), '#ffffff', derecha - 0.4, 1.3, 3.4);
  h.pieza(new THREE.CylinderGeometry(1.32, 1.32, 0.1, 24), '#6b3f22', derecha - 0.4, 2.58, 3.4);
  const asa = h.pieza(new THREE.TorusGeometry(0.75, 0.24, 8, 18), '#ffffff', derecha - 0.4, 1.4, 5);
  asa.rotation.y = Math.PI / 2;

  // Delante: un lápiz a cada lado, tumbados en el suelo
  for (const s of [-1, 1]) {
    const lapiz = new THREE.Group();
    lapiz.position.set(s * (X + 2.6), 0.4, Z + 0.2);
    lapiz.rotation.y = s * 0.75;
    h.escena.add(lapiz);
    const tumbada = (geometria, color, x, punta = -1) => {
      const p = h.pieza(geometria, color, x, 0, 0, lapiz);
      p.rotation.z = (punta * Math.PI) / 2;
    };
    tumbada(new THREE.CylinderGeometry(0.42, 0.42, 4.6, 6), s < 0 ? '#ff9f43' : '#46c46d', 0);
    tumbada(new THREE.CylinderGeometry(0.44, 0.44, 0.6, 12), '#ff8fb3', -2.6);
    tumbada(new THREE.ConeGeometry(0.42, 1, 6), '#ffe0b0', 2.8);
    tumbada(new THREE.ConeGeometry(0.17, 0.42, 6), TINTA, 3.12);
  }
  return () => {};
}

// ----------------- Texturas -----------------

// Mancha redonda blanca que se difumina (focos y flashes)
function pintarMancha() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const color = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  color.addColorStop(0, '#ffffffff');
  color.addColorStop(0.35, '#fffbe08c');
  color.addColorStop(1, '#fffbe000');
  g.fillStyle = color;
  g.fillRect(0, 0, 128, 128);
  return canvas;
}

function pintarParque() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const g = canvas.getContext('2d');
  const tonos = ['#dba36c', '#d39a63', '#cc925b', '#e0aa74'];
  for (let fila = 0; fila < 4; fila++) {
    for (let i = -1; i < 2; i++) {
      const x = i * 340 + (fila % 2) * 170;
      g.fillStyle = tonos[(fila * 3 + i + 4) % 4];
      g.fillRect(x, fila * 128, 340, 128);
      g.strokeStyle = '#a8743f';
      g.lineWidth = 5;
      g.strokeRect(x, fila * 128, 340, 128);
    }
  }
  return canvas;
}
