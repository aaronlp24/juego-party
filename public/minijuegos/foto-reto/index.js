// =============================================================
//  FOTO RETO  (individual, con la cámara del móvil)
//
//  CÓMO SE JUEGA:
//    - La tele pide una foto («tu cara más fea») y empieza la contrarreloj.
//    - Cada uno la hace con su móvil. En la tele se ve quién la ha mandado ya.
//    - Se acaba el tiempo y las fotos se descubren de una en una.
//    - Se vota la mejor en el móvil (la propia no se puede).
//    - Al final salen otra vez las ganadoras.
//
//  PUNTOS: en cada foto, 8 por mandarla y hasta 25 según los votos.
//
//  Los retos están en retos.js (y se pueden editar desde ⚙️ Configurar).
//  Las fotos no se guardan: se borran al acabar el minijuego.
//  El mando del móvil es "camara" (public/movil/mandos/camara.js).
// =============================================================

import { RETOS } from './retos.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';

const RONDAS = 3;
const MS_PREPARAR = 6000;       // al principio, para dar permiso a la cámara
const SEGUNDOS_FOTO = 30;
const SEGUNDOS_FINAL = 4;       // cuando ya están todas, lo que queda para repetir la foto
const MS_ULTIMAS = 1800;        // al acabar el tiempo, lo que esperamos a las que vienen de camino
const MS_DESTAPAR = 1100;       // entre una foto y la siguiente
const MS_MIRAR = 1800;          // para ver la última antes de votar
const SEGUNDOS_VOTAR = 20;
const MS_RESULTADO = 6000;
const MS_GALERIA = 7000;
const PUNTOS_MANDAR = 8;
const PUNTOS_VOTOS = 25;        // si te votan todos los demás
const MAX_BYTES = 900_000;      // una foto más grande que esto es que algo va mal

const archivo = (nombre) => new URL(nombre, import.meta.url).href;
const SONIDO = { tic: archivo('./tic.wav'), tac: archivo('./tac.wav'), foto: archivo('./foto.wav'), tiempo: archivo('./tiempo.wav') };

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let retos = [];            // los de esta partida
let ronda = 0;
let fase = 'preparar';     // 'preparar' → 'foto' → 'tiempo' → 'destapar' → 'votar' → 'resultado' → … → 'galeria'
let esperadas = [];        // ids de quienes tienen que mandar foto en esta ronda
let fotos = {};            // { j1: dirección de la imagen }
let votos = {};            // { j1: 'j3' } (quién vota a quién)
let ganadoras = [];        // para el final: [{ jugador, foto, reto }]
let direcciones = [];      // todas las imágenes creadas, para borrarlas al acabar
let puntos = {};
let terminado = false;
let cuenta = null;
let proximoTic = 0;        // cuándo suena el siguiente tic (en milisegundos)
let tocaTac = false;
let el = {};

// Los que ya han salido, para que no se repitan si volvéis a jugar en la misma noche
const usados = new Set();


