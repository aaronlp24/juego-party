// =============================================================
//  LO COMÚN DE LOS EDITORES (Quiz y frases de los juegos de beber)
//
//  1. QUIÉN PUEDE EDITAR
//     - Desde el propio PC del servidor (localhost): siempre, sin clave.
//     - Desde fuera (el servidor de internet, otro móvil…): solo si quien
//       lleva el servidor ha puesto una clave en la variable CLAVE_EDITOR
//       y la escribes al entrar. Sin CLAVE_EDITOR, desde fuera no se puede.
//
//  2. DÓNDE SE GUARDA
//     En la carpeta datos/ (en la raíz del proyecto). NO se sube a git:
//     así el servidor se puede actualizar sin pisar lo que habéis escrito.
//     La tele la lee en /datos/<archivo>.json.
// =============================================================
import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const CARPETA_DATOS = new URL('../datos/', import.meta.url);
const CLAVE = process.env.CLAVE_EDITOR || '';
const COOKIE = 'clave-editor';
const PAGINA_ENTRAR = fileURLToPath(new URL('entrar.html', import.meta.url));

// ---------- Guardar y leer ----------
export function leerDatos(nombre, porDefecto) {
  try { return JSON.parse(readFileSync(new URL(nombre, CARPETA_DATOS), 'utf8')); }
  catch { return porDefecto; }
}

// Se escribe en un archivo temporal y luego se renombra: si se corta a medias, no se rompe el bueno
export function guardarDatos(nombre, valor) {
  mkdirSync(CARPETA_DATOS, { recursive: true });
  const temporal = new URL(nombre + '.tmp', CARPETA_DATOS);
  writeFileSync(temporal, JSON.stringify(valor, null, 2) + '\n');
  renameSync(temporal, new URL(nombre, CARPETA_DATOS));
}

// ---------- Quién puede entrar ----------
// "Local" = la petición viene del propio PC y va a localhost (no a través de un proxy)
function esLocal(req) {
  const desdeAqui = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  const aLocalhost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');
  return desdeAqui && aLocalhost && !req.headers['x-forwarded-for'];
}

// La cookie guarda una "huella" de la clave, nunca la clave
const huella = () => createHmac('sha256', CLAVE).update('juego-party-editor').digest('hex');

function tieneClave(req) {
  if (!CLAVE) return false;
  const galleta = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  const valor = Buffer.from(galleta ? galleta.slice(COOKIE.length + 1) : '');
  const buena = Buffer.from(huella());
  return valor.length === buena.length && timingSafeEqual(valor, buena);
}

// Un formulario de otra web no puede mandar cambios: el "origin" tiene que ser esta misma página
function mismoOrigen(req) {
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}

// Para no probar claves sin parar: tras 10 fallos, 10 minutos sin poder probar
let fallos = 0;
let bloqueadoHasta = 0;

// Se pone delante de cada editor: app.use(acceso())
export function acceso() {
  return (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff' });
    if (req.method !== 'GET' && !mismoOrigen(req)) return res.sendStatus(403);

    if (req.method === 'POST' && req.path === '/entrar') {
      if (!CLAVE) return res.status(403).json({ error: 'Este servidor no tiene clave: el editor solo se puede usar desde su propio PC.' });
      if (Date.now() < bloqueadoHasta) return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
      let cuerpo = '';
      req.setEncoding('utf8');
      req.on('data', (trozo) => { cuerpo += trozo; if (cuerpo.length > 1000) req.destroy(); });
      req.on('end', () => {
        let clave = '';
        try { clave = String(JSON.parse(cuerpo).clave || ''); } catch {}
        const a = Buffer.from(createHmac('sha256', 'x').update(clave).digest());
        const b = Buffer.from(createHmac('sha256', 'x').update(CLAVE).digest());
        if (!timingSafeEqual(a, b)) {
          if (++fallos >= 10) { fallos = 0; bloqueadoHasta = Date.now() + 10 * 60_000; }
          return res.status(401).json({ error: 'Clave incorrecta.' });
        }
        fallos = 0;
        res.set('Set-Cookie', `${COOKIE}=${huella()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${60 * 60 * 24 * 30}`);
        res.json({ ok: true });
      });
      return;
    }

    if (esLocal(req) || tieneClave(req)) return next();
    // Sin permiso: la página del editor enseña la de "escribe la clave"; lo demás, error
    if (req.method === 'GET' && req.path === '/') return res.sendFile(PAGINA_ENTRAR);
    res.status(401).json({ error: 'Hace falta la clave del editor.' });
  };
}

