// Editor local opcional. Arranca con node editor-quiz/server.js
import express from 'express';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { preguntas } from '../public/minijuegos/quiz/preguntas.js';
import { acceso, leerDatos, guardarDatos, CARPETA_DATOS } from '../editores/comun.js';

export const app = express();
const puerto = 39473;
const host = '127.0.0.1:' + puerto;
const carpeta = new URL('../public/minijuegos/quiz/', import.meta.url);
const archivo = new URL('personalizadas.json', carpeta);
// Las preguntas originales (las de preguntas.js) tienen un número reservado. Las demás lo guardan en JSON.
// Videojuegos llegó después: sus 8 originales van de la 140 a la 147.
const primera = { Anime: 1, Películas: 9, 'Cultura general': 17, España: 25, Videojuegos: 140 };
// La siguiente pregunta nueva va detrás de la última que ya tenga número (también las originales)
const ultimaOriginal = Math.max(...Object.entries(preguntas).map(([tema, lista]) => primera[tema] + lista.length - 1));
// Lo que se edita se guarda en datos/quiz.json (fuera de git). personalizadas.json son las
// que ya venían en el proyecto. Si una pregunta está en los dos, manda la de datos/.
const editadas = () => leerDatos('quiz.json', []);
const leer = () => {
  const propias = editadas();
  const delProyecto = JSON.parse(readFileSync(archivo, 'utf8'));
  return [...propias, ...delProyecto.filter((p) => !propias.some((x) => x.id === p.id))];
};

// Solo desde el PC del servidor, o desde fuera con la clave (ver editores/comun.js)
app.use(acceso());
app.use(express.json({limit:'3mb'}));
app.get('/', (_, res) => res.sendFile(fileURLToPath(new URL('panel.html', import.meta.url))));
app.use('/imagenes', express.static(fileURLToPath(new URL('imagenes/', carpeta))));
// Estilos del juego (letras, colores, cielo) para cuando el editor se abre solo, sin el juego
const publico = new URL('../public/', import.meta.url);
app.use('/comun', express.static(fileURLToPath(new URL('comun/', publico)))); // estilos y el desplegable
app.use('/tele/estilos', express.static(fileURLToPath(new URL('tele/estilos/', publico))));
app.use('/datos', express.static(fileURLToPath(CARPETA_DATOS)));
app.get('/banco', (_, res) => {
  const propias = leer();
  const base = Object.entries(preguntas).flatMap(([tema, lista]) => lista.map((f, i) => ({
    id: tema + '-' + i, numero: primera[tema] + i, tema, datos: f.datos || f, imagen: f.imagen,
  })));
  res.json([...propias, ...base.filter(f => !propias.some(p => p.id === f.id))]);
});

// Solo se consultan metadatos. El navegador muestra la URL remota directamente.
const cache = new Map();
const agente = { 'User-Agent': 'JuegoPartyQuiz/1.0 (https://github.com/aaronlp24/juego-party)' };
const dominios = ['thumb.wikimedia.org','upload.wikimedia.org','live.staticflickr.com','api.openverse.org'];
function enlaceValido(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && dominios.includes(u.hostname) && !u.username && !u.password && !u.port;
  } catch { return false; }
}

async function wiki(q, idioma) {
  const commons = idioma === 'commons';
  const url = new URL(commons ? 'https://commons.wikimedia.org/w/api.php' : 'https://' + idioma + '.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action:'query', format:'json', prop:'imageinfo', iiprop:'url|extmetadata|mime', iiurlwidth:500,
    iiextmetadatafilter:'LicenseShortName|LicenseUrl|Artist',
    ...(commons ? {generator:'search',gsrsearch:q,gsrnamespace:6,gsrlimit:20}
      : {titles:q.replaceAll('|',' '), redirects:1, generator:'images', gimlimit:40}),
  });
  const r = await fetch(url, {headers:agente,signal:AbortSignal.timeout(5500)});
  if (!r.ok) return [];
  const json = await r.json();
  const fotos = [];
  for (const p of Object.values(json.query?.pages || {}).sort((a,b)=>(a.index||0)-(b.index||0))) {
    const info = p.imageinfo?.[0];
    const licencia = info?.extmetadata?.LicenseShortName?.value || '';
    if (!/^(CC0|Public domain|CC BY(-SA)? [1-4]\.0)$/i.test(licencia)) continue;
    if (info.mime !== 'image/jpeg' || !enlaceValido(info.thumburl)) continue;
    const titulo = p.title.split(':').slice(1).join(':');
    if (/poster|cosplay|figurine|fan.art|screenshot|cartel|mascot|costume|logo|flag of|film still/i.test(titulo)) continue;
    const autor = (info.extmetadata.Artist?.value || '').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
    if (licencia.startsWith('CC BY') && (!autor || autor.length>100)) continue;
    const fuente = [autor.slice(0,100),licencia,info.extmetadata.LicenseUrl?.value,info.descriptionurl].filter(Boolean).join(' · ');
    fotos.push({titulo, url:info.thumburl.split('?')[0], licencia, fuente, origen:info.descriptionurl, autor:autor.slice(0,100)});
  }
  return fotos.slice(0,9);
}