export default {
  nombre: 'Foto reto',
  autor: 'Aaron',
  instrucciones: 'La tele pide una foto y tenéis 30 segundos para hacerla con el móvil. ¡Luego se vota la mejor!',
  beber: 'Quien no mande foto o se quede sin votos, bebe 🍺', // solo sale en modo 🍺 Beber
  jugadores: { min: 3, max: 8 },
  equipos: 'no',

  // Así sale el botón "✏️ Editar retos" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=foto-reto', texto: '✏️ Editar retos' },

  async empezar(lista, herramientas) {
    ctx = herramientas;
    const todos = await frasesGuardadas('foto-reto', RETOS);
    if (ctx !== herramientas) return; // lo han cortado (Esc) mientras cargaba

    jugadores = lista;
    conectados = new Set(jugadores.map((j) => j.id));
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    ronda = 0;
    ganadoras = [];
    direcciones = [];
    terminado = false;
    let nuevos = todos.filter((r) => !usados.has(r));
    if (nuevos.length < RONDAS) {
      usados.clear();
      nuevos = [...todos];
    }
    retos = barajar(nuevos).slice(0, RONDAS);
    retos.forEach((r) => usados.add(r));

    dibujarEscena();
    prepararCamaras();
  },

  alRecibirInput(id, datos) {
    if (!datos) return;
    if (datos.accion === 'foto') guardarFoto(id, datos);
    if (datos.accion === 'boton' && fase === 'votar' && !votos[id]) {
      const elegida = votables(id)[datos.indice];
      if (!elegida) return;
      votos[id] = elegida.id;
      ctx.sonido('tic');
      ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🗳️', texto: `Has votado a\n${elegida.nombre}` });
      mirarSiHanVotado();
    }
  },

  // La contrarreloj: tic, tac… cada vez más deprisa y más agudo
  actualizar() {
    if (fase !== 'foto') return;
    const ahora = performance.now();
    if (ahora < proximoTic) return;
    const queda = cuenta.restante();
    const prisa = queda <= 7;
    const cada = queda > 15 ? 1000 : prisa ? 250 : 500;
    ctx.sonido(tocaTac ? SONIDO.tac : SONIDO.tic, { volumen: prisa ? 1 : 0.7, velocidad: prisa ? 1 + (7 - queda) * 0.07 : 1 });
    tocaTac = !tocaTac;
    proximoTic = Math.max(proximoTic + cada, ahora + cada / 2); // si el PC se atasca, no suenan todos de golpe
    el.caja.classList.toggle('ft-prisa', prisa);
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    return Object.fromEntries(jugadores.map((j) => [j.id, Math.round(puntos[j.id])]));
  },

  limpiar() {
    direcciones.forEach((d) => URL.revokeObjectURL(d)); // las fotos, fuera de la memoria
    direcciones = [];
    fotos = {};
    ganadoras = [];
    ctx = null;
    cuenta = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    // En la fase de la foto no hacemos nada: al abrir la cámara, algunos móviles se
    // desconectan un momento. Si se ha ido de verdad, ya se acabará el tiempo.
    if (fase === 'votar') mirarSiHanVotado();
  },
  alVolverJugador(id) {
    conectados.add(id);
    if (fase === 'preparar' || fase === 'foto' || fase === 'tiempo') mandarCamara(id);
    if (fase === 'votar' && !votos[id]) mandarVotar(id);
  },
};


// =============================================================
//  LA FOTO
// =============================================================

function prepararCamaras() {
  fase = 'preparar';
  el.numero.textContent = `${RONDAS} fotos`;
  el.reto.textContent = '📷 ¡Preparad la cámara!';
  el.pie.textContent = 'Si el móvil pregunta, dadle permiso';
  ctx.mensaje('📷 Mirad el móvil');
  pintarPolaroids(jugadores);
  for (const j of jugadores) mandarCamara(j.id);
  ctx.esperar(MS_PREPARAR, empezarFoto);
}

function empezarFoto() {
  fase = 'foto';
  ronda++;
  fotos = {};
  votos = {};
  esperadas = jugadores.filter((j) => conectados.has(j.id)).map((j) => j.id);
  el.caja.className = 'ft ft-haciendo';
  el.numero.textContent = `Foto ${ronda} de ${RONDAS}`;
  el.reto.textContent = retos[ronda - 1];
  el.pie.textContent = '';
  aparecer(el.reto);
  pintarPolaroids(jugadores);
  ctx.mensaje('📷 ¡Haced la foto!');
  ctx.sonido('go');
  for (const j of jugadores) mandarCamara(j.id);
  ponerTiempo(SEGUNDOS_FOTO);
  proximoTic = performance.now() + 700; // que no pise al sonido de empezar
}

function ponerTiempo(segundos) {
  cuenta?.parar();
  cuenta = ctx.cuentaAtras(segundos, acabarTiempo);
  // La barra se vacía sola con una animación. Se vuelve a poner para que empiece de cero
  el.caja.style.setProperty('--segundos', segundos);
  el.barra.replaceChildren(document.createElement('i'));
}

function mandarCamara(id) {
  const preparar = fase === 'preparar';
  // Si solo estamos preparando, ya abre la cámara que hará falta en la primera foto
  const reto = retos[preparar ? 0 : ronda - 1];
  ctx.mandarPantalla(id, {
    tipo: 'camara',
    titulo: preparar ? '¡Prepárate!' : reto,
    foto: ronda,
    camara: reto.startsWith('🔎') ? 'detras' : 'delante',
    preparar,
    recibida: Boolean(fotos[id]) && !preparar,
  });
}

