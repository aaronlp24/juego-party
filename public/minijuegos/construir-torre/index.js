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
//      1600 x 900 que luego se escala a la pantalla.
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

// Medidas del dibujo (en el "lienzo de mentira" de 1600 x 900)
const ANCHO = 1600, ALTO = 900;
const SUELO = 780;            // dónde está el suelo (antes de subir la cámara)
const ALTO_BLOQUE = 40;
const Y_GRUA = 230;           // altura a la que se mueve el bloque de la grúa
const HUECO = 230;            // distancia que queremos entre la grúa y la torre
const GRAVEDAD = 2600;        // para los bloques que caen

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let lienzo = null;          // el <canvas>
let pincel = null;          // su contexto 2D
let torres = [];            // una por equipo o por jugador (ver crearTorre)
let torreDe = {};           // { j1: (la torre en la que juega j1) }
let conectados = new Set(); // ids de los jugadores conectados ahora
let imagenes = {};          // { j1: <img> con su avatar }
let fase = 'jugando';       // 'jugando' → 'final'
let terminado = false;
let cuenta = null;
let textoFinal = '';
let colorFinal = '#fff';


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
    ctx.contenedor.innerHTML = '<canvas style="position:absolute; inset:0; width:100%; height:100%; background:#8fd3ff"></canvas>';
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
  torre.caida = { ...torre.movil, y: Y_GRUA - torre.camara, vy: 0 };
  torre.movil = null;
}

function actualizarTorre(torre, dt) {
  torre.tiempo += dt;

  // La cámara sube poco a poco para que la punta de la torre se vea
  const yCima = SUELO - (pisos(torre) + 1) * ALTO_BLOQUE; // arriba del bloque de la cima
  const objetivo = Math.max(0, Y_GRUA + HUECO - yCima);
  torre.camara += (objetivo - torre.camara) * Math.min(1, dt * 4);

  if (fase === 'jugando') {
    if (torre.estado === 'moviendo') {
      // De lado a lado; cuanto más alta la torre, más rápido
      const velocidad = Math.min(5, 2 + 0.15 * pisos(torre));
      torre.onda += velocidad * dt;
      torre.movil.centro = Math.sin(torre.onda) * torre.amplitud;
      // Si no pulsa a tiempo, se suelta solo
      if (torre.tiempo > TIEMPO_TURNO) soltar(torre);
    } else if (torre.estado === 'cayendo') {
      const c = torre.caida;
      c.vy += GRAVEDAD * dt;
      c.y += c.vy * dt;
      // ¿Ha llegado encima de la cima? (y = parte de arriba del bloque, en el "mundo")
      const yDestino = SUELO - (pisos(torre) + 2) * ALTO_BLOQUE;
      if (c.y >= yDestino) aterrizar(torre, yDestino);
    } else if (torre.estado === 'esperando' && torre.tiempo > PAUSA_TURNO) {
      empezarTurno(torre);
    }
  }

  // Trozos que se caen (giran un poco mientras caen)
  for (const t of torre.trozos) {
    t.vy += GRAVEDAD * dt;
    t.y += t.vy * dt;
    t.giro += t.vgiro * dt;
  }
  torre.trozos = torre.trozos.filter((t) => t.y < SUELO + torre.camara + 400);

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
      flotar(torre, '¡Sin vidas!', '#ffffff');
      enviarPantallas(torre);
    }
    return;
  }

  if (Math.abs(c.centro - abajo.centro) < PERFECTO) {
    // ¡Perfecto! Lo colocamos justo encima, sin cortar nada
    torre.bloques.push({ centro: abajo.centro, ancho: abajo.ancho });
    flotar(torre, '¡Perfecto! ✨', '#ffe14d');
    ctx.sonido('puntos', { volumen: 0.6 });
    return;
  }

  // Lo normal: nos quedamos con la parte que se apoya y el resto se cae
  torre.bloques.push({ centro: (izquierda + derecha) / 2, ancho: solape });
  const sobraIzquierda = izquierda - (c.centro - c.ancho / 2);
  const trozo = sobraIzquierda > 0
    ? { centro: c.centro - c.ancho / 2 + sobraIzquierda / 2, ancho: sobraIzquierda, vgiro: -2.5 }
    : { centro: derecha + (c.ancho - solape) / 2, ancho: c.ancho - solape, vgiro: 2.5 };
  torre.trozos.push({ ...trozo, y, vy: 0, giro: 0 });
  ctx.sonido('tic');
}

