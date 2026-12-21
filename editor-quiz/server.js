// Editor local opcional. Arranca con node editor-quiz/server.js
import express from 'express';
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { preguntas } from '../public/minijuegos/quiz/preguntas.js';

export const app = express();
const puerto = 39473;
const host = '127.0.0.1:' + puerto;
const carpeta = new URL('../public/minijuegos/quiz/', import.meta.url);
const archivo = new URL('personalizadas.json', carpeta);
const leer = () => JSON.parse(readFileSync(archivo, 'utf8'));

app.use((req, res, next) => {
  const local = ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  if (!local || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)) return res.sendStatus(403);
  if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return res.sendStatus(403);
  res.set({ 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff' });
  next();
});
app.use(express.json({limit:'3mb'}));
app.get('/', (_, res) => res.sendFile(fileURLToPath(new URL('panel.html', import.meta.url))));
app.use('/imagenes', express.static(fileURLToPath(new URL('imagenes/', carpeta))));
app.get('/banco', (_, res) => {
  const propias = leer();
  const base = Object.entries(preguntas).flatMap(([tema, lista]) => lista.map((f, i) => ({
    id: tema + '-' + i, tema, datos: f.datos || f, imagen: f.imagen,
  })));
  res.json([...propias, ...base.filter(f => !propias.some(p => p.id === f.id))]);
});

// Solo se consultan proveedores fijos, sin aceptar URLs arbitrarias.
app.get('/buscar', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (!q) return res.sendStatus(400);
  try {
    const url = new URL('https://api.openverse.org/v1/images/');
    url.search = new URLSearchParams({ q, license:'cc0,pdm', page_size: '12', mature:'false' });
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (respuesta.status === 429) return res.status(429).json({error:'Límite de Openverse alcanzado. Puedes subir una imagen local.'});
    if (!respuesta.ok) throw Error();
    const { results } = await respuesta.json();
    res.json(results.filter(r => ['cc0','pdm'].includes(r.license)).map(r => ({
      id:r.id, titulo:r.title, licencia:r.license, fuente:r.foreign_landing_url,
    })));
  } catch {
    res.status(503).json({error:'Openverse no responde. Prueba otra vez o importa un archivo.'});
  }
});

app.get('/foto/:id', async (req,res) => {
  if (!/^[a-f0-9-]{36}$/.test(req.params.id)) return res.sendStatus(400);
  try {
    const r = await fetch('https://api.openverse.org/v1/images/' + req.params.id + '/thumb/',
      {signal:AbortSignal.timeout(10000)});
    const tipo = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\/(jpeg|png|webp)/.test(tipo)) throw Error();
    res.set("Cache-Control", "private, max-age=900").type(tipo).send(Buffer.from(await r.arrayBuffer()));
  } catch { res.sendStatus(502); }
});

app.post('/guardar', (req,res) => {
  if (req.headers.origin !== 'http://' + req.headers.host || !req.is('application/json')) return res.sendStatus(403);
  const {id, tema, datos, foto, fuente} = req.body;
  const error = texto => res.status(400).json({error:texto});
  if (!Object.hasOwn(preguntas,tema) || !Array.isArray(datos) || datos.length !== 5 ||
      datos.some((s,i) => typeof s !== 'string' || !s.trim() || s.length > (i ? 50 : 150)) ||
      new Set(datos.slice(1).map(s => s.trim().toLowerCase())).size !== 4) return error('Revisa la pregunta y las cuatro respuestas distintas.');
  const lista = leer();
  const anterior = lista.find(p => p.id === id);
  const base = preguntas[tema].some((_,i) => id === tema + '-' + i);
  if (id && !base && anterior?.tema !== tema) return error('Pregunta desconocida.');
  const ficha = {id:id || randomUUID(), tema, datos:datos.map(s => s.trim())};
  if (foto === 'mantener') {
    ficha.imagen = anterior?.imagen;
    ficha.fuente = anterior?.fuente;
  } else if (foto) {
    if (typeof foto !== 'string' || !foto.startsWith('data:image/webp;base64,')) return error('Formato incorrecto.');
    const bytes = Buffer.from(foto.split(',')[1], 'base64');
    if (bytes.toString('ascii',0,4) !== 'RIFF' || bytes.toString('ascii',8,12) !== 'WEBP') return error('Imagen no válida.');
    mkdirSync(new URL('imagenes/', carpeta), {recursive:true});
    ficha.imagen = './imagenes/' + randomUUID() + '.webp';
    writeFileSync(new URL(ficha.imagen, carpeta), bytes);
    ficha.fuente = typeof fuente === 'string' ? fuente.slice(0,500) : '';
  }
  const temporal = new URL('personalizadas.tmp', carpeta);
  writeFileSync(temporal, JSON.stringify([ficha,...lista.filter(p => p.id !== id)], null, 2) + '\n');
  renameSync(temporal, archivo);
  res.json(ficha);
});
if (process.argv[1] === fileURLToPath(import.meta.url)) app.listen(puerto,'127.0.0.1',() => console.log('Editor del quiz en http://' + host));
