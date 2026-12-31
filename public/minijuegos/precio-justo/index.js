// =============================================================
//  EL PRECIO JUSTO  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - La tele enseña algo: un fichaje, una multa, un plátano pegado
//      a la pared… Cada uno escribe en su móvil cuánto cree que cuesta.
//    - Sale el precio de verdad. El que más se acerca gana y el que más
//      se aleja bebe. Quien no contesta, también bebe.
//    - Si alguien lo clava, elige a quién le toca beber.
//
//  PUNTOS: 20 por ronda el que más se acerca, 0 el que más se aleja y los
//          demás, en medio.
//
//  Las cosas y sus precios están en cosas.js: ¡añadid las vuestras!
// =============================================================

import { COSAS } from './cosas.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { sacarSinRepetir } from '../../comun/sin-repetir.js';
import { leerNumero, escribirNumero } from '../../comun/numeros.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';
import { imagenDe, prepararImagenes } from '../quiz/imagenes.js';   // busca las fotos en Wikipedia

const RONDAS = 5;
const SEGUNDOS = 30;            // tiempo para poner el precio
const MS_SUBE = 1600;           // lo que tarda en subir el número hasta el precio de verdad
const MS_RESULTADO = 8000;
const PUNTOS = 20;              // para el que más se acerca
const CLAVADO = 0.01;           // a menos de un 1 % del precio, lo ha clavado

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let cosas = [];                 // [{ texto, precio, unidad, foto }]
let ronda = 0;
let respuestas = {};            // { j1: 1200.5 }
let puntos = {};
let conectados = new Set();
let fase = 'pensando';          // 'pensando' → 'resultado'
let terminado = false;
let cuenta = null;
let animacion = 0;              // el número que sube (para poder pararlo)
let el = {};

// 'Un plátano = 6,2 millones de $ | Comedian' → { texto, precio: 6.2, unidad: 'millones de $', foto }
// (null si está mal escrito)
function leerCosa(linea) {
  const [todo, foto = ''] = linea.split('|').map((t) => t.trim());
  const corte = todo.lastIndexOf('=');
  if (corte < 1) return null;
  const partes = todo.slice(corte + 1).trim().match(/^([\d.,]+)\s*(.*)$/);
  const precio = partes && leerNumero(partes[1]);
  if (!precio) return null;
  return { texto: todo.slice(0, corte).trim(), precio, unidad: partes[2] || '€', foto };
}

export default {
  nombre: 'El precio justo',
  autor: 'Aaron',
  instrucciones: '¿Cuánto cuesta? Escribe tu precio en el móvil: ¡cuanto más te acerques, más puntos!',
  beber: 'Quien más se aleja, bebe 🍺. Si alguien lo clava, elige quién bebe también.', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',
  editor: { enlace: '/editor-frases/?juego=precio-justo', texto: '✏️ Editar precios' },

  // async: antes de empezar lee los precios que se hayan añadido con el editor
  async empezar(lista, herramientas) {
    ctx = herramientas;
    jugadores = lista;
    const buenas = (await frasesGuardadas('precio-justo', COSAS)).filter(leerCosa);
    cosas = sacarSinRepetir(buenas.length ? buenas : COSAS, RONDAS).map(leerCosa);
    prepararImagenes(cosas.filter((c) => c.foto).map(fichaFoto), 'Libre');   // se van buscando ya
    ronda = 0;
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    conectados = new Set(jugadores.map((j) => j.id));
    terminado = false;
    dibujarEscena();
    empezarRonda();
  },

  alRecibirInput(id, datos) {
    if (fase !== 'pensando' || datos.accion !== 'texto' || respuestas[id] !== undefined) return;
    const numero = leerNumero(datos.valor);
    if (numero === null || numero > 1e15) { mandarTeclado(id); return; }
    respuestas[id] = numero;
    ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🤫', texto: `Has puesto\n${escribir(numero)} ${cosas[ronda].unidad}` });
    ctx.sonido('tic');
    pintarEsperando();
    mirarSiEstanTodos();
  },

  actualizar() {},
  haTerminado: () => terminado,
  puntos: () => ({ ...puntos }),
  limpiar() {
    cancelAnimationFrame(animacion);
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    mirarSiEstanTodos();
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase === 'pensando' && respuestas[id] === undefined) mandarTeclado(id);
  },
};

// imagenes.js busca lo que va entre ** (así están escritas las preguntas del Quiz)
const fichaFoto = (cosa) => ({ datos: [`**${cosa.foto}**`] });


// =============================================================
//  RONDAS
// =============================================================

