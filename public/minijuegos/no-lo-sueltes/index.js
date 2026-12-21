// No lo sueltes: cada jugador equilibra su bola inclinando el movil.
// La tele calcula el movimiento, el tiempo y los puntos.
const DURACION = 45;
let ctx = null, jugadores = [], bolas = {}, elementos = {};
let terminado = false, tiempo = 0, cuenta = null, intervaloVista = null;

export default {
  nombre: 'No lo sueltes', autor: 'Ian',
  instrucciones: 'Inclina el movil y manten tu bola en equilibrio todo lo que puedas.',
  jugadores: { min: 2, max: 8 }, equipos: 'no',

  empezar(listaJugadores, herramientas) {
    ctx = herramientas; jugadores = listaJugadores; terminado = false; tiempo = 0;
    bolas = {}; elementos = {};
    ctx.contenedor.innerHTML = `<style>
      .nls{height:100%;box-sizing:border-box;padding:3vh 4vw;display:flex;flex-direction:column;align-items:center;gap:2vh;color:white;font-family:sans-serif}
      .nls h1{font-size:6vh;margin:0}.nls-lista{width:min(1050px,95vw);display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:2vh;flex:1;align-content:center}
      .nls-j{--color:white;border:3px solid var(--color);border-radius:18px;padding:1.5vh 2vw;text-align:center;background:#182238}
      .nls-n{font-size:2.6vh;font-weight:bold}.nls-p{height:16vh;min-height:100px;max-width:230px;aspect-ratio:1;margin:1vh auto;position:relative;border-radius:50%;border:2px solid #ffffff55;background:radial-gradient(circle,#33415c 0 5%,#26334a 6% 65%,#e35b6550 66%)}
      .nls-b{position:absolute;width:18%;aspect-ratio:1;border-radius:50%;background:var(--color);box-shadow:0 0 20px var(--color);left:41%;top:41%}.nls-out{opacity:.3;filter:grayscale(1)}
    </style><div class="nls"><h1>No lo sueltes</h1><div class="nls-lista"></div></div>`;
    const lista = ctx.contenedor.querySelector('.nls-lista');
    for (const j of jugadores) {
      const tarjeta = document.createElement('div'); tarjeta.className = 'nls-j'; tarjeta.style.setProperty('--color', j.color);
      const nombre = document.createElement('div'); nombre.className = 'nls-n'; nombre.textContent = j.nombre;
      const pista = document.createElement('div'); pista.className = 'nls-p';
      const bolaEl = document.createElement('div'); bolaEl.className = 'nls-b'; pista.append(bolaEl);
      const estado = document.createElement('div'); estado.textContent = 'Equilibra'; tarjeta.append(nombre, pista, estado); lista.append(tarjeta);
      bolas[j.id] = { x: 0, y: 0, vx: 0, vy: 0, ix: 0, iy: 0, vivo: true, tiempo: 0 };
      elementos[j.id] = { bolaEl, estado, tarjeta };
    }
    ctx.mandarPantalla('todos', { tipo: 'equilibrio', titulo: 'No lo sueltes' });
    cuenta = ctx.cuentaAtras(DURACION, acabar);
    intervaloVista = setInterval(pintar, 50);
  },

  alRecibirInput(id, datos) {
    const bola = bolas[id];
    if (!bola || !bola.vivo || datos.accion !== 'inclinacion') return;
    bola.ix = limitar(datos.x); bola.iy = limitar(datos.y);
  },

  actualizar(dt) {
    const paso = Math.min(dt, 0.05); tiempo += paso;
    let vivos = 0;
    for (const bola of Object.values(bolas)) {
      if (!bola.vivo) continue;
      vivos++; bola.tiempo += paso;
      bola.vx = (bola.vx + bola.ix * 2.8 * paso) * Math.pow(0.985, paso * 60);
      bola.vy = (bola.vy + bola.iy * 2.8 * paso) * Math.pow(0.985, paso * 60);
      bola.x += bola.vx * paso; bola.y += bola.vy * paso;
      if (Math.hypot(bola.x, bola.y) > 1) bola.vivo = false;
    }
    if (!vivos || tiempo >= DURACION) acabar();
  },
  haTerminado() { return terminado; },
  puntos() { const r = {}; for (const j of jugadores) r[j.id] = Math.round((bolas[j.id]?.tiempo || 0) * 10); return r; },
  limpiar() {
    if (intervaloVista) clearInterval(intervaloVista);
    if (cuenta) cuenta.parar();
    intervaloVista = null; cuenta = null; ctx = null; bolas = {}; elementos = {};
  },
};

function pintar() {
  for (const id of Object.keys(bolas)) {
    const b = bolas[id], e = elementos[id]; if (!e) continue;
    e.bolaEl.style.left = `${41 + b.x * 32}%`; e.bolaEl.style.top = `${41 + b.y * 32}%`;
    e.tarjeta.classList.toggle('nls-out', !b.vivo);
    e.estado.textContent = b.vivo ? `${b.tiempo.toFixed(1)} s` : `Se cayo: ${b.tiempo.toFixed(1)} s`;
  }
}
function acabar() {
  if (terminado) return; terminado = true; if (cuenta) cuenta.parar();
  if (!ctx) return;
  const mejor = Math.max(...Object.values(bolas).map((b) => b.tiempo));
  ctx.mensaje(`Fin. Mejor equilibrio: ${mejor.toFixed(1)} s`);
  for (const j of jugadores) {
    const t = bolas[j.id]?.tiempo || 0;
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: t === mejor ? '🏆' : '👏', texto: `Aguantaste ${t.toFixed(1)} segundos` });
  }
}
function limitar(valor) { return Math.max(-1, Math.min(1, Number(valor) || 0)); }
