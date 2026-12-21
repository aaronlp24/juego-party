// Carrito de supermercado: esquiva cajas y recoge productos en una carrera.
// La tele calcula la carrera completa; los móviles solo mandan el joystick.
const META = 1200;
const DURACION = 55;
const OBJETOS = [
  { distancia: 115, x: -0.45, tipo: 'caja' }, { distancia: 175, x: 0.42, tipo: '🍎' },
  { distancia: 260, x: 0.5, tipo: 'caja' }, { distancia: 325, x: -0.48, tipo: '🥛' },
  { distancia: 405, x: -0.2, tipo: 'caja' }, { distancia: 470, x: 0.3, tipo: '🍞' },
  { distancia: 555, x: -0.5, tipo: 'caja' }, { distancia: 625, x: 0.48, tipo: '🧀' },
  { distancia: 700, x: 0.15, tipo: 'caja' }, { distancia: 775, x: -0.4, tipo: '🍓' },
  { distancia: 850, x: 0.48, tipo: 'caja' }, { distancia: 925, x: 0, tipo: '🥕' },
  { distancia: 1010, x: -0.5, tipo: 'caja' }, { distancia: 1080, x: 0.45, tipo: '🍪' },
];
let ctx = null, jugadores = [], estado = {}, canvas = null, pincel = null;
let terminado = false, cuenta = null;

export default {
  nombre: 'Carrito de supermercado',
  autor: 'Ian',
  instrucciones: '¡A toda velocidad por el súper! Esquiva cajas y recoge comida antes de la meta.',
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  empezar(listaJugadores, herramientas) {
    ctx = herramientas; jugadores = listaJugadores; terminado = false; estado = {};
    ctx.contenedor.innerHTML = `<style>
      .cs{position:absolute;inset:0;background:#101522;color:white;font-family:sans-serif;overflow:hidden}
      .cs canvas{width:100%;height:100%;display:block}.cs-aviso{position:absolute;top:2vh;left:0;right:0;text-align:center;font-size:clamp(16px,3vh,32px);font-weight:bold;text-shadow:0 2px 6px #000;pointer-events:none}
    </style><div class="cs"><canvas></canvas><div class="cs-aviso">SÚPER NOCTURNO · JOYSTICK ARRIBA PARA ACELERAR</div></div>`;
    canvas = ctx.contenedor.querySelector('canvas'); pincel = canvas.getContext('2d');
    jugadores.forEach((j) => {
      estado[j.id] = { x: 0, entradaX: 0, entradaY: 0, distancia: 0, velocidad: 0, productos: 0, choques: 0, recogidos: new Set(), terminado: false };
    });
    ctx.mandarPantalla('todos', { tipo: 'joystick', titulo: 'Esquiva y acelera' });
    cuenta = ctx.cuentaAtras(DURACION, acabar);
    dibujar();
  },

  alRecibirInput(id, datos) {
    if (datos.accion !== 'joystick' || !estado[id] || estado[id].terminado) return;
    estado[id].entradaX = limitar(datos.x);
    estado[id].entradaY = limitar(datos.y);
  },

  actualizar(dt) {
    const paso = Math.min(dt, 0.05);
    let carreraActiva = false;
    for (const j of jugadores) {
      const p = estado[j.id]; if (p.terminado) continue;
      carreraActiva = true;
      // El joystick hacia arriba suma velocidad; sin tocarlo el carrito avanza despacio.
      const aceleracion = Math.max(0, -p.entradaY);
      p.velocidad += (24 + aceleracion * 42 - p.velocidad * 0.23) * paso;
      p.velocidad = Math.max(14, Math.min(58, p.velocidad));
      p.x += p.entradaX * paso * (0.72 + p.velocidad / 100);
      p.x = Math.max(-0.72, Math.min(0.72, p.x));
      p.distancia += p.velocidad * paso;
      for (let i = 0; i < OBJETOS.length; i++) {
        if (p.recogidos.has(i)) continue;
        const objeto = OBJETOS[i], cerca = Math.abs(objeto.distancia - p.distancia) < 14;
        if (!cerca || Math.abs(objeto.x - p.x) > 0.2) continue;
        p.recogidos.add(i);
        if (objeto.tipo === 'caja') { p.choques++; p.velocidad *= 0.48; ctx.mensaje(`${j.nombre} chocó con una caja`); }
        else { p.productos++; ctx.sonido('puntos', { volumen: 0.25, velocidad: 1.3 }); }
      }
      if (p.distancia >= META) { p.distancia = META; p.terminado = true; }
    }
    dibujar();
    if (!carreraActiva || jugadores.every((j) => estado[j.id].terminado)) acabar();
  },

  haTerminado() { return terminado; },
  puntos() {
    const puntos = {};
    for (const j of jugadores) {
      const p = estado[j.id];
      puntos[j.id] = p.productos * 100 + Math.round(p.distancia / META * 500) + (p.terminado ? 500 : 0) - p.choques * 40;
    }
    return puntos;
  },
  limpiar() { if (cuenta) cuenta.parar(); cuenta = null; ctx = null; canvas = null; pincel = null; estado = {}; },
};