function empezarRonda() {
  fase = 'pensando';
  respuestas = {};
  const cosa = cosas[ronda];
  el.numero.textContent = `Precio ${ronda + 1} de ${cosas.length}`;
  el.texto.textContent = cosa.texto;
  el.etiqueta.className = 'pj-etiqueta';
  el.precio.textContent = '¿?';
  el.unidad.textContent = cosa.unidad;
  el.gente.replaceChildren();
  ponerFoto(cosa);
  pintarEsperando();
  aparecer(el.tarjeta, { desde: 'lado' });
  ctx.mensaje('🛒 ¿Cuánto cuesta?');
  for (const j of jugadores) mandarTeclado(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS, ensenarPrecio);
}

function mandarTeclado(id) {
  const { texto, unidad } = cosas[ronda];
  ctx.mandarPantalla(id, { tipo: 'texto', numero: true, unidad, titulo: texto, placeholder: '0', maxLongitud: 15 });
}

async function ponerFoto(cosa) {
  el.foto.hidden = true;
  el.foto.removeAttribute('src');
  if (!cosa.foto) return;
  const url = await imagenDe(fichaFoto(cosa), 'Libre').catch(() => null);
  if (!url || !el.foto || cosas[ronda] !== cosa) return;   // ya no toca
  el.foto.src = url;
  el.foto.onload = () => {
    if (!el.foto) return;
    el.foto.hidden = false;
    aparecer(el.foto);
  };
}

function mirarSiEstanTodos() {
  if (fase !== 'pensando' || !conectados.size) return;
  if (![...conectados].every((id) => respuestas[id] !== undefined)) return;
  cuenta?.parar();
  ensenarPrecio();
}

// El número sube desde 0 hasta el precio de verdad… y luego, los resultados
function ensenarPrecio() {
  if (fase !== 'pensando') return;
  fase = 'resultado';
  const { precio } = cosas[ronda];
  ctx.mensaje('🥁 El precio es…');
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🥁', texto: 'El precio es…' });
  el.etiqueta.classList.add('pj-sube');
  const inicio = performance.now();
  let ultimoTic = 0;
  const paso = (ahora) => {
    const parte = Math.min(1, (ahora - inicio) / MS_SUBE);
    const valor = precio * (1 - (1 - parte) ** 3);
    // Mientras sube, sin decimales si el precio es grande
    el.precio.textContent = parte === 1 ? escribir(precio) : escribirNumero(precio > 50 ? Math.round(valor) : valor);
    if (parte < 1) {
      if (ahora - ultimoTic > 110) { ultimoTic = ahora; ctx.sonido('tic', { velocidad: 1 + parte }); }
      animacion = requestAnimationFrame(paso);
      return;
    }
    el.etiqueta.classList.replace('pj-sube', 'pj-listo');
    ctx.sonido('puntos');
    ctx.esperar(500, ensenarResultado);
  };
  animacion = requestAnimationFrame(paso);
}

