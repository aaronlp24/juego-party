// =============================================================
//  CONSTRUID LA TORRE  (individual o por equipos)
//
//  CÓMO SE JUEGA:
//    - Cada equipo (o cada jugador, en modo individual) tiene su torre.
//    - Arriba, una grúa mueve un bloque de lado a lado.
//    - Por turnos, el jugador al que le toca pulsa "SUELTA" en su móvil
//      y el bloque cae sobre la torre.
//    - Lo que sobresale del bloque de abajo se corta y se cae: la torre
//      se va haciendo más estrecha. Si lo clavas encima: ¡Perfecto!
//    - Si el bloque no toca la torre, pierdes una vida ❤️. Con 3 fallos,
//      tu torre se acaba.
//    - Cuanto más alta, más rápido se mueve la grúa.
//
//  PUNTOS: la torre más alta se lleva 100, y las demás, en proporción
//  (una torre de la mitad de pisos, 50).
//
//  CÓMO FUNCIONA POR DENTRO:
//    - Todo se dibuja en un <canvas> con un tamaño "de mentira" de
//      1600 de ancho (y 900 o más de alto) que luego se escala a la pantalla.
//    - La pantalla se divide en columnas: una por torre.
//    - Los bloques se guardan por su CENTRO (respecto al centro de su
//      columna) y su ANCHO. El bloque número 0 es el cimiento.
//    - Cada torre va a su ritmo: tiene su propio "estado":
//        'moviendo'  → el bloque va de lado a lado esperando que lo suelten
//        'cayendo'   → el bloque cae
//        'esperando' → pausa cortita antes del siguiente turno
//        'fuera'     → sin vidas (la torre se queda como está)
// =============================================================

const DURACION = 60;          // segundos que dura el minijuego
const VIDAS = 3;              // fallos que puede tener cada torre
const TIEMPO_TURNO = 5;       // si no pulsa en estos segundos, se suelta solo
const PAUSA_TURNO = 0.45;     // segundos entre que cae un bloque y sale el siguiente
const PERFECTO = 6;           // si cae a menos de esto del centro, ¡perfecto!

// Medidas del dibujo (en el "lienzo de mentira" de 1600 de ancho)
const ANCHO = 1600;
const ALTO_BLOQUE = 40;
const HUECO = 170;            // distancia que queremos entre la grúa y la torre
const GRAVEDAD = 2600;        // para los bloques que caen

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let lienzo = null;          // el <canvas>
let pincel = null;          // su contexto 2D
let torres = [];            // una por equipo o por jugador (ver crearTorre)
let torreDe = {};           // { j1: (la torre en la que juega j1) }
let conectados = new Set(); // ids de los jugadores conectados ahora
let imagenes = {};          // { j1: <img> con su avatar }
// Estas medidas dependen de la forma de la pantalla: las calcula redimensionar()
let escala = 1;             // cuántos píxeles de verdad son 1 del dibujo
let margenX = 0;            // lo que sobra a cada lado si la pantalla es muy ancha
let alto = 900;             // alto del dibujo (más de 900 en pantallas en vertical)
let suelo = 775;            // dónde está el suelo (antes de subir la cámara)
let yGrua = 300;            // altura a la que se mueve el bloque de la grúa
let reloj = 0;              // segundos que lleva el juego (para las animaciones)
let fase = 'jugando';       // 'jugando' → 'final'
let terminado = false;
let cuenta = null;
let textoFinal = '';