// Un texto que sube y desaparece encima de la torre
function flotar(torre, texto, color) {
  // Si ya hay otro texto, este sale un poco más abajo para que no se pisen
  torre.textos.push({ texto, color, y: Y_GRUA + 60 + 45 * torre.textos.length, vida: 1.2 });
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
    colorFinal = mejores[0].color;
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

// Ajusta el canvas al tamaño de la pantalla (nítido en pantallas con mucha resolución)
function redimensionar() {
  if (!lienzo) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  lienzo.width = lienzo.clientWidth * ratio;
  lienzo.height = lienzo.clientHeight * ratio;
}

// Aclara (cantidad > 0) u oscurece (cantidad < 0) un color "#rrggbb"
function tono(hex, cantidad) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (c) => Math.max(0, Math.min(255, Math.round(c + cantidad * 255)));
  const r = canal(n >> 16), g = canal((n >> 8) & 255), b = canal(n & 255);
  return `rgb(${r}, ${g}, ${b})`;
}

function dibujar() {
  if (!pincel) return;
  const p = pincel;

  // El lienzo "de mentira" (1600 x 900) se escala para caber, centrado
  const escala = Math.min(lienzo.width / ANCHO, lienzo.height / ALTO);
  const margenX = (lienzo.width - ANCHO * escala) / 2;
  const margenY = (lienzo.height - ALTO * escala) / 2;
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.clearRect(0, 0, lienzo.width, lienzo.height);
  p.setTransform(escala, 0, 0, escala, margenX, margenY);

  for (const torre of torres) dibujarTorre(p, torre);

  // Separaciones entre columnas
  p.fillStyle = '#ffffff55';
  for (const torre of torres.slice(1)) p.fillRect(torre.x0 - 2, 0, 4, ALTO);

  // Texto final grande
  if (textoFinal) {
    p.font = '900 80px sans-serif';
    p.textAlign = 'center';
    p.lineWidth = 12;
    p.strokeStyle = '#000a';
    p.strokeText(textoFinal, ANCHO / 2, 420);
    p.fillStyle = colorFinal;
    p.fillText(textoFinal, ANCHO / 2, 420);
  }
}