// Llega una foto. Puede ser la segunda (ha repetido): vale la última
function guardarFoto(id, { foto, imagen }) {
  if ((fase !== 'foto' && fase !== 'tiempo') || foto !== ronda) return;
  if (!puntos.hasOwnProperty(id) || !(imagen instanceof ArrayBuffer) || !imagen.byteLength || imagen.byteLength > MAX_BYTES) return;
  const esNueva = !fotos[id];
  fotos[id] = URL.createObjectURL(new Blob([imagen], { type: 'image/jpeg' }));
  direcciones.push(fotos[id]);
  polaroid(id).classList.add('ft-lista');
  mandarCamara(id); // le decimos que ha llegado
  if (!esNueva) return;
  ctx.sonido(SONIDO.foto);

  // ¿Ya están todas? Quedan unos segundos por si alguien la quiere repetir
  if (fase === 'foto' && esperadas.every((otro) => fotos[otro])) {
    ctx.mensaje('✅ ¡Ya están todas!');
    if (cuenta.restante() > SEGUNDOS_FINAL) ponerTiempo(SEGUNDOS_FINAL);
  }
}

function acabarTiempo() {
  if (fase !== 'foto') return;
  fase = 'tiempo';
  el.caja.className = 'ft';
  ctx.sonido(SONIDO.tiempo);
  ctx.mensaje('⏱️ ¡Tiempo!');
  ctx.esperar(MS_ULTIMAS, destapar);
}


// =============================================================
//  VER Y VOTAR
// =============================================================

// Los jugadores que han mandado foto en esta ronda
const conFoto = () => jugadores.filter((j) => fotos[j.id]);
// Las que puede votar cada uno: todas menos la suya
const votables = (id) => conFoto().filter((j) => j.id !== id);

function destapar() {
  fase = 'destapar';
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '👀', texto: '¡Mira la tele!' });
  for (const j of jugadores) if (!fotos[j.id]) polaroid(j.id).classList.add('ft-sin');

  const orden = barajar(conFoto());
  ctx.mensaje(orden.length ? '👀 ¡A ver qué ha salido!' : '😮 ¡No hay ninguna foto!');
  orden.forEach((j, i) => ctx.esperar(i * MS_DESTAPAR, () => {
    const caja = polaroid(j.id);
    caja.querySelector('.ft-foto').src = fotos[j.id];
    caja.classList.add('ft-vista');
    ctx.sonido(SONIDO.foto);
  }));
  // Con una foto (o ninguna) no hay nada que votar
  ctx.esperar(Math.max(0, orden.length - 1) * MS_DESTAPAR + MS_MIRAR, orden.length > 1 ? empezarVotacion : enseñarResultado);
}

function empezarVotacion() {
  fase = 'votar';
  ctx.mensaje('🗳️ ¿Cuál es la mejor?');
  el.pie.textContent = 'Votad en el móvil';
  for (const j of jugadores) mandarVotar(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS_VOTAR, enseñarResultado);
}

function mandarVotar(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: '¿Quién ha hecho la mejor foto?',
    opciones: votables(id).map((j) => ({ texto: j.nombre, color: j.color })),
  });
}

function mirarSiHanVotado() {
  if (conectados.size === 0 || ![...conectados].every((id) => votos[id])) return;
  cuenta?.parar();
  enseñarResultado();
}