export default {
  nombre: 'Construid la torre',
  autor: 'Aaron',
  instrucciones: 'Cuando te toque, pulsa SUELTA para dejar caer el bloque. ¡Lo que sobresale se cae!',
  jugadores: { min: 1, max: 8 },
  equipos: 'si',              // vale para individual y para equipos
  numEquipos: [2, 3, 4],

  empezar(jugadores, herramientas) {
    ctx = herramientas;
    torres = [];
    torreDe = {};
    conectados = new Set(jugadores.map((j) => j.id));
    imagenes = {};
    fase = 'jugando';
    terminado = false;
    textoFinal = '';
    reloj = 0;

    // Cargamos los avatares para dibujarlos en el canvas
    const porId = {};
    for (const j of jugadores) {
      porId[j.id] = j;
      const img = new Image();
      img.src = j.avatar;
      imagenes[j.id] = img;
    }

    // Una torre por equipo, o una por jugador en modo individual
    const grupos = ctx.modo === 'equipos'
      ? ctx.equipos.map((e) => ({ id: e.id, nombre: `${e.emoji} ${e.nombre}`, color: e.color, ids: e.jugadores }))
      : jugadores.map((j) => ({ id: j.id, nombre: j.nombre, color: j.color, ids: [j.id] }));
    grupos.forEach((g, i) => torres.push(crearTorre(g, i, grupos.length, porId)));
    for (const torre of torres) for (const id of torre.ids) torreDe[id] = torre;

    // El canvas, a pantalla completa
    ctx.contenedor.innerHTML = '<canvas style="position:absolute; inset:0; width:100%; height:100%"></canvas>';
    lienzo = ctx.contenedor.querySelector('canvas');
    pincel = lienzo.getContext('2d');
    window.addEventListener('resize', redimensionar);
    redimensionar();

    ctx.mensaje('🏗️ ¡Construid la torre más alta!');
    ctx.sonido('go');
    for (const torre of torres) empezarTurno(torre);
    cuenta = ctx.cuentaAtras(DURACION, acabar);
  },

  alRecibirInput(idJugador, datos) {
    if (fase !== 'jugando' || datos.accion !== 'boton') return;
    const torre = torreDe[idJugador];
    // Solo cuenta si es su turno y el bloque se está moviendo
    if (torre && torre.estado === 'moviendo' && torre.ids[torre.turno] === idJugador) soltar(torre);
  },

  actualizar(dt) {
    reloj += dt;
    for (const torre of torres) actualizarTorre(torre, dt);
    dibujar();

    // Si todas las torres se han quedado sin vidas, se acaba antes
    if (fase === 'jugando' && torres.every((t) => t.estado === 'fuera')) acabar();
  },

  haTerminado() {
    return terminado;
  },

  // La torre más alta: 100. Las demás, en proporción a sus pisos.
  // En equipos damos los puntos al equipo (e1…) y a cada uno de sus jugadores.
  puntos() {
    const maximo = Math.max(...torres.map(pisos));
    const resultado = {};
    for (const torre of torres) {
      const puntos = maximo > 0 ? Math.round((100 * pisos(torre)) / maximo) : 0;
      resultado[torre.id] = puntos;
      for (const id of torre.ids) resultado[id] = puntos;
    }
    return resultado;
  },

  limpiar() {
    window.removeEventListener('resize', redimensionar);
    lienzo = null;
    pincel = null;
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    // Si le tocaba a él, pasamos el turno al siguiente de su equipo
    const torre = torreDe[id];
    if (torre && torre.estado === 'moviendo' && torre.ids[torre.turno] === id && torre.ids.length > 1) {
      empezarTurno(torre);
    }
  },
  alVolverJugador(id) {
    conectados.add(id);
    const torre = torreDe[id];
    if (torre) enviarPantallas(torre); // que vuelva a ver lo que toca
  },
};


// =============================================================
//  LÓGICA DE CADA TORRE
// =============================================================

function crearTorre(grupo, indice, total, porId) {
  const anchoColumna = ANCHO / total;
  const anchoBase = Math.min(anchoColumna * 0.6, 260);
  return {
    id: grupo.id,
    nombre: grupo.nombre,
    color: grupo.color,
    ids: grupo.ids,
    nombres: Object.fromEntries(grupo.ids.map((id) => [id, porId[id]?.nombre || '?'])),
    // Columna de la pantalla donde se dibuja
    x0: indice * anchoColumna,
    anchoColumna,
    amplitud: Math.min(anchoColumna * 0.32, 230), // cuánto se mueve la grúa a cada lado
    // Los bloques puestos: el 0 es el cimiento
    bloques: [{ centro: 0, ancho: anchoBase }],
    vidas: VIDAS,
    turno: -1,               // índice (en ids) del jugador al que le toca
    estado: 'esperando',
    tiempo: 0,               // segundos que lleva en el estado actual
    onda: 0,                 // en qué punto del vaivén está la grúa (ver empezarTurno)
    movil: null,             // el bloque de la grúa: { centro, ancho }
    caida: null,             // el bloque cayendo: { centro, ancho, y, vy }
    trozos: [],              // trozos cortados cayendo: { centro, ancho, y, vy, giro, vgiro }
    textos: [],              // textos flotantes: { texto, color, y, vida }
    motas: [],               // polvo y chispas: { x, y, vx, vy, radio, color, vida }
    golpe: 1,                // segundos desde que cayó el último bloque (para aplastarlo)
    grua: 0,                 // dónde está la cabina de la grúa
    zoom: 1,                 // al final se aleja para que se vean las torres enteras
    camara: 0,               // cuánto ha subido la "cámara" (para ver la punta de la torre)
  };
}

// Número de pisos (sin contar el cimiento)
function pisos(torre) {
  return torre.bloques.length - 1;
}

// El bloque de más arriba de la torre
function cima(torre) {
  return torre.bloques[torre.bloques.length - 1];
}

// Le toca al siguiente jugador (conectado) de la torre
function empezarTurno(torre) {
  const n = torre.ids.length;
  for (let paso = 1; paso <= n; paso++) {
    const siguiente = (torre.turno + paso) % n;
    if (conectados.has(torre.ids[siguiente]) || paso === n) {
      torre.turno = siguiente;
      break;
    }
  }
  torre.estado = 'moviendo';
  torre.tiempo = 0;
  // El bloque sale por un lado (una vez por la derecha y otra por la izquierda),
  // nunca encima de la torre: si no, pulsando enseguida sería un perfecto gratis.
  torre.onda = pisos(torre) % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
  torre.movil = { centro: Math.sin(torre.onda) * torre.amplitud, ancho: cima(torre).ancho };
  enviarPantallas(torre);
}