function dibujarTorre(p, torre) {
  const centroX = torre.x0 + torre.anchoColumna / 2;
  const cam = torre.camara;

  p.save();
  // Que nada se salga de su columna
  p.beginPath();
  p.rect(torre.x0, 0, torre.anchoColumna, ALTO);
  p.clip();

  // Cielo (más oscuro cuanto más alto) y suelo
  const cielo = p.createLinearGradient(0, 0, 0, ALTO);
  const altura = Math.min(1, cam / 1500);
  cielo.addColorStop(0, tono('#5bb8ff', -0.45 * altura));
  cielo.addColorStop(1, tono('#bfe6ff', -0.35 * altura));
  p.fillStyle = cielo;
  p.fillRect(torre.x0, 0, torre.anchoColumna, ALTO);
  p.fillStyle = '#4caf50';
  p.fillRect(torre.x0, SUELO + cam, torre.anchoColumna, ALTO);

  // Bloques de la torre (alternando un tono más claro y uno más oscuro)
  torre.bloques.forEach((b, i) => {
    const y = SUELO - (i + 1) * ALTO_BLOQUE + cam;
    if (y > ALTO || y < -ALTO_BLOQUE) return; // fuera de la pantalla: no se dibuja
    const color = i === 0 ? '#7a5a3a' : tono(torre.color, i % 2 ? 0.08 : -0.08);
    bloque(p, centroX + b.centro, y, b.ancho, color);
  });

  // Trozos que se caen
  for (const t of torre.trozos) {
    p.save();
    p.translate(centroX + t.centro, t.y + cam + ALTO_BLOQUE / 2);
    p.rotate(t.giro);
    bloque(p, 0, -ALTO_BLOQUE / 2, t.ancho, tono(torre.color, -0.2));
    p.restore();
  }

  // El bloque cayendo
  if (torre.caida) bloque(p, centroX + torre.caida.centro, torre.caida.y + cam, torre.caida.ancho, torre.color);

  // La grúa con su bloque, y quién tiene el turno
  if (torre.movil) {
    const x = centroX + torre.movil.centro;
    p.strokeStyle = '#333';
    p.lineWidth = 3;
    p.beginPath();
    p.moveTo(x, Y_GRUA - 70);
    p.lineTo(x, Y_GRUA);
    p.stroke();
    p.fillStyle = '#f4b400';
    p.fillRect(x - 14, Y_GRUA - 74, 28, 8);
    bloque(p, x, Y_GRUA, torre.movil.ancho, torre.color);

    // Barrita del tiempo que queda para soltar
    const queda = Math.max(0, 1 - torre.tiempo / TIEMPO_TURNO);
    p.fillStyle = '#0005';
    p.fillRect(centroX - 60, Y_GRUA + ALTO_BLOQUE + 10, 120, 8);
    p.fillStyle = queda < 0.35 ? '#ff5a5a' : '#ffffff';
    p.fillRect(centroX - 60, Y_GRUA + ALTO_BLOQUE + 10, 120 * queda, 8);

    // Avatar y nombre del que tiene el turno (canvas: el nombre no es HTML, es seguro)
    const id = torre.ids[torre.turno];
    avatar(p, id, centroX - 70, Y_GRUA - 115, 28, torre.color);
    texto(p, torre.nombres[id], centroX - 34, Y_GRUA - 105, 28, '#ffffff', 'left');
  }

  // Textos flotantes
  for (const t of torre.textos) {
    p.globalAlpha = Math.min(1, t.vida * 2);
    texto(p, t.texto, centroX, t.y, 36, t.color);
    p.globalAlpha = 1;
  }

  // Abajo: nombre, pisos y vidas
  p.fillStyle = '#000a';
  p.fillRect(torre.x0, ALTO - 95, torre.anchoColumna, 95);
  texto(p, torre.nombre, centroX, ALTO - 58, 28, torre.color);
  const corazones = '❤️'.repeat(torre.vidas) + '🖤'.repeat(VIDAS - torre.vidas);
  texto(p, `${pisos(torre)} pisos   ${corazones}`, centroX, ALTO - 20, 26, '#ffffff');

  p.restore();
}

// Un bloque: rectángulo con borde. (x = centro, y = parte de arriba)
function bloque(p, x, y, ancho, color) {
  p.fillStyle = color;
  p.fillRect(x - ancho / 2, y, ancho, ALTO_BLOQUE);
  p.strokeStyle = '#0006';
  p.lineWidth = 3;
  p.strokeRect(x - ancho / 2 + 1.5, y + 1.5, ancho - 3, ALTO_BLOQUE - 3);
}

// Texto con borde oscuro para que se lea sobre cualquier fondo
function texto(p, contenido, x, y, tamano, color, alineado = 'center') {
  p.font = `900 ${tamano}px sans-serif`;
  p.textAlign = alineado;
  p.lineWidth = 6;
  p.strokeStyle = '#000a';
  p.strokeText(contenido, x, y);
  p.fillStyle = color;
  p.fillText(contenido, x, y);
}

// El avatar de un jugador en un círculo de su color
function avatar(p, id, x, y, radio, color) {
  p.fillStyle = color;
  p.beginPath();
  p.arc(x, y, radio + 4, 0, Math.PI * 2);
  p.fill();
  const img = imagenes[id];
  if (!img?.complete || !img.naturalWidth) return;
  p.save();
  p.beginPath();
  p.arc(x, y, radio, 0, Math.PI * 2);
  p.clip();
  p.drawImage(img, x - radio, y - radio, radio * 2, radio * 2);
  p.restore();
}