function enseñarResultado() {
  if (fase !== 'votar' && fase !== 'destapar') return;
  const huboVotacion = fase === 'votar';
  fase = 'resultado';
  const dados = Object.values(votos);
  const votosDe = (id) => dados.filter((v) => v === id).length;
  const maximo = Math.max(0, ...conFoto().map((j) => votosDe(j.id)));
  // Gana la más votada (si empatan, todas). Si solo había una foto, esa.
  const ganan = conFoto().filter((j) => (huboVotacion ? maximo > 0 && votosDe(j.id) === maximo : true));

  for (const j of conFoto()) {
    const podian = Object.keys(votos).filter((id) => id !== j.id).length; // los que le podían votar
    const parte = huboVotacion ? votosDe(j.id) / Math.max(1, podian) : 1;
    puntos[j.id] += PUNTOS_MANDAR + PUNTOS_VOTOS * parte;
  }
  for (const j of ganan) ganadoras.push({ jugador: j, foto: fotos[j.id], reto: retos[ronda - 1] });

  // ¿Quién pierde? Los que no han mandado foto y los que no tienen ni un voto
  const pierden = jugadores.filter((j) => esperadas.includes(j.id) && (!fotos[j.id] || (dados.length > 0 && votosDe(j.id) === 0)));

  for (const j of conFoto()) {
    const caja = polaroid(j.id);
    caja.classList.add(ganan.includes(j) ? 'ft-gana' : 'ft-apagada');
    caja.querySelector('.ft-votos').replaceChildren(...jugadores.filter((otro) => votos[otro.id] === j.id).map(avatar));
  }
  ctx.mensaje(ganan.length ? `🏆 ¡${ganan.length === 1 ? 'Gana' : 'Ganan'} ${unirNombres(ganan)}!` : '😮 ¡No gana nadie!');
  el.pie.textContent = !ctx.beber ? '' : pierden.length ? `🍺 ${pierden.length === 1 ? 'Bebe' : 'Beben'} ${unirNombres(pierden)}` : '😇 ¡Esta vez no bebe nadie!';
  if (el.pie.textContent) aparecer(el.pie);
  if (ganan.length) {
    ctx.sonido('puntos');
    ctx.confeti({ colores: [...ganan.map((j) => j.color), '#ffffff', '#ffda38'] });
  }

  for (const j of jugadores) {
    const n = votosDe(j.id);
    const cuantos = `${n} ${n === 1 ? 'voto' : 'votos'}`;
    const pierde = pierden.includes(j);
    const bebes = pierde && ctx.beber ? ' ¡Bebes!' : '';
    let texto = `Tienes ${cuantos}`;
    if (ganan.includes(j)) texto = huboVotacion ? `¡Gana tu foto!\n${cuantos}` : '¡Gana tu foto!\nEra la única';
    else if (!fotos[j.id]) texto = `No has mandado foto.${bebes}`;
    else if (n === 0) texto = `Ni un voto…${bebes}`;
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: ganan.includes(j) ? '🏆' : bebes ? '🍺' : pierde ? '😅' : '👏', texto });
  }

  ctx.esperar(MS_RESULTADO, () => {
    if (ronda < RONDAS) empezarFoto();
    else enseñarGaleria();
  });
}

// Al final, las fotos que han ganado, todas juntas
function enseñarGaleria() {
  if (ganadoras.length === 0) { terminado = true; return; }
  fase = 'galeria';
  el.caja.className = 'ft ft-galeria';
  el.numero.textContent = '🏆 Las mejores';
  el.reto.textContent = '¡Qué artistas!';
  el.pie.textContent = '';
  ctx.mensaje('📷 Las fotos ganadoras');
  ctx.sonido('fanfarria');
  ctx.confeti();
  // Como mucho 8, que es lo que cabe (solo pasaría con muchos empates)
  const lista = ganadoras.slice(-8);
  pintarPolaroids(lista.map((g) => g.jugador));
  lista.forEach((g, i) => {
    const caja = el.rejilla.children[i];
    caja.querySelector('.ft-foto').src = g.foto;
    caja.querySelector('.ft-que').textContent = g.reto;
    caja.classList.add('ft-vista');
    aparecer(caja, { retraso: i * 250 });
  });
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🏆', texto: 'Las mejores fotos, en la tele' });
  ctx.esperar(MS_GALERIA, () => { terminado = true; });
}


// =============================================================
//  AYUDAS
// =============================================================

function barajar(lista) {
  const nueva = [...lista];
  for (let i = nueva.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [nueva[i], nueva[k]] = [nueva[k], nueva[i]];
  }
  return nueva;
}

// "Ana, Luis y Eva"
function unirNombres(lista) {
  const nombres = lista.map((j) => j.nombre);
  return nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
}


// =============================================================
//  DIBUJO (HTML)
// =============================================================