// Manda a los móviles de la torre lo que les toca ver
function enviarPantallas(torre) {
  const idTurno = torre.ids[torre.turno];
  for (const id of torre.ids) {
    if (torre.estado === 'fuera' || fase !== 'jugando') {
      ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🏗️', texto: `Vuestra torre: ${pisos(torre)} pisos` });
    } else if (id === idTurno) {
      ctx.mandarPantalla(id, {
        tipo: 'botones',
        titulo: '¡Te toca! Mira la tele',
        opciones: [{ texto: '⬇️ ¡SUELTA!', color: torre.color }],
      });
    } else {
      ctx.mandarPantalla(id, { tipo: 'espera', emoji: '👀', texto: `Turno de ${torre.nombres[idTurno]}` });
    }
  }
}

// El bloque de la grúa empieza a caer
function soltar(torre) {
  torre.estado = 'cayendo';
  torre.caida = { ...torre.movil, y: yGrua - torre.camara, vy: 0 };
  torre.movil = null;
}

function actualizarTorre(torre, dt) {
  torre.tiempo += dt;

  // La cámara sube poco a poco para que la punta de la torre se vea
  const yCima = suelo - (pisos(torre) + 1) * ALTO_BLOQUE; // arriba del bloque de la cima
  const objetivo = fase === 'final' ? 0 : Math.max(0, yGrua + HUECO - yCima);
  torre.camara += (objetivo - torre.camara) * Math.min(1, dt * (fase === 'final' ? 2.5 : 4));
  // Al final bajamos al suelo y nos alejamos, todas igual, para comparar las torres
  if (fase === 'final') {
    const masAlta = (Math.max(...torres.map(pisos)) + 1) * ALTO_BLOQUE;
    const zoomFinal = Math.min(1, (suelo - yGrua - 110) / masAlta);
    torre.zoom += (zoomFinal - torre.zoom) * Math.min(1, dt * 2.5);
  }
  torre.golpe += dt;

  if (fase === 'jugando') {
    if (torre.estado === 'moviendo') {
      // De lado a lado; cuanto más alta la torre, más rápido
      const velocidad = Math.min(5, 2 + 0.15 * pisos(torre));
      torre.onda += velocidad * dt;
      torre.movil.centro = Math.sin(torre.onda) * torre.amplitud;
      torre.grua = torre.movil.centro;
      // Si no pulsa a tiempo, se suelta solo
      if (torre.tiempo > TIEMPO_TURNO) soltar(torre);
    } else if (torre.estado === 'cayendo') {
      const c = torre.caida;
      c.vy += GRAVEDAD * dt;
      c.y += c.vy * dt;
      // ¿Ha llegado encima de la cima? (y = parte de arriba del bloque, en el "mundo")
      const yDestino = suelo - (pisos(torre) + 2) * ALTO_BLOQUE;
      if (c.y >= yDestino) aterrizar(torre, yDestino);
    } else if (torre.estado === 'esperando') {
      // La grúa vuelve al lado por el que saldrá el siguiente (ver empezarTurno)
      const lado = pisos(torre) % 2 === 0 ? torre.amplitud : -torre.amplitud;
      torre.grua += (lado - torre.grua) * Math.min(1, dt * 12);
      if (torre.tiempo > PAUSA_TURNO) empezarTurno(torre);
    }
  }

  // Trozos que se caen (giran un poco mientras caen)
  for (const t of torre.trozos) {
    t.vy += GRAVEDAD * dt;
    t.y += t.vy * dt;
    t.giro += t.vgiro * dt;
  }
  torre.trozos = torre.trozos.filter((t) => t.y < suelo + torre.camara + 400);

  // Polvo y chispas
  for (const m of torre.motas) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.vy += 500 * dt;
    m.vida -= dt;
  }
  torre.motas = torre.motas.filter((m) => m.vida > 0);

  // Textos flotantes: suben y desaparecen
  for (const t of torre.textos) {
    t.y -= 40 * dt;
    t.vida -= dt;
  }
  torre.textos = torre.textos.filter((t) => t.vida > 0);
}

// El bloque llega a la torre: miramos cuánto se solapa con el de abajo
function aterrizar(torre, y) {
  const c = torre.caida;
  const abajo = cima(torre);
  torre.caida = null;
  torre.estado = 'esperando';
  torre.tiempo = 0;

  const izquierda = Math.max(c.centro - c.ancho / 2, abajo.centro - abajo.ancho / 2);
  const derecha = Math.min(c.centro + c.ancho / 2, abajo.centro + abajo.ancho / 2);
  const solape = derecha - izquierda;

  if (solape <= 0) {
    // ¡Fallo! El bloque entero se cae
    torre.trozos.push({ ...c, y, vy: 0, giro: 0, vgiro: c.centro > abajo.centro ? 3 : -3 });
    torre.vidas--;
    flotar(torre, '¡Fallo! 💔', '#ff5a5a');
    ctx.sonido('tic', { velocidad: 0.6 });
    if (torre.vidas <= 0) {
      torre.estado = 'fuera';
      torre.textos = []; // ya sale el cartel de «¡Obra cerrada!»
      enviarPantallas(torre);
    }
    return;
  }

  if (Math.abs(c.centro - abajo.centro) < PERFECTO) {
    // ¡Perfecto! Lo colocamos justo encima, sin cortar nada
    torre.bloques.push({ centro: abajo.centro, ancho: abajo.ancho });
    torre.golpe = 0;
    soltarMotas(torre, y + ALTO_BLOQUE, ['#ffda38', '#ffffff', '#ff9f43'], 26);
    flotar(torre, '¡Perfecto! ✨', '#ffe14d');
    ctx.sonido('puntos', { volumen: 0.6 });
    return;
  }

  // Lo normal: nos quedamos con la parte que se apoya y el resto se cae
  torre.bloques.push({ centro: (izquierda + derecha) / 2, ancho: solape });
  torre.golpe = 0;
  soltarMotas(torre, y + ALTO_BLOQUE, ['#ffffff'], 10);
  const sobraIzquierda = izquierda - (c.centro - c.ancho / 2);
  const trozo = sobraIzquierda > 0
    ? { centro: c.centro - c.ancho / 2 + sobraIzquierda / 2, ancho: sobraIzquierda, vgiro: -2.5 }
    : { centro: derecha + (c.ancho - solape) / 2, ancho: c.ancho - solape, vgiro: 2.5 };
  torre.trozos.push({ ...trozo, y, vy: 0, giro: 0 });
  ctx.sonido('tic');
}