function ensenarResultado() {
  const { precio, unidad } = cosas[ronda];
  const lejos = (j) => Math.abs(respuestas[j.id] - precio);
  const orden = jugadores.filter((j) => respuestas[j.id] !== undefined).sort((a, b) => lejos(a) - lejos(b));
  const callados = jugadores.filter((j) => respuestas[j.id] === undefined && conectados.has(j.id));

  // Los puntos: 20 el primero, 0 el último y los demás repartidos (si empatan, los mismos)
  const ganados = {};
  orden.forEach((j, i) => {
    const puesto = orden.findIndex((otro) => lejos(otro) === lejos(j));
    ganados[j.id] = orden.length === 1 ? PUNTOS : Math.round((PUNTOS * (orden.length - 1 - puesto)) / (orden.length - 1));
    puntos[j.id] += ganados[j.id];
  });
  // El que más se aleja (o los que más, si empatan). Si están todos igual, nadie
  const maximo = orden.length ? lejos(orden.at(-1)) : 0;
  const peores = orden.length && maximo > lejos(orden[0]) ? orden.filter((j) => lejos(j) === maximo) : [];
  const beben = [...peores, ...callados];
  const clavados = orden.filter((j) => lejos(j) <= precio * CLAVADO);

  el.gente.replaceChildren(...[...orden, ...callados].map((j, i) => {
    const p = persona(j);
    const suPrecio = document.createElement('b');
    const nota = document.createElement('small');
    if (respuestas[j.id] === undefined) {
      suPrecio.textContent = '—';
      nota.textContent = 'No ha contestado';
    } else {
      suPrecio.textContent = corto(respuestas[j.id]);
      nota.textContent = clavados.includes(j) ? '🎯 ¡Clavado!' : `${respuestas[j.id] > precio ? '⬆️' : '⬇️'} por ${corto(lejos(j))}`;
    }
    p.append(suPrecio, nota);
    p.classList.toggle('pj-primero', i === 0 && orden.length > 0);
    p.classList.toggle('pj-ultimo', beben.includes(j));
    aparecer(p, { retraso: i * 140 });
    return p;
  }));

  if (clavados.length) {
    ctx.confeti({ colores: clavados.map((j) => j.color) });
    ctx.sonido('fanfarria');
  }
  const nombres = (lista) => unirNombres(lista.map((j) => j.nombre));
  const quienBebe = ctx.beber && beben.length ? `🍺 ${beben.length === 1 ? 'Bebe' : 'Beben'} ${nombres(beben)}` : '';
  if (clavados.length && ctx.beber) ctx.mensaje(`🎯 ¡${nombres(clavados)} ${clavados.length === 1 ? 'elige' : 'eligen'} quién más bebe!${quienBebe ? ' · ' + quienBebe : ''}`);
  else ctx.mensaje(quienBebe || (orden.length ? `🏆 ${nombres(orden.filter((j) => lejos(j) === lejos(orden[0])))}` : '😅 ¡Nadie ha contestado!'));

  for (const j of jugadores) {
    const bebe = ctx.beber && beben.includes(j);
    const clavado = clavados.includes(j);
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: clavado ? '🎯' : bebe ? '🍺' : callados.includes(j) ? '🤐' : j === orden[0] ? '🏆' : '😎',
      texto: clavado ? `¡Clavado! +${ganados[j.id]}${ctx.beber ? '\nElige quién bebe' : ''}`
        : callados.includes(j) ? `No has contestado…${bebe ? '\n¡A beber!' : ''}`
        : bebe ? 'El que más se aleja…\n¡A beber!'
        : `${escribir(precio)} ${unidad}\n+${ganados[j.id] ?? 0}`,
    });
  }

  ctx.esperar(MS_RESULTADO, () => {
    ronda++;
    if (ronda < cosas.length) empezarRonda();
    else terminado = true;
  });
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  ctx.contenedor.innerHTML = `
    <style>
      .pj-caja { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
                 gap: 3vh; padding: 11vh 4vw 3vh; box-sizing: border-box; color: var(--tinta); text-align: center; }
      .pj-caja [hidden] { display: none; }
      .pj-tarjeta { display: flex; align-items: center; justify-content: center; gap: 3vw; box-sizing: border-box; max-width: 92vw; min-height: 42vh;
                    padding: 3vh 3.5vw; background: #fff; border: var(--borde); border-radius: 4vh; box-shadow: var(--relieve); }
      .pj-foto { flex: none; width: 36vh; height: 36vh; object-fit: contain; background: #e9f3ff; border: .6vh solid var(--tinta); border-radius: 3vh; box-sizing: border-box; }
      .pj-datos { display: flex; flex-direction: column; align-items: center; gap: 3vh; min-width: 0; }
      .pj-texto { font: 400 5vh/1.15 var(--titulo); text-wrap: balance; max-width: 48vw; }
      /* La etiqueta del precio, con su agujero */
      .pj-etiqueta { position: relative; display: flex; align-items: baseline; flex-wrap: wrap; justify-content: center; gap: 0 1.6vh; padding: 1.4vh 4vh 1.8vh 7.4vh; font: 400 7vh/1.1 var(--titulo);
                     background: var(--sol); border: var(--borde); border-radius: 7vh 2.4vh 2.4vh 7vh; box-shadow: var(--relieve); rotate: -2deg;
                     animation: pj-mece 1.6s ease-in-out infinite alternate; font-variant-numeric: tabular-nums; }
      .pj-etiqueta::before { content: ''; position: absolute; left: 2.4vh; top: 50%; translate: 0 -50%; width: 2.4vh; height: 2.4vh; background: #fff; border: .6vh solid var(--tinta); border-radius: 50%; }
      .pj-unidad { font-size: 4.2vh; }
      @keyframes pj-mece { from { transform: rotate(-1.6deg); } to { transform: rotate(1.6deg); } }
      .pj-sube { animation: pj-tiembla .12s linear infinite alternate; }
      @keyframes pj-tiembla { from { transform: rotate(-1deg) scale(1.04); } to { transform: rotate(1deg) scale(1.06); } }
      .pj-listo { background: #35d58b; animation: pj-pum .5s cubic-bezier(.3, 1.8, .5, 1); }
      @keyframes pj-pum { from { transform: scale(1.35); } }

      /* La gente: primero esperando y luego, ordenados por lo que se han acercado */
      .pj-gente { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.4vh; min-height: 24vh; align-content: center; }
      .pj-persona { display: flex; flex-direction: column; align-items: center; gap: .4vh; min-width: 10vh; padding: 1vh 1.3vh; box-sizing: border-box;
                    font: 400 2.2vh var(--titulo); background: #fff; border: .45vh solid var(--tinta); border-radius: 2.2vh; box-shadow: 0 .5vh var(--tinta); }
      .pj-persona img { width: 8vh; height: 8vh; border-radius: 50%; border: .5vh solid; background: #fff; box-sizing: border-box; }
      .pj-persona b { font-weight: 400; font-size: 2.9vh; }
      .pj-persona small { font-size: 1.9vh; }
      .pj-ya { background: var(--sol); animation: pj-hop .45s ease-out; }
      @keyframes pj-hop { 40% { transform: translateY(-2.4vh) scale(1.08); } }
      .pj-primero { background: var(--sol); }
      .pj-ultimo { background: #ffb3bd; }

      /* Tele en vertical */
      @media (max-aspect-ratio: 1/1) {
        .pj-caja { padding-top: 12vh; gap: 2vh; }
        .pj-tarjeta { flex-direction: column; gap: 1.6vh; width: 92vw; padding: 2vh 4vw 2.6vh; }
        .pj-foto { width: 17vh; height: 17vh; }
        .pj-datos { gap: 1.8vh; }
        .pj-gente { min-height: 0; gap: 1vh; }
        .pj-texto { font-size: min(3.4vh, 6vw); max-width: 84vw; }
        .pj-etiqueta { font-size: min(5vh, 9vw); }
        .pj-unidad { font-size: min(3.2vh, 5.6vw); }
        .pj-persona { font-size: 1.6vh; min-width: 9vh; padding: .6vh 1vh; gap: .2vh; }
        .pj-persona img { width: 4.4vh; height: 4.4vh; }
        .pj-persona b { font-size: 2vh; }
        .pj-persona small { font-size: 1.4vh; }
      }
    </style>
    <div class="pj-caja">
      <div class="pj-numero fj-pastilla"></div>
      <div class="pj-tarjeta">
        <img class="pj-foto" alt="" hidden>
        <div class="pj-datos">
          <div class="pj-texto"></div>
          <div class="pj-etiqueta"><span class="pj-precio"></span><span class="pj-unidad"></span></div>
        </div>
      </div>
      <div class="pj-gente"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#5fe0a0', '#0b8f4d'], dibujos: ['pregunta', 'estrella', ctx.beber ? 'jarra' : 'diana'] });
  const uno = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    numero: uno('.pj-numero'), tarjeta: uno('.pj-tarjeta'), foto: uno('.pj-foto'), texto: uno('.pj-texto'),
    etiqueta: uno('.pj-etiqueta'), precio: uno('.pj-precio'), unidad: uno('.pj-unidad'), gente: uno('.pj-gente'),
  };
}

// Mientras se piensa: las caras se encienden cuando alguien ya ha puesto su precio
function pintarEsperando() {
  if (!el.gente.children.length) el.gente.append(...jugadores.map(persona));
  jugadores.forEach((j, i) => el.gente.children[i].classList.toggle('pj-ya', respuestas[j.id] !== undefined));
}

function persona(j) {
  const caja = document.createElement('div');
  caja.className = 'pj-persona';
  const img = document.createElement('img');
  img.src = j.avatar;
  img.alt = '';
  img.style.borderColor = j.color;
  const nombre = document.createElement('span');
  nombre.textContent = j.nombre;          // textContent: ¡nunca innerHTML con nombres!
  caja.append(img, nombre);
  return caja;
}

// El dinero suelto, con sus dos decimales: 1,50 €. Los millones, no: 6,2 millones
function escribir(numero) {
  const texto = escribirNumero(numero);
  return /^[€$£]$/.test(cosas[ronda].unidad) && /,\d$/.test(texto) ? texto + '0' : texto;
}

// Para las tarjetitas, los números muy largos se acortan: 12.500.000 → 12,5 M
function corto(numero) {
  if (numero >= 1e12) return escribirNumero(numero / 1e12) + ' B';
  return numero >= 1e6 ? escribirNumero(numero / 1e6) + ' M' : escribir(numero);
}

// ['Ana', 'Jan', 'Ian'] → 'Ana, Jan y Ian'
function unirNombres(nombres) {
  return nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres.at(-1) : nombres[0] || '';
}