let pausaOpenverse = 0;
async function openverse(q) {
  if (Date.now() < pausaOpenverse) return [];
  const url = new URL('https://api.openverse.org/v1/images/');
  url.search = new URLSearchParams({q, license:'cc0,pdm', page_size:'9', mature:'false'});
  const r = await fetch(url, {signal:AbortSignal.timeout(5000)});
  if (r.status===429) pausaOpenverse=Date.now()+1000*(Number(r.headers.get('retry-after'))||3600);
  if (!r.ok) return [];
  const {results}=await r.json();
  return results.filter(r=>['cc0','pdm'].includes(r.license)).map(r=>({
    titulo:r.title, licencia:r.license, origen:r.foreign_landing_url,
    fuente:r.license+' · '+r.foreign_landing_url, url:'https://api.openverse.org/v1/images/'+r.id+'/thumb/',
  }));
}

app.get('/buscar', async (req,res)=>{
  const q = String(req.query.q || '').trim().slice(0,100);
  if (!q) return res.sendStatus(400);
  const clave = q.toLowerCase();
  const anterior = cache.get(clave);
  if (anterior?.hasta > Date.now()) return res.json(anterior.fotos);
  let fotos = await wiki(q,'es').catch(()=>[]);
  if (!fotos.length) fotos = await wiki(q,'commons').catch(()=>[]);
  if (!fotos.length) fotos = await openverse(q).catch(()=>[]);
  if (cache.size>=100) cache.delete(cache.keys().next().value);
  cache.set(clave,{fotos,hasta:Date.now()+(fotos.length?3600000:30000)});
  res.json(fotos);
});

app.post('/guardar', (req,res) => {
  if (!req.is('application/json')) return res.sendStatus(415);
  const {id, tema, datos, foto, fuente} = req.body;
  const error = texto => res.status(400).json({error:texto});
  if (!Object.hasOwn(preguntas,tema) || !Array.isArray(datos) || datos.length !== 5 ||
      datos.some((s,i) => typeof s !== 'string' || !s.trim() || s.length > (i ? 50 : 150)) ||
      new Set(datos.slice(1).map(s => s.trim().toLowerCase())).size !== 4) return error('Revisa la pregunta y las cuatro respuestas distintas.');
  const lista = leer();
  const anterior = lista.find(p => p.id === id);
  const base = preguntas[tema].some((_,i) => id === tema + '-' + i);
  if (id && !base && anterior?.tema !== tema) return error('Pregunta desconocida.');
  const numero = anterior?.numero ?? (base
    ? primera[tema] + Number(id.split('-').pop())
    : Math.max(ultimaOriginal, ...lista.map(p => p.numero || 0)) + 1);
  const ficha = {id:id || randomUUID(), numero, tema, datos:datos.map(s => s.trim())};
  if (foto === 'mantener') {
    ficha.imagen = anterior?.imagen;
    ficha.fuente = anterior?.fuente;
  } else if (typeof foto === 'string' && enlaceValido(foto)) {
    ficha.imagen = foto;
    ficha.fuente = typeof fuente === 'string' ? fuente.slice(0,1000) : '';
  } else if (foto) {
    if (typeof foto !== 'string' || !foto.startsWith('data:image/webp;base64,')) return error('Formato incorrecto.');
    const bytes = Buffer.from(foto.split(',')[1], 'base64');
    if (bytes.toString('ascii',0,4) !== 'RIFF' || bytes.toString('ascii',8,12) !== 'WEBP') return error('Imagen no válida.');
    // Las fotos subidas también van a datos/ (la tele las pide en /datos/quiz-imagenes/…)
    mkdirSync(new URL('quiz-imagenes/', CARPETA_DATOS), {recursive:true});
    const nombre = 'quiz-imagenes/' + randomUUID() + '.webp';
    writeFileSync(new URL(nombre, CARPETA_DATOS), bytes);
    ficha.imagen = '/datos/' + nombre;
    ficha.fuente = typeof fuente === 'string' ? fuente.slice(0,500) : '';
  }
  guardarDatos('quiz.json', [ficha, ...editadas().filter(p => p.id !== ficha.id)]);
  res.json(ficha);
});
if (process.argv[1] === fileURLToPath(import.meta.url)) app.listen(puerto,'127.0.0.1',() => console.log('Editor del quiz en http://' + host));