// Polvo (o chispas) que sale de los dos lados del último bloque
function soltarMotas(torre, y, colores, cuantas) {
  const { centro, ancho } = cima(torre);
  for (let i = 0; i < cuantas; i++) {
    const lado = i % 2 ? 1 : -1;
    torre.motas.push({
      x: centro + (lado * ancho) / 2, y,
      vx: lado * (40 + Math.random() * 220), vy: -60 - Math.random() * 220,
      radio: 3 + Math.random() * 6, color: colores[i % colores.length], vida: 0.3 + Math.random() * 0.4,
    });
  }
}

// Un texto que sube y desaparece encima de la torre
function flotar(torre, texto, color) {
  // Si ya hay otro texto, este sale un poco más abajo para que no se pisen
  torre.textos.push({ texto, color, y: yGrua + 90 + 50 * torre.textos.length, vida: 1.2 });
}

// Se acaba el tiempo (o todas las torres están fuera)
function acabar() {
  if (fase === 'final') return;
  fase = 'final';
  cuenta?.parar();
  for (const torre of torres) {
    torre.movil = null;
    torre.caida = null; // si había un bloque cayendo, ya no cuenta
    if (torre.estado !== 'fuera') torre.estado = 'esperando';
    enviarPantallas(torre);
  }

  // ¿Quién la tiene más alta?
  const maximo = Math.max(...torres.map(pisos));
  const mejores = torres.filter((t) => pisos(t) === maximo);
  if (maximo === 0) {
    textoFinal = 'Ninguna torre… 😅';
  } else if (mejores.length > 1) {
    textoFinal = `¡Empate a ${maximo} pisos!`;
  } else {
    textoFinal = `¡${mejores[0].nombre}: ${maximo} pisos!`;
    const columna = mejores[0].x0 + mejores[0].anchoColumna / 2;
    ctx.confeti({ colores: [mejores[0].color, '#ffffff'], x: columna / ANCHO, y: 0.4 });
  }
  ctx.mensaje(`🏆 ${textoFinal}`);
  ctx.sonido('fanfarria');
  ctx.esperar(4000, () => {
    terminado = true;
  });
}


// =============================================================
//  DIBUJO
// =============================================================

const TINTA = '#152f59';                       // el azul oscuro de los bordes del juego
const LETRA = '"Lilita One", sans-serif';      // la letra de los títulos

// El cielo según lo alta que va la torre: [altura, color de arriba, color de abajo]
const CIELOS = [
  [0, '#58bdf7', '#d6f4ff'],      // de día
  [380, '#6f7bea', '#ffc59a'],    // atardecer
  [850, '#141c4f', '#5f4bb0'],    // ¡de noche, con estrellas!
];
// Nubes: [x, altura, tamaño, velocidad]. Las altas solo se ven si subes.
const NUBES = [
  [120, 300, 1, 9], [560, 420, .7, 14], [980, 260, 1.1, 7], [1380, 460, .8, 12],
  [300, -60, .9, 11], [860, -160, 1.2, 8], [1300, -40, .8, 15], [600, -420, 1, 10], [1150, -520, .8, 13],
];
// Los edificios del fondo: [x, ancho, alto]
const CIUDAD = [
  [0, 120, 150], [110, 90, 230], [210, 140, 120], [340, 80, 200], [430, 130, 160], [570, 90, 260], [670, 150, 130], [810, 100, 210],
  [920, 120, 150], [1050, 80, 250], [1140, 140, 140], [1290, 90, 220], [1390, 120, 170], [1520, 100, 240],
];

// Ajusta el canvas al tamaño de la pantalla (nítido en pantallas con mucha resolución).
// El dibujo mide siempre 1600 de ancho. En una pantalla en vertical es más alto y así la llena.
function redimensionar() {
  if (!lienzo) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  lienzo.width = lienzo.clientWidth * ratio;
  lienzo.height = lienzo.clientHeight * ratio;
  escala = Math.min(lienzo.width / ANCHO, lienzo.height / 900) || 1;
  margenX = (lienzo.width / escala - ANCHO) / 2;
  alto = lienzo.height / escala;
  suelo = alto - 125 * tamanoCartel();
  yGrua = Math.max(300, suelo - 1500);
}

