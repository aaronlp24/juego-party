// =============================================================
//  SERVIDOR DE CHARCADAS (antes "Juego Party")
//  Solo hace de "cartero": crea salas, une jugadores y pasa
//  mensajes entre la tele y los móviles.
//  La lógica del juego NO va aquí: va en la tele (public/tele/).
//  El contrato de mensajes está explicado en CLAUDE.md.
// =============================================================
import express from 'express';
import { app as editorQuiz } from './editor-quiz/server.js';
import { app as editorFrases } from './editor-frases/server.js';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
// Para el número de versión
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const CARPETA = path.dirname(fileURLToPath(import.meta.url));
const PUERTO = Number(process.env.PORT) || 3000;
const MAX_JUGADORES = 8;
const MAX_SALAS = 100; // salas a la vez: que nadie pueda llenar la memoria creándolas sin parar
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O, para no confundirlas con 1 y 0
const ESPERA_TELE_MS = 60_000; // si la tele se desconecta, guardamos la sala 1 minuto

// ---------- Número de versión (sale pequeñito arriba a la izquierda de la tele) ----------
// Es una "huella" del código: se calcula al arrancar leyendo los archivos del juego.
// El mismo código da el mismo número en cualquier PC, así se ve si el servidor de Jan
// tiene lo último de main (compáralo con el de tu PC). No usa git porque en Docker no hay .git.
function calcularVersion() {
  const huella = createHash('sha256');
  const TEXTO = /\.(js|mjs|html|css|json|svg|txt)$/;
  const leerCarpeta = (carpeta) => {
    let entradas;
    try { entradas = readdirSync(path.join(CARPETA, carpeta), { withFileTypes: true }); } catch { return; }
    for (const e of entradas.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const ruta = carpeta + '/' + e.name;
      if (e.isDirectory()) leerCarpeta(ruta);
      else leerArchivo(ruta);
    }
  };
  const leerArchivo = (ruta) => {
    let contenido;
    try { contenido = readFileSync(path.join(CARPETA, ruta)); } catch { return; }
    // Windows a veces guarda los saltos de línea como \r\n: los igualamos para que dé lo mismo
    if (TEXTO.test(ruta)) contenido = Buffer.from(contenido.toString('utf8').replaceAll('\r\n', '\n'));
    huella.update(ruta + '\0').update(contenido);
  };
  for (const archivo of ['server.js', 'package.json']) leerArchivo(archivo);
  for (const carpeta of ['public', 'editor-quiz', 'editor-frases', 'editores']) leerCarpeta(carpeta);
  return huella.digest('hex').slice(0, 6);
}
const VERSION = calcularVersion();
const ARRANCADO = new Date().toISOString(); // cuándo se ha encendido (o actualizado) el servidor

const app = express();
const servidor = http.createServer(app);
const io = new Server(servidor);

// ---------- Páginas y archivos ----------
app.get('/', (req, res) => res.sendFile(path.join(CARPETA, 'public', 'movil.html')));
app.get('/tele', (req, res) => res.sendFile(path.join(CARPETA, 'public', 'tele.html')));
app.get('/editor-quiz', (req, res, next) => req.path.endsWith('/') ? next() : res.redirect('/editor-quiz/'));
app.use('/editor-quiz', editorQuiz);
app.get('/editor-frases', (req, res, next) => req.path.endsWith('/') ? next() : res.redirect('/editor-frases/' + (req.url.split('?')[1] ? '?' + req.url.split('?')[1] : '')));
app.use('/editor-frases', editorFrases);
// Lo que se guarda con los editores (preguntas, frases, fotos). La tele lo lee de aquí.
app.use('/datos', express.static(path.join(CARPETA, 'datos'), { dotfiles: 'ignore', index: false }));
app.use(express.static(path.join(CARPETA, 'public')));

// Librerías 3D servidas desde node_modules (así el juego funciona sin internet)
app.use('/libs/three', express.static(path.join(CARPETA, 'node_modules', 'three')));
app.use('/libs/rapier', express.static(path.join(CARPETA, 'node_modules', '@dimforge', 'rapier3d-compat')));
app.use('/libs/qrcode', express.static(path.join(CARPETA, 'node_modules', 'qrcode-generator', 'dist')));
app.use('/libs/howler', express.static(path.join(CARPETA, 'node_modules', 'howler', 'dist')));
app.use('/libs/confetti', express.static(path.join(CARPETA, 'node_modules', 'canvas-confetti', 'dist')));
app.use('/libs/gsap', express.static(path.join(CARPETA, 'node_modules', 'gsap')));