function dibujarEscena() {
  // Solo estructura fija; los nombres y los retos se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      .ft { --u: min(1vh, 1vw); position: absolute; inset: 0; box-sizing: border-box; padding: 9.5vh 3vw 3vh; display: flex; flex-direction: column; align-items: center;
            gap: 1.8vh; color: var(--tinta); text-align: center; overflow: hidden; }
      .ft-numero { flex: none; }
      .ft-reto { flex: none; max-width: 90vw; font: 400 min(7.4vh, 7vw)/1.08 var(--titulo); color: var(--sol); -webkit-text-stroke: .14em var(--tinta); paint-order: stroke fill; text-wrap: balance; }
      .ft-pie { flex: none; max-width: 90vw; padding: .5vh 2.6vh .8vh; font: 400 min(3.8vh, 5vw)/1.15 var(--titulo); background: #fff; border: .5vh solid var(--tinta); border-radius: 3vh; box-shadow: 0 .6vh 0 var(--tinta); }
      .ft-pie:empty { display: none; }

      /* La barra del tiempo: de verde a rojo. Con prisa, tiembla todo */
      .ft-barra { flex: none; display: none; width: min(94vw, 100vh); height: 3vh; box-sizing: border-box; overflow: hidden; background: #fff; border: .5vh solid var(--tinta); border-radius: 99vh; box-shadow: 0 .5vh 0 var(--tinta); }
      .ft-haciendo .ft-barra { display: block; }
      .ft-barra i { display: block; height: 100%; border-radius: 99vh; animation: ft-vaciar calc(var(--segundos) * 1s) linear forwards; }
      @keyframes ft-vaciar { 0%, 45% { background: #37d67a; } 65% { background: #ffc928; } 80% { background: #ff4d5e; } to { background: #ff4d5e; transform: translateX(-100%); } }
      .ft-prisa .ft-barra { animation: ft-late .25s ease-in-out infinite alternate; }
      @keyframes ft-late { to { transform: scale(1.03, 1.25); } }
      .ft-prisa .ft-reto { animation: ft-tiembla .25s linear infinite; }
      @keyframes ft-tiembla { 25% { transform: rotate(-.7deg); } 75% { transform: rotate(.7deg); } }

      /* Las fotos: como mucho 4 por fila. --lado es lo más grande que cabe.
         Las medidas van en --u: como vh, pero en una tele vertical es más pequeña.
         (3 = los bordes de la polaroid; 2.6 = el hueco entre dos) */
      .ft-fotos { flex: 1; min-height: 0; width: 100%; container-type: size; display: grid; place-items: center; margin-top: calc(2 * var(--u)); }
      .ft-rejilla { --cols: var(--cols-h); --filas: var(--filas-h); --texto: calc(5.4 * var(--u));
                    --lado: min(calc((100cqw - calc(2.6 * var(--u)) * var(--cols)) / var(--cols) - calc(3 * var(--u))), calc((100cqh - calc(2.6 * var(--u)) * var(--filas)) / var(--filas) - var(--texto) - calc(2 * var(--u))));
                    display: flex; flex-wrap: wrap; justify-content: center; gap: calc(2.6 * var(--u));
                    width: calc((var(--lado) + calc(5.6 * var(--u))) * var(--cols)); }
      .ft-galeria .ft-rejilla { --texto: calc(9.6 * var(--u)); }
      .ft-polaroid { position: relative; padding: calc(1 * var(--u)) calc(1 * var(--u)) 0; background: #fff; border: calc(.5 * var(--u)) solid var(--tinta); border-radius: calc(1.6 * var(--u)); box-shadow: 0 calc(.8 * var(--u)) 0 var(--tinta); transition: transform .35s, opacity .35s; }
      .ft-polaroid:nth-child(odd) { transform: rotate(-1.4deg); }
      .ft-polaroid:nth-child(even) { transform: rotate(1.4deg); }
      .ft-cara { position: relative; width: var(--lado); height: var(--lado); display: grid; place-items: center; overflow: hidden; border-radius: calc(1 * var(--u)); background: color-mix(in srgb, var(--suyo) 45%, #fff); }
      .ft-cara > * { grid-area: 1 / 1; }
      .ft-avatar { width: 58%; aspect-ratio: 1; box-sizing: border-box; border-radius: 50%; background: #fff; border: calc(.5 * var(--u)) solid var(--tinta); filter: grayscale(.7); opacity: .65; }
      .ft-sello { display: none; font-size: calc(var(--lado) * .3); align-self: end; justify-self: end; margin: calc(.6 * var(--u)); line-height: 1; }
      .ft-foto { width: 100%; height: 100%; object-fit: cover; display: none; }
      .ft-nombre { width: var(--lado); height: var(--texto); display: flex; flex-direction: column; justify-content: center; font: 400 min(calc(3 * var(--u)), calc(var(--lado) * .15))/1.1 var(--titulo); }
      .ft-nombre span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ft-que { display: none; font: 900 min(calc(2 * var(--u)), calc(var(--lado) * .09))/1.1 Nunito, sans-serif; }
      .ft-galeria .ft-que { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

      .ft-lista .ft-avatar { filter: none; opacity: 1; animation: ft-salto .4s cubic-bezier(.3, 1.7, .5, 1); }
      .ft-lista .ft-bien { display: block; animation: ft-salto .4s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes ft-salto { from { transform: scale(.4); } }
      .ft-sin { opacity: .55; }
      .ft-sin .ft-mal { display: block; }
      .ft-vista .ft-foto { display: block; animation: ft-flash .5s ease-out; }
      .ft-vista :is(.ft-avatar, .ft-sello) { display: none; }
      @keyframes ft-flash { from { filter: brightness(5); transform: scale(1.25); } }

      .ft-gana { background: var(--sol); transform: scale(1.07) rotate(-1.5deg) !important; z-index: 1; }
      .ft-gana::before { content: ""; position: absolute; left: 50%; top: calc(-5.4 * var(--u)); width: calc(9 * var(--u)); height: calc(6.4 * var(--u)); margin-left: calc(-4.5 * var(--u)); background: center / contain no-repeat var(--corona); animation: ft-salto .5s cubic-bezier(.3, 1.7, .5, 1); }
      .ft-apagada { opacity: .6; }
      .ft-votos { position: absolute; right: calc(-1 * var(--u)); bottom: calc(var(--texto) - calc(1.5 * var(--u))); display: flex; }
      .ft-votos img { width: calc(var(--lado) * .24); max-width: calc(6 * var(--u)); aspect-ratio: 1; margin-left: calc(-1.2 * var(--u)); box-sizing: border-box; border-radius: 50%; background: #fff; border: calc(.4 * var(--u)) solid var(--tinta); }

      /* Tele en vertical: dos o tres por fila */
      @media (max-aspect-ratio: 1/1) {
        .ft-rejilla { --cols: var(--cols-v); --filas: var(--filas-v); }
      }
    </style>
    <div class="ft">
      <div class="ft-numero fj-pastilla"></div>
      <div class="ft-reto"></div>
      <div class="ft-barra"></div>
      <div class="ft-fotos"><div class="ft-rejilla"></div></div>
      <div class="ft-pie"></div>
    </div>
  `;
  ponerFondo(ctx.contenedor, { colores: ['#25b8b3', '#0b5460'], dibujos: ['camara', 'estrella'] });
  const buscar = (clase) => ctx.contenedor.querySelector(clase);
  el = {
    caja: buscar('.ft'), numero: buscar('.ft-numero'), reto: buscar('.ft-reto'), barra: buscar('.ft-barra'),
    rejilla: buscar('.ft-rejilla'), pie: buscar('.ft-pie'),
  };
  const corona = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 46" stroke="#152f59" stroke-width="5" stroke-linejoin="round"><path d="M7 40L4 13l15 11L32 5l13 19 15-11-3 27z" fill="#ffda38"/></svg>';
  el.caja.style.setProperty('--corona', `url("data:image/svg+xml,${encodeURIComponent(corona)}")`);
}

// Una polaroid por jugador, todavía sin foto
function pintarPolaroids(lista) {
  const n = lista.length;
  const colsH = n <= 4 ? n : Math.ceil(n / 2);
  const colsV = n <= 2 ? 1 : n <= 6 ? 2 : 3;
  const medidas = { 'cols-h': colsH, 'filas-h': Math.ceil(n / colsH), 'cols-v': colsV, 'filas-v': Math.ceil(n / colsV) };
  for (const [nombre, valor] of Object.entries(medidas)) el.rejilla.style.setProperty('--' + nombre, valor);

  el.rejilla.replaceChildren(...lista.map((j) => {
    const caja = crear('div', 'ft-polaroid');
    caja.dataset.id = j.id;
    caja.style.setProperty('--suyo', j.color);
    const cara = crear('div', 'ft-cara');
    const foto = crear('img', 'ft-foto');
    foto.alt = '';
    const carita = avatar(j);
    carita.className = 'ft-avatar';
    cara.append(carita, crear('div', 'ft-sello ft-bien', '✅'), crear('div', 'ft-sello ft-mal', '❌'), foto);
    const texto = crear('div', 'ft-nombre');
    texto.append(crear('span', '', j.nombre), crear('div', 'ft-que'));
    caja.append(cara, texto, crear('div', 'ft-votos'));
    return caja;
  }));
}

const polaroid = (id) => [...el.rejilla.children].find((caja) => caja.dataset.id === id);

function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function avatar(jugador) {
  const img = document.createElement('img');
  img.src = jugador.avatar;
  img.alt = '';
  return img;
}