// En vertical, los carteles de abajo son más grandes (la pantalla es más estrecha)
function tamanoCartel() {
  return Math.min(1.5, alto / 900);
}

// Mezcla dos colores "#rrggbb": 0 = el primero, 1 = el segundo
function mezclar(a, b, cuanto) {
  const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16);
  const canal = (mover) => {
    const de = (n >> mover) & 255, hasta = (m >> mover) & 255;
    return Math.round(de + (hasta - de) * cuanto);
  };
  return `rgb(${canal(16)}, ${canal(8)}, ${canal(0)})`;
}

function dibujar() {
  if (!pincel) return;
  const p = pincel;
  p.setTransform(escala, 0, 0, escala, margenX * escala, 0);
  p.lineJoin = 'round';
  p.lineCap = 'round';

  torres.forEach((torre, i) => {
    // Las columnas de los lados llegan hasta el borde de la pantalla
    const x0 = i === 0 ? -margenX : torre.x0;
    const x1 = i === torres.length - 1 ? ANCHO + margenX : torre.x0 + torre.anchoColumna;
    p.save();
    p.beginPath();
    p.rect(x0, 0, x1 - x0, alto);
    p.clip(); // que nada se salga de su columna
    dibujarPaisaje(p, x0, x1 - x0, torre.camara);
    dibujarTorre(p, torre);
    p.restore();
  });

  // Separaciones entre columnas (al final se quitan: es un solo paisaje)
  if (fase === 'jugando') {
    p.fillStyle = '#ffffff66';
    for (const torre of torres.slice(1)) p.fillRect(torre.x0 - 2, 0, 4, alto);
  }
  for (const torre of torres) dibujarCartel(p, torre);
  if (textoFinal) texto(p, textoFinal, ANCHO / 2, yGrua - 95, 96 * tamanoCartel(), '#ffffff', ANCHO - 80);
}

// Cielo, nubes, ciudad y suelo. Lo que está más lejos se mueve menos al subir.
function dibujarPaisaje(p, x0, ancho, cam) {
  // ¿Entre qué dos cielos estamos?
  let i = 0;
  while (i < CIELOS.length - 2 && cam > CIELOS[i + 1][0]) i++;
  const [desde, arribaA, abajoA] = CIELOS[i];
  const [hasta, arribaB, abajoB] = CIELOS[i + 1];
  const paso = Math.min(1, (cam - desde) / (hasta - desde));
  const cielo = p.createLinearGradient(0, 0, 0, alto);
  cielo.addColorStop(0, mezclar(arribaA, arribaB, paso));
  cielo.addColorStop(1, mezclar(abajoA, abajoB, paso));
  p.fillStyle = cielo;
  p.fillRect(x0, 0, ancho, alto);

  // Estrellas que parpadean y la luna (solo muy arriba)
  const noche = Math.max(0, Math.min(1, (cam - 380) / 400));
  if (noche > 0) {
    p.fillStyle = '#ffffff';
    for (let n = 0; n < 70; n++) {
      p.globalAlpha = noche * (0.55 + 0.45 * Math.sin(reloj * 2 + n));
      circulo(p, (n * 397) % ANCHO, (n * 211) % alto, 2 + (n % 3));
    }
    p.globalAlpha = noche;
    p.fillStyle = '#fff3c4';
    circulo(p, 1290, alto * 0.42 + (cam - 850) * 0.2, 60);
    p.fillStyle = '#ecd99a';
    circulo(p, 1272, alto * 0.42 - 12 + (cam - 850) * 0.2, 12);
    circulo(p, 1310, alto * 0.42 + 20 + (cam - 850) * 0.2, 9);
    p.globalAlpha = 1;
  }

  // El sol, que se esconde al subir
  p.fillStyle = '#fff2a8';
  circulo(p, 1290, suelo - 400 + cam * 0.9, 85 + Math.sin(reloj * 1.5) * 4);
  p.fillStyle = '#ffd93b';
  circulo(p, 1290, suelo - 400 + cam * 0.9, 62);

  // Nubes
  p.fillStyle = '#ffffff';
  p.globalAlpha = 0.9 - 0.6 * noche;
  for (const [x, y, tamano, velocidad] of NUBES) {
    const vuelta = ANCHO + 2 * margenX + 300;
    nube(p, ((x + reloj * velocidad) % vuelta) - margenX - 150, suelo - 775 + y + cam * 0.6, tamano);
  }
  p.globalAlpha = 1;

  // La ciudad del fondo y el suelo
  if (cam < 900) {
    p.fillStyle = mezclar('#a8def5', '#8d7fd0', Math.min(1, cam / 500));
    for (const [x, anchoCasa, altoCasa] of CIUDAD) p.fillRect(x, suelo - altoCasa + cam * 0.8, anchoCasa, altoCasa + 400);
    p.fillRect(-margenX, suelo - 90 + cam * 0.8, ANCHO + 2 * margenX, 500);
  }
  if (suelo + cam < alto + 60) {
    p.fillStyle = '#6fd05a';
    p.fillRect(x0, suelo + cam, ancho, alto);
    p.fillStyle = '#a5ea6d';
    p.fillRect(x0, suelo + cam, ancho, 14);
    p.fillStyle = TINTA;
    p.fillRect(x0, suelo + cam - 5, ancho, 5);
  }
}