// La tele pregunta aquí qué dirección tienen que escribir los móviles
// y qué versión tiene el servidor
app.get('/api/info', (req, res) => res.json({ puerto: PUERTO, ips: ipsLocales(), version: VERSION, arrancado: ARRANCADO }));

// Cuántas salas están en uso (con la tele o algún móvil conectado).
// La usa el servidor de Jan para no actualizarse en mitad de una partida.
app.get('/api/salas', (req, res) => {
  let activas = 0;
  for (const sala of salas.values()) {
    if (sala.teleConectada || [...sala.jugadores.values()].some((j) => j.conectado)) activas++;
  }
  res.json({ activas });
});

// ---------- Salas ----------
// codigo -> { codigo, teleToken, teleSocketId, teleConectada, abierta, jugadores, temporizadorBorrado }
// jugadores: Map de id -> { id, nombre, token, color, avatar, socketId, conectado, ultimaPantalla }
const salas = new Map();
let contadorJugadores = 0;

// Direcciones IP del PC en la red de casa (para que los móviles sepan dónde entrar)
function ipsLocales() {
  const ips = [];
  for (const lista of Object.values(os.networkInterfaces())) {
    for (const red of lista ?? []) {
      if (red.family === 'IPv4' && !red.internal) ips.push(red.address);
    }
  }
  return ips;
}

function nuevoCodigo() {
  let codigo;
  do {
    codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
  } while (salas.has(codigo));
  return codigo;
}

// Primer color (0-7) que no esté usando nadie en la sala
function colorLibre(sala) {
  const usados = new Set([...sala.jugadores.values()].map((j) => j.color));
  for (let i = 0; i < MAX_JUGADORES; i++) if (!usados.has(i)) return i;
  return 0;
}

// El avatar es el id de una imagen de public/comun/avatares.js (p. ej. 'gato') o una
// foto pequeña hecha con el móvil, escrita en texto ("data:image/jpeg;base64,…").
// El servidor solo comprueba que sea una de las dos cosas; la tele ya pone uno por
// defecto si no lo conoce. Las fotos no se guardan en el disco: se van con la sala.
const MAX_FOTO = 40_000;      // letras (una foto de 192×192 ocupa unas 12.000)
function limpiarAvatar(texto) {
  const id = String(texto ?? '');
  if (id.length <= MAX_FOTO && /^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/i.test(id)) return id;
  return /^[a-z0-9_-]{1,30}$/i.test(id) ? id : '';
}

// Lo que la tele puede saber de un jugador (el token es secreto)
function datosPublicos(j) {
  return { id: j.id, nombre: j.nombre, color: j.color, avatar: j.avatar, conectado: j.conectado };
}

function avisarTele(sala, evento, datos) {
  if (sala.teleConectada) io.to(sala.teleSocketId).emit(evento, datos);
}

function avisarMoviles(sala, evento, datos) {
  for (const j of sala.jugadores.values()) {
    if (j.conectado) io.to(j.socketId).emit(evento, datos);
  }
}

// Devuelve la sala si este socket es su tele; si no, null
function salaDeLaTele(socket) {
  const { rol, codigo } = socket.data ?? {};
  const sala = salas.get(codigo);
  return rol === 'tele' && sala?.teleSocketId === socket.id ? sala : null;
}

// Devuelve { sala, jugador } si este socket es un móvil activo; si no, null
function jugadorDelMovil(socket) {
  const { rol, codigo, idJugador } = socket.data ?? {};
  if (rol !== 'movil') return null;
  const sala = salas.get(codigo);
  const jugador = sala?.jugadores.get(idJugador);
  return jugador && jugador.socketId === socket.id ? { sala, jugador } : null;
}

function quitarJugador(sala, jugador) {
  if (sala.abierta) {
    // En la sala de espera no hay puntos que guardar: lo quitamos del todo
    sala.jugadores.delete(jugador.id);
    avisarTele(sala, 'jugador-sale', { id: jugador.id, eliminado: true });
  } else {
    // En mitad de una partida lo guardamos para que pueda volver
    jugador.conectado = false;
    avisarTele(sala, 'jugador-sale', { id: jugador.id, eliminado: false });
  }
}