function dibujar() {
  if (!pincel || !canvas) return;
  const ancho = canvas.clientWidth || innerWidth, alto = canvas.clientHeight || innerHeight;
  const escala = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(ancho * escala) || canvas.height !== Math.round(alto * escala)) {
    canvas.width = Math.round(ancho * escala); canvas.height = Math.round(alto * escala);
  }
  pincel.setTransform(escala, 0, 0, escala, 0, 0);
  pincel.fillStyle = '#111827'; pincel.fillRect(0, 0, ancho, alto);
  const columnas = jugadores.length > 4 ? 2 : 1;
  const filas = Math.ceil(jugadores.length / columnas);
  const anchoCarril = ancho / columnas, altoCarril = alto / filas;
  jugadores.forEach((j, i) => {
    const p = estado[j.id], col = i % columnas, fila = Math.floor(i / columnas);
    const ox = col * anchoCarril, oy = fila * altoCarril;
    dibujarCarril(ox, oy, anchoCarril, altoCarril, j, p);
  });
}

function dibujarCarril(ox, oy, w, h, jugador, p) {
  const g = pincel; g.save(); g.translate(ox, oy); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.fillStyle = '#18202c'; g.fillRect(0, 0, w, h);
  const cx = w / 2, anchoPista = w * 0.62, yJugador = h * 0.78;
  // Góndolas laterales y suelo de baldosas para dar sensación de súper nocturno.
  g.fillStyle = '#29364a'; g.fillRect(cx - anchoPista / 2, 0, anchoPista, h);
  g.fillStyle = '#35445a'; g.fillRect(0, 0, cx - anchoPista / 2, h); g.fillRect(cx + anchoPista / 2, 0, w, h);
  g.strokeStyle = '#65748a'; g.lineWidth = 2;
  for (let lado of [-1, 1]) {
    const x = cx + lado * anchoPista * 0.43;
    for (let est = 0; est < 3; est++) {
      const yy = ((est * h / 3 + p.distancia * 0.4) % h);
      g.fillStyle = est % 2 ? '#675844' : '#475b63'; g.fillRect(x - w * 0.06, yy, w * 0.12, h * 0.12);
    }
  }
  g.setLineDash([12, 14]); g.strokeStyle = '#d8e1eb44'; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, h); g.stroke(); g.setLineDash([]);
  // Obstáculos y productos que se acercan según la distancia de carrera.
  for (let i = 0; i < OBJETOS.length; i++) {
    if (p.recogidos.has(i)) continue;
    const o = OBJETOS[i], adelante = o.distancia - p.distancia;
    if (adelante < -10 || adelante > 330) continue;
    const y = yJugador - adelante * (h / 330) * 0.82;
    const x = cx + o.x * anchoPista * 0.42;
    const tam = Math.max(12, w * (0.035 + (330 - adelante) / 9000));
    if (o.tipo === 'caja') {
      g.fillStyle = '#a86d3f'; g.fillRect(x - tam, y - tam * 0.7, tam * 2, tam * 1.4);
      g.strokeStyle = '#e9b879'; g.lineWidth = 2; g.strokeRect(x - tam, y - tam * 0.7, tam * 2, tam * 1.4);
      g.fillStyle = '#321f15'; g.font = `${tam}px sans-serif`; g.textAlign = 'center'; g.fillText('×', x, y + tam * 0.3);
    } else { g.font = `${tam * 1.8}px sans-serif`; g.textAlign = 'center'; g.fillText(o.tipo, x, y + tam * 0.6); }
  }
  // Carrito del jugador.
  const cartX = cx + p.x * anchoPista * 0.42, cartY = yJugador;
  g.fillStyle = jugador.color; g.beginPath(); g.roundRect(cartX - w * 0.045, cartY - h * 0.055, w * 0.09, h * 0.075, 8); g.fill();
  g.strokeStyle = '#e9f2ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(cartX - w * .04, cartY - h * .04); g.lineTo(cartX - w * .065, cartY - h * .09); g.stroke();
  g.fillStyle = '#080b10'; g.beginPath(); g.arc(cartX - w * .025, cartY + h * .02, 5, 0, Math.PI * 2); g.arc(cartX + w * .025, cartY + h * .02, 5, 0, Math.PI * 2); g.fill();
  // Nombre, avance y compras.
  g.fillStyle = jugador.color; g.font = `bold ${Math.max(14, Math.min(24, h * .07))}px sans-serif`; g.textAlign = 'left'; g.fillText(jugador.nombre, 12, 28);
  g.fillStyle = 'white'; g.font = `${Math.max(12, Math.min(18, h * .05))}px sans-serif`; g.textAlign = 'right';
  g.fillText(`${p.productos} 🛒  ${Math.floor(p.distancia / META * 100)}%`, w - 12, 28);
  if (p.terminado) { g.fillStyle = '#0009'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold ${Math.max(24, h * .12)}px sans-serif`; g.fillText('¡META!', cx, h * .48); }
  g.restore();
}

function acabar() {
  if (terminado) return; terminado = true; if (cuenta) cuenta.parar();
  if (!ctx) return;
  ctx.mensaje('¡Carrera terminada! Productos recogidos y meta cruzada.');
  for (const j of jugadores) {
    const p = estado[j.id];
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: p.terminado ? '🏁' : '🛒', texto: `Recogiste ${p.productos} productos${p.terminado ? ' y cruzaste la meta' : ''}` });
  }
}
function limitar(valor) { return Math.max(-1, Math.min(1, Number(valor) || 0)); }