function dibujarTorre(p, torre) {
  const centroX = torre.x0 + torre.anchoColumna / 2;
  const { camara: cam, zoom } = torre;
  // De una altura "del mundo" a la pantalla (con la cámara y el zoom del final)
  const enPantalla = (y) => suelo + (y - suelo) * zoom + cam;

  p.save();
  p.translate(centroX, suelo + cam);
  p.scale(zoom, zoom);
  p.translate(0, -suelo);

  // Los pisos. El último que ha caído se aplasta un momento
  torre.bloques.forEach((b, i) => {
    const y = suelo - (i + 1) * ALTO_BLOQUE;
    if (enPantalla(y) > alto || enPantalla(y) < -ALTO_BLOQUE) return; // fuera de la pantalla: no se dibuja
    const ultimo = i === torre.bloques.length - 1;
    const aplasta = ultimo && i > 0 ? 0.35 * Math.max(0, 1 - torre.golpe / 0.2) : 0;
    if (i === 0) planta(p, b.ancho, y, torre.color);
    else bloque(p, b.centro, y, b.ancho, torre.color, i, aplasta);
  });

  // Trozos que se caen
  for (const t of torre.trozos) {
    p.save();
    p.translate(t.centro, t.y + ALTO_BLOQUE / 2);
    p.rotate(t.giro);
    bloque(p, 0, -ALTO_BLOQUE / 2, t.ancho, torre.color, 1);
    p.restore();
  }

  // El bloque cayendo
  if (torre.caida) bloque(p, torre.caida.centro, torre.caida.y, torre.caida.ancho, torre.color, pisos(torre) + 1);

  // Polvo y chispas
  for (const m of torre.motas) {
    p.globalAlpha = Math.min(1, m.vida * 2.5);
    p.fillStyle = m.color;
    circulo(p, m.x, m.y, m.radio);
  }
  p.globalAlpha = 1;
  p.restore();

  if (fase === 'jugando') dibujarGrua(p, torre, centroX);
  else dibujarAltura(p, torre, centroX + cima(torre).centro * zoom, enPantalla(suelo - torre.bloques.length * ALTO_BLOQUE));

  // Textos flotantes: entran dando un salto
  for (const t of torre.textos) {
    p.globalAlpha = Math.min(1, t.vida * 2);
    const salto = 1 + 0.5 * Math.max(0, (t.vida - 1.05) / 0.15);
    texto(p, t.texto, centroX, t.y, 44 * salto, t.color, torre.anchoColumna - 10);
    p.globalAlpha = 1;
  }

  // Sin vidas: la columna se apaga
  if (torre.estado === 'fuera' && fase === 'jugando') {
    p.fillStyle = '#152f5988';
    p.fillRect(torre.x0 - margenX, 0, torre.anchoColumna + 2 * margenX, alto);
    texto(p, '🚧', centroX, yGrua + 40, 90, '#ffffff');
    texto(p, '¡Obra cerrada!', centroX, yGrua + 110, 46, '#ffffff', torre.anchoColumna - 20);
  }
}

// La grúa: una viga amarilla, y la cabina con la cara del que la maneja
function dibujarGrua(p, torre, centroX) {
  const yViga = yGrua - 160;
  p.lineWidth = 5;
  p.strokeStyle = TINTA;
  p.fillStyle = '#ffb92e';
  p.fillRect(torre.x0 - margenX, yViga, torre.anchoColumna + 2 * margenX, 22);
  // Los hierros en zigzag de la viga
  p.lineWidth = 4;
  p.beginPath();
  for (let x = torre.x0 - 25; x < torre.x0 + torre.anchoColumna + 25; x += 25) {
    p.moveTo(x, yViga + 20);
    p.lineTo(x + 12.5, yViga + 2);
    p.lineTo(x + 25, yViga + 20);
  }
  p.stroke();
  p.fillStyle = TINTA;
  p.fillRect(torre.x0 - margenX, yViga - 5, torre.anchoColumna + 2 * margenX, 5);
  p.fillRect(torre.x0 - margenX, yViga + 22, torre.anchoColumna + 2 * margenX, 5);
  if (torre.estado === 'fuera') return;

  // El cable con su gancho, y el bloque colgando
  const x = centroX + torre.grua;
  const yGancho = torre.movil ? yGrua - 24 : yGrua - 60;
  p.lineWidth = 5;
  p.beginPath();
  p.moveTo(x, yViga + 70);
  p.lineTo(x, yGancho);
  if (torre.movil) {
    const lado = Math.min(torre.movil.ancho / 2 - 6, 45);
    p.moveTo(x - lado, yGrua + 2);
    p.lineTo(x, yGancho);
    p.lineTo(x + lado, yGrua + 2);
  }
  p.stroke();
  p.fillStyle = '#ffda38';
  circulo(p, x, yGancho, 8, 4);
  if (torre.movil) bloque(p, x, yGrua, torre.movil.ancho, torre.color, pisos(torre) + 1);

  // La cabina
  const id = torre.ids[torre.turno];
  p.fillStyle = '#ffda38';
  caja(p, x - 38, yViga + 10, 76, 72, 16, 5);
  avatar(p, id, x, yViga + 46, 27);

  // El nombre de a quién le toca. Se va vaciando con el tiempo que le queda
  const ancho = Math.min(torre.anchoColumna - 16, 260);
  const queda = torre.movil ? Math.max(0, 1 - torre.tiempo / TIEMPO_TURNO) : 0;
  const yNombre = yViga - 58;
  p.save();
  p.beginPath();
  p.roundRect(centroX - ancho / 2, yNombre, ancho, 42, 21);
  p.fillStyle = '#ffffff';
  p.fill();
  p.clip();
  p.fillStyle = queda < 0.35 ? '#ff9aa2' : '#ffda38';
  p.fillRect(centroX - ancho / 2, yNombre, ancho * queda, 42);
  p.restore();
  p.lineWidth = 5;
  p.strokeStyle = TINTA;
  p.beginPath();
  p.roundRect(centroX - ancho / 2, yNombre, ancho, 42, 21);
  p.stroke();
  letras(p, torre.nombres[id], centroX, yNombre + 31, 28, ancho - 24);
}