function borrarSala(codigo) {
  const sala = salas.get(codigo);
  if (!sala) return;
  avisarMoviles(sala, 'sala-cerrada');
  salas.delete(codigo);
  console.log(`🗑️  Sala ${codigo} cerrada`);
}

// ---------- Mensajes ----------
io.on('connection', (socket) => {
  // ===== La TELE crea (o recupera) una sala =====
  socket.on('crear-sala', (datos, responder) => {
    if (typeof responder !== 'function') return;
    const token = String(datos?.token ?? '');
    const anterior = salas.get(String(datos?.codigoAnterior ?? '').toUpperCase());
    const recupera = Boolean(anterior && token && anterior.teleToken === token);
    let sala;

    // Una tele solo lleva una sala: si esta conexión ya tenía otra, la cerramos
    const previa = salaDeLaTele(socket);
    if (previa && !(recupera && previa === anterior)) borrarSala(previa.codigo);

    if (recupera) {
      // Es la misma tele que se ha recargado o reconectado
      sala = anterior;
      clearTimeout(sala.temporizadorBorrado);
      sala.teleSocketId = socket.id;
      sala.teleConectada = true;
      avisarMoviles(sala, 'tele-vuelve');
      console.log(`📺 La tele ha vuelto a la sala ${sala.codigo}`);
    } else {
      if (salas.size >= MAX_SALAS) {
        console.log(`⚠️  No se crea sala: ya hay ${MAX_SALAS} abiertas`);
        return responder({ error: 'Hay demasiadas salas abiertas. Prueba en un rato.' });
      }
      const codigo = nuevoCodigo();
      sala = {
        codigo,
        teleToken: token,
        teleSocketId: socket.id,
        teleConectada: true,
        abierta: true,
        jugadores: new Map(),
        temporizadorBorrado: null,
      };
      salas.set(codigo, sala);
      console.log(`📺 Sala ${codigo} creada`);
    }

    socket.data = { rol: 'tele', codigo: sala.codigo };
    responder({
      codigo: sala.codigo,
      jugadores: [...sala.jugadores.values()].map(datosPublicos),
      abierta: sala.abierta,
    });
  });

  // ===== Un MÓVIL se une a una sala =====
  socket.on('unirse', (datos, responder) => {
    if (typeof responder !== 'function') return;
    const codigo = String(datos?.codigo ?? '').trim().toUpperCase();
    const nombre = String(datos?.nombre ?? '').trim().slice(0, 12);
    const token = String(datos?.token ?? '');
    const avatar = limpiarAvatar(datos?.avatar);
    const sala = salas.get(codigo);

    if (!sala) return responder({ ok: false, error: 'Esa sala no existe. Revisa el código.' });
    if (!nombre) return responder({ ok: false, error: 'Escribe tu nombre.' });

    let jugador = [...sala.jugadores.values()].find((j) => j.nombre.toLowerCase() === nombre.toLowerCase());

    if (jugador) {
      // Ya hay alguien con ese nombre. ¿Puede entrar como él?
      //  - Si es el mismo móvil (mismo token): sí, está volviendo.
      //  - En la sala de espera: no, el nombre está cogido.
      //  - A media partida: sí. Ha cerrado la página y vuelve, o le sustituye otra persona:
      //    sigue con su personaje y sus puntos. Pero un móvil viejo que se reconecta solo
      //    ("solo") no puede echar al que está jugando ahora.
      const esElMismo = Boolean(token) && jugador.token === token;
      const puedeSeguir = !sala.abierta && !(datos?.solo && jugador.conectado);
      if (!esElMismo && !puedeSeguir) {
        return responder({ ok: false, error: 'Ese nombre ya está cogido en esta sala.' });
      }
      if (jugador.conectado && jugador.socketId !== socket.id) {
        // Estaba abierto en otra pestaña o móvil: avisamos a la antigua
        io.to(jugador.socketId).emit('reemplazado');
      }
      jugador.socketId = socket.id;
      jugador.token = token; // desde ahora, su móvil es este
      jugador.conectado = true;
      // En la sala de espera puede volver con otro avatar. A media partida, no: seguiría
      // saliendo el de antes en el minijuego y no se sabría quién es
      if (avatar && esElMismo && sala.abierta) jugador.avatar = avatar;
      avisarTele(sala, 'jugador-vuelve', datosPublicos(jugador));
    } else {
      if (!sala.abierta) return responder({ ok: false, error: 'La partida ya ha empezado. ¿Ya estabas jugando? Entra con el mismo nombre de antes.' });
      if (sala.jugadores.size >= MAX_JUGADORES) return responder({ ok: false, error: 'La sala está llena (máximo 8).' });
      jugador = {
        id: `j${++contadorJugadores}`,
        nombre,
        token,
        color: colorLibre(sala),
        avatar,
        socketId: socket.id,
        conectado: true,
        ultimaPantalla: null,
      };
      sala.jugadores.set(jugador.id, jugador);
      avisarTele(sala, 'jugador-entra', datosPublicos(jugador));
      console.log(`📱 ${nombre} ha entrado en la sala ${codigo}`);
    }

    socket.data = { rol: 'movil', codigo, idJugador: jugador.id };
    responder({
      ok: true,
      codigo,
      id: jugador.id,
      nombre: jugador.nombre,
      color: jugador.color,
      avatar: jugador.avatar,
      teleConectada: sala.teleConectada,
    });
    // Si vuelve, le enseñamos otra vez la última pantalla que tenía
    if (jugador.ultimaPantalla) socket.emit('pantalla', jugador.ultimaPantalla);
  });

  // ===== Móvil -> tele: "he pulsado esto" =====
  socket.on('input', (datos) => {
    const encontrado = jugadorDelMovil(socket);
    if (!encontrado) return;
    avisarTele(encontrado.sala, 'input', { id: encontrado.jugador.id, datos });
  });

  // ===== El móvil sale de la sala a propósito =====
  socket.on('salir', () => {
    const encontrado = jugadorDelMovil(socket);
    if (!encontrado) return;
    quitarJugador(encontrado.sala, encontrado.jugador);
    socket.data = {};
  });

  // ===== Tele -> móviles: "enseña esta pantalla" =====
  socket.on('pantalla', (datos) => {
    const sala = salaDeLaTele(socket);
    if (!sala || !datos?.pantalla) return;
    const { para, pantalla } = datos;
    const destinos = para === 'todos' ? [...sala.jugadores.values()] : [sala.jugadores.get(para)].filter(Boolean);
    for (const j of destinos) {
      j.ultimaPantalla = pantalla;
      if (j.conectado) io.to(j.socketId).emit('pantalla', pantalla);
    }
  });

  // ===== La tele abre o cierra la sala (sala de espera / partida) =====
  socket.on('estado-sala', (datos) => {
    const sala = salaDeLaTele(socket);
    if (!sala) return;
    sala.abierta = Boolean(datos?.abierta);
    if (sala.abierta) {
      // Volvemos a la sala de espera: fuera los que se fueron durante la partida
      for (const j of [...sala.jugadores.values()]) {
        if (!j.conectado) {
          sala.jugadores.delete(j.id);
          avisarTele(sala, 'jugador-sale', { id: j.id, eliminado: true });
        }
      }
    }
  });

  // ===== Alguien se desconecta =====
  socket.on('disconnect', () => {
    const tele = salaDeLaTele(socket);
    if (tele) {
      tele.teleConectada = false;
      avisarMoviles(tele, 'tele-desconectada');
      tele.temporizadorBorrado = setTimeout(() => borrarSala(tele.codigo), ESPERA_TELE_MS);
      console.log(`📺 La tele de la sala ${tele.codigo} se ha desconectado`);
      return;
    }
    const encontrado = jugadorDelMovil(socket);
    if (encontrado) quitarJugador(encontrado.sala, encontrado.jugador);
  });
});

servidor.listen(PUERTO, () => {
  console.log('\n🐸 Charcadas arrancado\n');
  console.log(`📺 Tele:    http://localhost:${PUERTO}/tele`);
  const ips = ipsLocales();
  if (ips.length === 0) console.log(`📱 Móviles: http://localhost:${PUERTO}  (no se ha encontrado la red WiFi)`);
  for (const ip of ips) console.log(`📱 Móviles: http://${ip}:${PUERTO}`);
  console.log('');
});