// Al final: cuántos pisos tiene cada torre, y una bandera para la más alta
function dibujarAltura(p, torre, x, y) {
  const maximo = Math.max(...torres.map(pisos));
  if (pisos(torre) === maximo && maximo > 0) {
    p.strokeStyle = TINTA;
    p.lineWidth = 6;
    p.fillStyle = torre.color;
    const onda = Math.sin(reloj * 7) * 5;
    p.beginPath();
    p.moveTo(x, y - 78);
    p.quadraticCurveTo(x + 28, y - 92 + onda, x + 56, y - 74 + onda);
    p.lineTo(x + 56, y - 40 + onda);
    p.quadraticCurveTo(x + 28, y - 56 + onda, x, y - 42);
    p.closePath();
    p.fill();
    p.stroke();
    p.beginPath();
    p.moveTo(x, y);
    p.lineTo(x, y - 82);
    p.stroke();
    texto(p, pisos(torre), x, y - 98, 64, '#ffda38');
  } else {
    texto(p, pisos(torre), x, y - 16, 48, '#ffffff');
  }
}

// El cartel de abajo: nombre, pisos y vidas
function dibujarCartel(p, torre) {
  const centroX = torre.x0 + torre.anchoColumna / 2;
  const ancho = Math.min(torre.anchoColumna - 14, 380);
  const k = Math.min(tamanoCartel(), ancho / 175); // para que quepa en columnas estrechas
  const x = centroX - ancho / 2;
  const y = alto - 96 * k;

  p.fillStyle = TINTA; // el relieve
  p.beginPath();
  p.roundRect(x - 2, y + 6, ancho + 4, 80 * k, 18 * k);
  p.fill();
  p.fillStyle = '#ffffff';
  caja(p, x, y, ancho, 78 * k, 18 * k, 5);
  p.fillStyle = torre.color;
  p.beginPath();
  p.roundRect(x + 2.5, y + 2.5, ancho - 5, 36 * k, [15 * k, 15 * k, 0, 0]);
  p.fill();
  texto(p, torre.nombre, centroX, y + 29 * k, 27 * k, '#ffffff', ancho - 20);

  const n = pisos(torre);
  letras(p, n === 1 ? '1 piso' : `${n} pisos`, x + ancho * 0.27, y + 66 * k, 26 * k, ancho * 0.44);
  for (let i = 0; i < VIDAS; i++) {
    // Con una sola vida, el corazón que queda late
    const late = torre.vidas === 1 && i === 0 && fase === 'jugando' ? 1 + 0.18 * Math.sin(reloj * 9) : 1;
    corazon(p, x + ancho * 0.76 + (i - 1) * 23 * k, y + 57 * k, 9 * k * late, i < torre.vidas ? '#ff4f6a' : '#c9d3e6');
  }

  // La corona, para quien va ganando
  if (fase === 'jugando' && n > 0 && n === Math.max(...torres.map(pisos))) {
    p.save();
    p.translate(x + 12 * k, y + 4 + Math.sin(reloj * 4) * 3);
    p.rotate(-0.35);
    p.font = `${38 * k}px sans-serif`;
    p.textAlign = 'center';
    p.fillStyle = '#000';
    p.fillText('👑', 0, 0);
    p.restore();
  }
}

// Un piso, con sus ventanas. (x = centro, y = parte de arriba)
function bloque(p, x, y, ancho, color, numero, aplasta = 0) {
  p.save();
  p.translate(x, y + ALTO_BLOQUE);
  p.scale(1 + aplasta * 0.3, 1 - aplasta);
  // Un piso claro y otro oscuro
  p.fillStyle = mezclar(color, numero % 2 ? '#ffffff' : TINTA, 0.13);
  const redondo = Math.min(7, ancho / 3);
  p.beginPath();
  p.roundRect(-ancho / 2 + 2, -ALTO_BLOQUE + 2, Math.max(1, ancho - 4), ALTO_BLOQUE - 4, redondo);
  p.fill();
  p.fillStyle = '#ffffff55';                                     // brillo de arriba
  p.fillRect(-ancho / 2 + 4, -ALTO_BLOQUE + 4, Math.max(0, ancho - 8), 5);
  p.strokeStyle = TINTA;
  p.lineWidth = Math.min(4, ancho / 2);
  p.stroke();

  const cuantas = Math.floor((ancho - 12) / 30);
  for (let i = 0; i < cuantas; i++) {
    const encendida = (numero * 7 + i * 5) % 4 === 0;
    p.fillStyle = encendida ? '#fff07a' : '#dff5ff';
    p.lineWidth = 3;
    p.beginPath();
    p.roundRect((i - (cuantas - 1) / 2) * 30 - 8, -29, 16, 19, 3);
    p.fill();
    p.stroke();
  }
  p.restore();
}

// La planta baja: con su puerta y un toldo
function planta(p, ancho, y, color) {
  p.strokeStyle = TINTA;
  p.fillStyle = '#fff0cf';
  caja(p, -ancho / 2 + 2, y + 2, ancho - 4, ALTO_BLOQUE - 2, 4, 4);
  p.fillStyle = mezclar(color, TINTA, 0.25);
  caja(p, -11, y + 13, 22, ALTO_BLOQUE - 14, 4, 3);
  // El toldo, a rayas
  const rayas = 2 * Math.round(ancho / 36) + 1;
  for (let i = 0; i < rayas; i++) {
    p.fillStyle = i % 2 ? '#ffffff' : color;
    p.fillRect(-ancho / 2 + 4 + (i * (ancho - 8)) / rayas, y + 4, (ancho - 8) / rayas + 1, 9);
  }
}

// ----- Formas sueltas -----

// Rectángulo redondeado con borde (con el color que tenga puesto el pincel)
function caja(p, x, y, ancho, altura, redondo, borde) {
  p.beginPath();
  p.roundRect(x, y, ancho, altura, redondo);
  p.fill();
  p.strokeStyle = TINTA;
  p.lineWidth = borde;
  p.stroke();
}

function circulo(p, x, y, radio, borde = 0) {
  p.beginPath();
  p.arc(x, y, radio, 0, Math.PI * 2);
  p.fill();
  if (!borde) return;
  p.strokeStyle = TINTA;
  p.lineWidth = borde;
  p.stroke();
}

function nube(p, x, y, tamano) {
  for (const [dx, dy, radio] of [[-52, 6, 30], [-14, -14, 42], [34, -2, 34], [66, 12, 22]]) {
    circulo(p, x + dx * tamano, y + dy * tamano, radio * tamano);
  }
  p.fillRect(x - 52 * tamano, y + 4 * tamano, 118 * tamano, 30 * tamano);
}

function corazon(p, x, y, radio, color) {
  p.beginPath();
  p.moveTo(x, y + radio);
  p.bezierCurveTo(x - radio * 2, y - radio * 0.3, x - radio * 0.9, y - radio * 1.5, x, y - radio * 0.4);
  p.bezierCurveTo(x + radio * 0.9, y - radio * 1.5, x + radio * 2, y - radio * 0.3, x, y + radio);
  p.strokeStyle = TINTA;
  p.lineWidth = radio * 0.45;
  p.stroke();
  p.fillStyle = color;
  p.fill();
}

// Letras azules, sin borde. Si no caben en "maximo", se hacen más pequeñas.
function letras(p, contenido, x, y, tamano, maximo = Infinity) {
  p.font = `${tamano}px ${LETRA}`;
  const ancho = p.measureText(contenido).width;
  if (ancho > maximo) p.font = `${(tamano * maximo) / ancho}px ${LETRA}`;
  p.textAlign = 'center';
  p.fillStyle = TINTA;
  p.fillText(contenido, x, y);
}

// Letras de color con el borde azul gordo, como los títulos del juego
function texto(p, contenido, x, y, tamano, color, maximo = Infinity) {
  p.font = `${tamano}px ${LETRA}`;
  const ancho = p.measureText(contenido).width + tamano * 0.2;
  const real = ancho > maximo ? (tamano * maximo) / ancho : tamano;
  p.font = `${real}px ${LETRA}`;
  p.textAlign = 'center';
  p.lineWidth = real * 0.2;
  p.strokeStyle = TINTA;
  p.strokeText(contenido, x, y);
  p.strokeText(contenido, x, y + real * 0.06);
  p.fillStyle = color;
  p.fillText(contenido, x, y);
}

// El avatar de un jugador en un círculo blanco
function avatar(p, id, x, y, radio) {
  p.fillStyle = '#ffffff';
  circulo(p, x, y, radio, 4);
  const img = imagenes[id];
  if (!img?.complete || !img.naturalWidth) return;
  p.save();
  p.beginPath();
  p.arc(x, y, radio - 2, 0, Math.PI * 2);
  p.clip();
  p.drawImage(img, x - radio, y - radio, radio * 2, radio * 2);
  p.restore();
}
