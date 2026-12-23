// =============================================================
//  DIBUJA Y ADIVINA  (juego de beber, individual)
//
//  CÓMO SE JUEGA:
//    - Por turnos, uno es el artista: elige una palabra de tres y la
//      dibuja en su móvil. La tele enseña el dibujo EN DIRECTO.
//    - Los demás escriben en el móvil lo que creen que es, todas las
//      veces que quieran. Los fallos salen en la tele (¡para reírse!).
//    - Van saliendo letras de pista. Cuando alguien acierta, a los demás
//      les quedan 20 segundos como mucho.
//    - Beben los que no lo aciertan. Si no lo acierta nadie, bebe el
//      artista. Si lo aciertan todos, bebe el último.
//    - Al final se vota el PEOR dibujo, y bebe quien lo ha hecho.
//
//  PUNTOS: cada turno reparte lo mismo, y entre todos los turnos suman
//  unos 100 como mucho. Acertar antes da más. El artista gana más cuanta
//  más gente lo acierta: ¡interesa dibujar bien!
//
//  Las palabras están en palabras.js (y se pueden editar desde ⚙️ Configurar).
// =============================================================

import { crearLienzo } from '../../comun/dibujo.js';
import { frasesGuardadas } from '../../comun/frases-guardadas.js';
import { PALABRAS } from './palabras.js';

const SEGUNDOS_ELEGIR = 10;
const SEGUNDOS_TRAS_ACIERTO = 20;  // lo que les queda a los demás cuando alguien acierta
const SEGUNDOS_VOTAR = 15;
const MS_RESULTADO = 6000;
const MS_FINAL = 6000;
const MS_ESPERAR_ARTISTA = 8000;   // si al artista se le va el móvil, lo que le esperamos
const MAX_LETRAS = 40;             // lo más largo que se puede escribir
const PARTE_POR_PUESTO = [1, 0.85, 0.7, 0.6, 0.5, 0.4, 0.3]; // lo que gana el 1º que acierta, el 2º…

// Cuántos más sois, más turnos hay: los hacemos un poco más cortos
const segundosDibujar = (cuantos) => (cuantos <= 4 ? 70 : cuantos <= 6 ? 60 : 50);

// ----------------- Estado (se reinicia en empezar) -----------------
let ctx = null;
let jugadores = [];
let conectados = new Set();
let turnos = [];          // a quién le toca dibujar en cada turno
let turno = 0;
let mazo = [];            // palabras barajadas
let opciones = [];        // las 3 que le salen al artista
let palabra = null;       // { texto, validas } la que se está dibujando
let aciertos = [];        // ids de los que ya han acertado, en orden
let fallos = {};          // { j1: lo último que ha escrito y no era }
let pistas = 0;           // cuántas veces se han enseñado letras (0, 1 o 2)
let puntos = {};
let dibujos = [];         // para el final: { artista, palabra, trazos }
let votos = {};           // { j1: índice en dibujos }
let fase = 'elegir';      // 'elegir' → 'dibujar' → 'resultado' → … → 'votar' → 'final'
let terminado = false;
let cuenta = null;
let segundos = 0;
let lienzo = null;
let el = {};

// Las que ya han salido, para que no se repitan si volvéis a jugar en la misma noche
const usadas = new Set();


export default {
  nombre: 'Dibuja y adivina',
  autor: 'Aaron',
  instrucciones: 'Uno dibuja en el móvil y los demás escriben qué es. ¡Cuanto antes, más puntos!',
  beber: '¡Quien no lo acierte, bebe! 🍺', // solo sale en modo 🍺 Beber
  jugadores: { min: 2, max: 8 },
  equipos: 'no',

  // Así sale el botón "✏️ Editar palabras" en ⚙️ Configurar
  editor: { enlace: '/editor-frases/?juego=dibuja-adivina', texto: '✏️ Editar palabras' },

  async empezar(lista, herramientas) {
    ctx = herramientas;
    const todas = await frasesGuardadas('dibuja-adivina', PALABRAS);
    if (ctx !== herramientas) return; // lo han cortado (Esc) mientras cargaba

    jugadores = lista;
    conectados = new Set(jugadores.map((j) => j.id));
    // Cada uno dibuja una vez. Si solo sois dos, dos veces cada uno.
    const orden = barajar([...jugadores]);
    turnos = jugadores.length === 2 ? [...orden, ...orden] : orden;
    turno = 0;
    let nuevas = todas.filter((p) => !usadas.has(p));
    if (nuevas.length < turnos.length * 3) {
      usadas.clear();
      nuevas = [...todas];
    }
    mazo = barajar(nuevas);
    puntos = Object.fromEntries(jugadores.map((j) => [j.id, 0]));
    dibujos = [];
    votos = {};
    terminado = false;

    dibujarEscena();
    empezarTurno();
  },

  alRecibirInput(id, datos) {
    if (!datos) return;
    const artista = turnos[turno];

    if (fase === 'elegir' && id === artista?.id && datos.accion === 'boton' && opciones[datos.indice]) {
      elegir(opciones[datos.indice]);
    } else if (fase === 'dibujar' && id === artista.id) {
      // "dibujo" (el dibujo entero) no lo usamos: aquí todo llega en directo
      if (datos.accion !== 'dibujo') lienzo.recibir(datos);
    } else if (fase === 'dibujar' && datos.accion === 'texto' && !aciertos.includes(id)) {
      probar(id, String(datos.valor ?? '').trim().slice(0, MAX_LETRAS));
    } else if (fase === 'votar' && datos.accion === 'boton' && votos[id] === undefined) {
      const elegido = votables(id)[datos.indice];
      if (elegido === undefined) return;
      votos[id] = elegido;
      ctx.sonido('tic');
      ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🗳️', texto: ctx.beber ? '¡Votado! A ver quién bebe…' : '¡Votado!' });
      if ([...conectados].every((otro) => votos[otro] !== undefined)) {
        cuenta.parar();
        acabarVotacion();
      }
    }
  },

  // Aquí solo miramos si toca enseñar más letras de pista:
  // unas a la mitad del tiempo y otras cuando queda un cuarto
  actualizar() {
    if (fase !== 'dibujar') return;
    const queda = cuenta.restante() / segundos;
    const tocan = queda < 0.25 ? 2 : queda < 0.5 ? 1 : 0;
    if (tocan > pistas) {
      pistas = tocan;
      pintarPista();
      ctx.sonido('tic');
    }
  },

  haTerminado() {
    return terminado;
  },

  puntos() {
    return Object.fromEntries(jugadores.map((j) => [j.id, Math.round(puntos[j.id])]));
  },

  limpiar() {
    ctx = null;
    lienzo = null;
    el = {};
  },

  alDesconectarseJugador(id) {
    conectados.delete(id);
    pintarGente();
    if (fase === 'dibujar' || fase === 'elegir') {
      if (id === turnos[turno].id) {
        // Se le ha ido el móvil al artista: le esperamos un poco
        const este = turno;
        ctx.mensaje(`📵 ${turnos[turno].nombre} se ha desconectado…`);
        ctx.esperar(MS_ESPERAR_ARTISTA, () => {
          if (turno === este && (fase === 'dibujar' || fase === 'elegir') && !conectados.has(id)) saltarTurno();
        });
      } else {
        mirarSiAcaba();
      }
    }
  },

  alVolverJugador(id) {
    conectados.add(id);
    pintarGente();
    if (fase === 'elegir') mandarElegir(id);
    if (fase === 'votar' && votos[id] === undefined) mandarVotar(id);
    if (fase === 'dibujar') {
      // Al artista le vuelve a salir el papel en blanco: lo borramos también en la tele
      if (id === turnos[turno].id) {
        lienzo.borrar();
        ponerMensajeTurno();
      }
      if (!aciertos.includes(id)) mandarDibujar(id);
    }
  },
};


// =============================================================
//  TURNOS
// =============================================================

function empezarTurno() {
  // Saltamos a los que no están
  while (turno < turnos.length && !conectados.has(turnos[turno].id)) turno++;
  if (turno >= turnos.length) return empezarVotacion();

  fase = 'elegir';
  palabra = null;
  aciertos = [];
  fallos = {};
  pistas = 0;
  opciones = mazo.splice(0, 3).map(separar);
  lienzo.borrar();

  const artista = turnos[turno];
  el.caja.classList.remove('da-resuelto');
  el.foto.src = artista.avatar;
  el.foto.style.borderColor = artista.color;
  el.nombre.textContent = artista.nombre;
  el.rotulo.textContent = 'elige qué dibujar…';
  el.pista.replaceChildren();
  el.beben.textContent = '';
  el.pensando.hidden = false;
  pintarGente();
  ponerMensajeTurno();
  for (const j of jugadores) mandarElegir(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS_ELEGIR, () => elegir(opciones[Math.floor(Math.random() * opciones.length)]));
}

function ponerMensajeTurno() {
  ctx.mensaje(`🎨 Dibuja ${turnos[turno].nombre} · ${turno + 1} de ${turnos.length}`);
}

function mandarElegir(id) {
  const artista = turnos[turno];
  ctx.mandarPantalla(id, id === artista.id
    ? { tipo: 'botones', titulo: '🎨 ¡Te toca dibujar! Elige:', opciones: opciones.map((o) => o.texto) }
    : { tipo: 'espera', emoji: '🤔', texto: `${artista.nombre} está eligiendo qué dibujar` });
}

function elegir(cual) {
  if (fase !== 'elegir') return;
  cuenta.parar();
  fase = 'dibujar';
  palabra = cual;
  usadas.add(cual.original);
  segundos = segundosDibujar(jugadores.length);
  el.rotulo.textContent = 'está dibujando';
  el.pensando.hidden = true;
  palabra.ocultas = barajar(posicionesConLetra(palabra.texto)); // en qué orden salen las pistas
  pintarPista();
  ctx.sonido('go');
  for (const j of jugadores) mandarDibujar(j.id);
  cuenta = ctx.cuentaAtras(segundos, acabarTurno);
}

function mandarDibujar(id, titulo = '¿Qué está dibujando?') {
  ctx.mandarPantalla(id, id === turnos[turno].id
    ? { tipo: 'dibujo', titulo: `✏️ ${palabra.texto}`, enVivo: true, boton: false }
    : { tipo: 'texto', titulo, placeholder: 'Escribe aquí…', maxLongitud: MAX_LETRAS, unaVez: false });
}

// Alguien ha escrito algo: ¿es la palabra?
function probar(id, texto) {
  if (!texto) return;
  const nota = comparar(texto, palabra.validas);

  if (nota === 'casi' || nota === 'de más') {
    // Solo se lo decimos a él: si saliera en la tele, daría pistas a los demás
    mandarDibujar(id, nota === 'casi' ? `🔥 ¡Casi! «${texto}»` : '🔥 ¡Casi! Escribe solo la palabra');
    return;
  }
  if (nota === 'mal') {
    fallos[id] = texto;
    pintarGente(id);
    mandarDibujar(id, `❌ «${texto}» no es`);
    return;
  }

  // ¡Acierto!
  const premio = premioTurno() * PARTE_POR_PUESTO[Math.min(aciertos.length, PARTE_POR_PUESTO.length - 1)];
  aciertos.push(id);
  puntos[id] += premio;
  pintarGente(id);
  ctx.sonido('puntos');
  ctx.mandarPantalla(id, { tipo: 'espera', emoji: '🎉', texto: `¡Sí! Era «${palabra.texto}». ¡No lo digas en voz alta!` });
  if (mirarSiAcaba()) return;

  // A los demás les queda poco tiempo
  if (cuenta.restante() > SEGUNDOS_TRAS_ACIERTO) {
    cuenta.parar();
    cuenta = ctx.cuentaAtras(SEGUNDOS_TRAS_ACIERTO, acabarTurno);
  }
}

// Lo máximo que puede ganar cada uno en un turno (entre todos los turnos suman 100)
const premioTurno = () => 100 / turnos.length;

const adivinos = () => jugadores.filter((j) => j.id !== turnos[turno].id);

// Si ya no queda nadie por acertar, se acaba el turno
function mirarSiAcaba() {
  if (fase !== 'dibujar') return false;
  if (adivinos().some((j) => conectados.has(j.id) && !aciertos.includes(j.id))) return false;
  acabarTurno();
  return true;
}

function acabarTurno() {
  if (fase !== 'dibujar') return;
  fase = 'resultado';
  cuenta.parar();
  const artista = turnos[turno];
  const jugaban = adivinos().filter((j) => conectados.has(j.id) || aciertos.includes(j.id));
  if (jugaban.length) puntos[artista.id] += premioTurno() * (aciertos.length / jugaban.length);
  if (lienzo.trazos.length) dibujos.push({ artista, palabra: palabra.texto, trazos: lienzo.trazos });

  // ¿Quién bebe?
  const sinAcertar = jugaban.filter((j) => !aciertos.includes(j.id));
  let beben = sinAcertar;
  let porque = '¡No lo has acertado!';
  if (jugaban.length === 0) {
    beben = []; // se han ido todos los que adivinaban
  } else if (aciertos.length === 0) {
    beben = [artista];
    porque = '¡No lo ha acertado nadie!';
  } else if (sinAcertar.length === 0) {
    // Lo han acertado todos: bebe el último (si había más de uno)
    beben = aciertos.length > 1 ? [jugadores.find((j) => j.id === aciertos.at(-1))] : [];
    porque = '¡Has sido el último!';
  }

  el.caja.classList.add('da-resuelto');
  el.rotulo.textContent = aciertos.length ? 'ha dibujado' : 'intentaba dibujar';
  pintarPista(true);
  pintarGente();
  if (ctx.beber) {
    el.beben.textContent = beben.length ? `🍺 ${beben.length === 1 ? 'Bebe' : 'Beben'} ${unirNombres(beben.map((j) => j.nombre))}` : '😇 ¡Esta vez no bebe nadie!';
  } else if (jugaban.length) {
    if (aciertos.length === 0) el.beben.textContent = '😅 ¡No lo ha acertado nadie!';
    else if (sinAcertar.length === 0) el.beben.textContent = '🎉 ¡Lo habéis acertado todos!';
    else el.beben.textContent = `✅ ${aciertos.length} de ${jugaban.length} lo han acertado`;
  }
  ctx.sonido(aciertos.length ? 'puntos' : 'tic');
  if (aciertos.length === jugaban.length && jugaban.length) ctx.confeti({ colores: [artista.color, '#ffffff', '#ffda38'] });
  for (const j of jugadores) {
    if (!ctx.beber) {
      const bien = j === artista ? aciertos.length > 0 : aciertos.includes(j.id);
      ctx.mandarPantalla(j.id, {
        tipo: 'espera',
        emoji: bien ? '🎉' : '😅',
        texto: `Era «${palabra.texto}». ${j === artista ? `Lo han acertado ${aciertos.length} de ${jugaban.length}` : bien ? '¡Acertaste!' : 'No lo has acertado'}`,
      });
      continue;
    }
    const bebe = beben.includes(j);
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: bebe ? '🍺' : '😎',
      texto: bebe ? `${porque} Era «${palabra.texto}»: ¡bebes!` : `Era «${palabra.texto}». ¡Te libras!`,
    });
  }
  ctx.esperar(MS_RESULTADO, siguienteTurno);
}

// El artista se ha ido y no vuelve: este turno no cuenta
function saltarTurno() {
  fase = 'resultado';
  cuenta.parar();
  ctx.mensaje('📵 Turno saltado');
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '📵', texto: 'El artista se ha ido. ¡Siguiente!' });
  ctx.esperar(2000, siguienteTurno);
}

function siguienteTurno() {
  turno++;
  empezarTurno();
}


// =============================================================
//  FINAL: se vota el peor dibujo
// =============================================================

// Los dibujos que puede votar un jugador (todos menos los suyos)
const votables = (id) => dibujos.map((_, i) => i).filter((i) => dibujos[i].artista.id !== id);

function empezarVotacion() {
  if (dibujos.length === 0) { terminado = true; return; }
  el.caja.hidden = true;
  el.galeria.hidden = false;
  pintarGaleria();

  // Con menos de 3 dibujos no tiene gracia votar: solo se enseñan
  if (dibujos.length < 3) return acabarPartida('🖼️ ¡Qué artistas!');

  fase = 'votar';
  el.tituloGaleria.textContent = '¿Cuál es el peor dibujo?';
  ctx.mensaje('🗳️ Votad en el móvil');
  for (const j of jugadores) mandarVotar(j.id);
  cuenta = ctx.cuentaAtras(SEGUNDOS_VOTAR, acabarVotacion);
}

function mandarVotar(id) {
  ctx.mandarPantalla(id, {
    tipo: 'botones',
    titulo: '🗳️ ¿Cuál es el peor dibujo?',
    opciones: votables(id).map((i) => ({ texto: dibujos[i].palabra, color: dibujos[i].artista.color })),
  });
}

function acabarVotacion() {
  if (fase !== 'votar') return;
  const recuento = dibujos.map((_, i) => Object.values(votos).filter((v) => v === i).length);
  const maximo = Math.max(...recuento);
  if (maximo === 0) return acabarPartida(ctx.beber ? '😇 Nadie ha votado: ¡os libráis!' : '🖼️ ¡Qué artistas!');

  const peores = dibujos.filter((_, i) => recuento[i] === maximo);
  [...el.marcos.children].forEach((marco, i) => {
    marco.classList.add(recuento[i] === maximo ? 'da-peor' : 'da-apagado');
    marco.querySelector('.da-votos').textContent = '👎'.repeat(recuento[i]);
  });
  const nombres = [...new Set(peores.map((d) => d.artista))];
  const autores = unirNombres(nombres.map((j) => j.nombre));
  acabarPartida(ctx.beber ? `🍺 ${nombres.length === 1 ? 'Bebe' : 'Beben'} ${autores}` : `👎 El peor: ${autores}`, nombres);
}

function acabarPartida(texto, beben = []) {
  fase = 'final';
  el.tituloGaleria.textContent = texto;
  ctx.mensaje('🎨 ¡Se acabó la clase de dibujo!');
  ctx.sonido('fanfarria');
  ctx.confeti();
  for (const j of jugadores) {
    const bebe = beben.includes(j);
    ctx.mandarPantalla(j.id, { tipo: 'espera', emoji: !bebe ? '🖼️' : ctx.beber ? '🍺' : '👎', texto: bebe ? `¡El peor dibujo es el tuyo!${ctx.beber ? ' Bebes' : ''}` : '¡Qué artistas! Mira la tele' });
  }
  ctx.esperar(MS_FINAL, () => { terminado = true; });
}


// =============================================================
//  PALABRAS: comparar lo escrito y dar pistas
// =============================================================

// "móvil / teléfono" → { texto: 'móvil', validas: ['movil', 'telefono'], original }
function separar(original) {
  const formas = original.split('/').map((f) => f.trim()).filter(Boolean);
  return { original, texto: formas[0] || original, validas: formas.map(normalizar) };
}

// Quita tildes, mayúsculas, signos y el artículo de delante
function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(el|la|los|las|un|una|unos|unas) (?=.)/, '');
}

// Devuelve 'bien', 'casi' (alguna letra mal), 'de más' (la palabra entre otras) o 'mal'
function comparar(texto, validas) {
  const dicho = normalizar(texto);
  if (!dicho) return 'mal';
  // Con y sin plural: "gatos" vale para "gato" (y al revés)
  const formas = (p) => (p.length < 4 ? [p] : [p, p.replace(/s$/, ''), p.replace(/es$/, '')]);
  let nota = 'mal';
  for (const buena of validas) {
    if (!buena) continue;
    if (formas(dicho).some((f) => formas(buena).includes(f))) return 'bien';
    const margen = buena.length >= 9 ? 2 : buena.length >= 5 ? 1 : 0;
    if (margen && letrasDistintas(dicho, buena) <= margen) nota = 'casi';
    else if (` ${dicho} `.includes(` ${buena} `)) nota = 'de más'; // "un perro grande"
  }
  return nota;
}

// Cuántas letras hay que cambiar, poner o quitar para pasar de una a otra (distancia de Levenshtein)
function letrasDistintas(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let k = 1; k <= b.length; k++) {
      nueva[k] = Math.min(fila[k] + 1, nueva[k - 1] + 1, fila[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return fila[b.length];
}

const esLetra = (c) => /[\p{L}\p{N}]/u.test(c);
const posicionesConLetra = (texto) => [...texto].map((c, i) => (esLetra(c) ? i : -1)).filter((i) => i >= 0);

// Pinta la palabra con rayitas y las letras que ya se pueden ver
function pintarPista(entera = false) {
  const total = palabra.ocultas.length;
  // Cada vez, más o menos 1 de cada 6 letras (en palabras muy cortas, solo una al final)
  const cuantas = total < 4 ? Math.max(0, pistas - 1) : pistas * Math.max(1, Math.round(total * 0.16));
  const visibles = new Set(palabra.ocultas.slice(0, cuantas));
  const partes = [];
  let parte = null;
  [...palabra.texto].forEach((c, i) => {
    if (c === ' ') { parte = null; return; }
    if (!parte) {
      parte = document.createElement('span'); // cada palabra junta, para que no se parta en dos líneas
      parte.className = 'da-parte';
      partes.push(parte);
    }
    const letra = document.createElement('span');
    letra.className = 'da-letra';
    const seVe = entera || visibles.has(i) || !esLetra(c);
    letra.textContent = seVe ? c : '\u00a0';
    parte.append(letra);
  });
  el.pista.replaceChildren(...partes);
  // Las frases largas, con la letra más pequeña
  el.pista.style.setProperty('--letras', Math.max(9, ...palabra.texto.split(' ').map((p) => p.length)));
}


// =============================================================
//  PANTALLA DE LA TELE
// =============================================================

function dibujarEscena() {
  // Garabatos del fondo: van dentro del CSS, sin archivos aparte
  const garabatos = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".22"><path d="M22 58q14-34 28 0t28 0t28 0"/><circle cx="196" cy="52" r="24"/><path d="M196 14v-8M196 98v-8M158 52h-8M242 52h-8"/><path d="M52 150l12 24 26 4-19 18 5 26-24-12-24 12 5-26-19-18 26-4z"/><path d="M150 214l54-54 18 18-54 54-24 6z"/><path d="M118 118c-14-18 14-28 14-10 0-18 28-8 14 10l-14 14z"/></svg>`);
  // Solo estructura fija; los nombres y las palabras se ponen con textContent
  ctx.contenedor.innerHTML = `
    <style>
      .da-fondo { position: absolute; inset: 0; overflow: hidden; background: linear-gradient(160deg, #ffc24d, #ff7f50);
                  color: var(--tinta); font: 900 3vh Nunito, sans-serif; }
      /* Los garabatos se mueven despacio (justo lo que mide el dibujo: no se nota el salto) */
      .da-fondo::before { content: ""; position: absolute; inset: 0 -34vh -34vh 0; background: url("data:image/svg+xml,${garabatos}") 0 0 / 34vh; animation: da-pasear 30s linear infinite; }
      @keyframes da-pasear { to { transform: translate(-34vh, -34vh); } }
      .da-fondo [hidden] { display: none !important; }
      .da-caja { position: absolute; inset: 9vh 3vw 4vh; display: flex; align-items: center; justify-content: center; gap: 3.5vw; }

      /* El papel, pegado con celo */
      .da-papel { position: relative; flex: none; padding: 1.2vh; background: #fff; border: .7vh solid var(--tinta);
                  border-radius: 2.5vh; box-shadow: 0 1vh 0 var(--tinta); transform: rotate(-.6deg); }
      .da-papel canvas { display: block; width: min(77vh, 52vw); border-radius: 1.4vh; }
      .da-papel::before, .da-papel::after { content: ""; position: absolute; top: -2vh; width: 13vh; height: 4.4vh; background: #ffe98fd9;
                  border: .35vh solid var(--tinta); border-radius: .6vh; }
      .da-papel::before { left: -4vh; transform: rotate(-35deg); }
      .da-papel::after { right: -4vh; transform: rotate(35deg); }
      .da-pensando { position: absolute; inset: 0; display: grid; place-items: center; font-size: 22vh; animation: da-pensar 1.2s ease-in-out infinite alternate; }
      @keyframes da-pensar { from { transform: rotate(-8deg); } to { transform: rotate(8deg) scale(1.08); } }

      /* A la derecha: el artista, la palabra y los que adivinan */
      .da-lado { flex: 1; min-width: 0; max-width: 74vh; display: flex; flex-direction: column; gap: 2vh; }
      .da-artista { display: flex; align-items: center; gap: 1.6vh; text-align: left; }
      .da-artista img { width: 10vh; height: 10vh; border-radius: 50%; border: .7vh solid; background: #fff; }
      .da-artista b { display: block; font: 4.6vh/1 var(--titulo); }
      .da-pista { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.4vh 2.4vh; padding: 1.6vh; background: #fff;
                  border: .6vh solid var(--tinta); border-radius: 2.2vh; box-shadow: 0 .8vh 0 var(--tinta);
                  --alto: min(5.6vh, calc(52vh / var(--letras)), calc(34vw / var(--letras))); font: var(--alto)/1.1 var(--titulo); }
      .da-pista:empty { visibility: hidden; padding-block: 3vh; }
      .da-parte { display: flex; gap: .12em; }
      .da-letra { min-width: .62em; text-align: center; border-bottom: .1em solid var(--tinta); text-transform: uppercase; }
      .da-resuelto .da-pista { background: var(--sol); animation: da-bote .45s cubic-bezier(.3, 1.7, .5, 1); }
      .da-resuelto .da-letra { border-color: transparent; }
      .da-gente { display: flex; flex-direction: column; gap: 1vh; --alto: min(6.6vh, calc(44vh / var(--cuantos))); }
      .da-persona { display: flex; align-items: center; gap: 1.2vh; min-width: 0; }
      .da-persona img { flex: none; width: var(--alto); height: var(--alto); border-radius: 50%; border: .5vh solid; background: #fff; }
      .da-persona b { flex: none; font: calc(var(--alto) * .46) var(--titulo); }
      .da-dicho { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: .3vh 1.5vh; background: #fff;
                  border: .35vh solid var(--tinta); border-radius: 2vh 2vh 2vh .4vh; font-size: calc(var(--alto) * .4); }
      .da-dicho:empty { display: none; }
      .da-acierto .da-dicho { background: #5fe08a; }
      .da-ido { opacity: .4; }
      .da-nuevo { animation: da-bote .4s cubic-bezier(.3, 1.7, .5, 1); }
      @keyframes da-bote { from { transform: scale(.7); } }
      .da-beben { font: 4.2vh/1.1 var(--titulo); text-align: center; color: #fff; -webkit-text-stroke: .12em var(--tinta); paint-order: stroke fill; text-wrap: balance; }
      .da-beben:empty { display: none; }

      /* Galería del final */
      .da-galeria { position: absolute; inset: 9vh 3vw 3vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2.5vh; }
      .da-galeria h2 { margin: 0; font: min(7vh, 7vw)/1.1 var(--titulo); text-align: center; color: #fff; -webkit-text-stroke: .12em var(--tinta); paint-order: stroke fill; }
      .da-marcos { display: flex; flex-wrap: wrap; justify-content: center; gap: 2vh 2vw; max-width: calc(var(--columnas) * (var(--lado) + 2.6vh + 2vw));
                   --lado: min(calc(76vh / var(--filas) - 12vh), calc(90vw / var(--columnas) - 2.6vh - 2vw)); }
      .da-marco { position: relative; padding: .8vh .8vh 1vh; background: #fff; border: .5vh solid var(--tinta); border-radius: 1.6vh; box-shadow: 0 .7vh 0 var(--tinta);
                  text-align: center; transition: transform .3s, opacity .3s; }
      .da-marco:nth-child(odd) { transform: rotate(-1.2deg); }
      .da-marco:nth-child(even) { transform: rotate(1.2deg); }
      .da-marco canvas { display: block; width: var(--lado); }
      .da-marco b, .da-marco small { display: block; max-width: var(--lado); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .da-marco b { font: 2.6vh/1.2 var(--titulo); }
      .da-marco small { font-size: 2vh; }
      .da-votos { position: absolute; top: -1.6vh; right: -1vh; font-size: 3.4vh; }
      .da-marco.da-peor { background: var(--sol); transform: scale(1.1) rotate(-2deg); z-index: 1; }
      .da-marco.da-apagado { opacity: .55; }

      /* Tele en vertical: el papel arriba y lo demás debajo */
      @media (max-aspect-ratio: 1/1) {
        .da-caja { flex-direction: column; gap: 2.5vh; inset: 12vh 4vw 2vh; }
        .da-galeria { top: 11vh; }
        .da-papel canvas { width: min(80vw, 36vh); }
        .da-lado { flex: none; width: 100%; max-width: none; gap: 1.5vh; }
        .da-artista { justify-content: center; }
        .da-artista img { width: 6vh; height: 6vh; }
        .da-artista b { font-size: 3vh; }
        .da-artista span { font-size: 2vh; }
        .da-pista { --alto: min(4vh, calc(76vw / var(--letras))); }
        .da-gente { display: grid; grid-template-columns: 1fr 1fr; --alto: 4vh; gap: .8vh 3vw; }
        .da-pensando { font-size: 14vh; }
        .da-beben { font-size: 3vh; }
      }
    </style>
    <div class="da-fondo">
      <div class="da-caja">
        <div class="da-papel"><div class="da-pensando">🤔</div></div>
        <div class="da-lado">
          <div class="da-artista"><img alt=""><div><b></b><span></span></div></div>
          <div class="da-pista"></div>
          <div class="da-beben"></div>
          <div class="da-gente"></div>
        </div>
      </div>
      <div class="da-galeria" hidden><h2></h2><div class="da-marcos"></div></div>
    </div>
  `;
  const buscar = (selector) => ctx.contenedor.querySelector(selector);
  el = {
    caja: buscar('.da-caja'), pensando: buscar('.da-pensando'), foto: buscar('.da-artista img'),
    nombre: buscar('.da-artista b'), rotulo: buscar('.da-artista span'), pista: buscar('.da-pista'),
    beben: buscar('.da-beben'), gente: buscar('.da-gente'),
    galeria: buscar('.da-galeria'), tituloGaleria: buscar('.da-galeria h2'), marcos: buscar('.da-marcos'),
  };
  lienzo = crearLienzo({ resolucion: 1000 });
  buscar('.da-papel').prepend(lienzo.canvas);
}

// Los que adivinan, con lo último que han dicho. quien = el que acaba de escribir (da un bote)
function pintarGente(quien = null) {
  if (!el.gente || turno >= turnos.length) return;
  const lista = adivinos();
  el.gente.style.setProperty('--cuantos', Math.max(3, lista.length));
  el.gente.replaceChildren(...lista.map((j) => {
    const fila = document.createElement('div');
    fila.className = 'da-persona';
    const puesto = aciertos.indexOf(j.id);
    fila.classList.toggle('da-acierto', puesto >= 0);
    fila.classList.toggle('da-ido', !conectados.has(j.id));
    fila.classList.toggle('da-nuevo', j.id === quien);
    const foto = document.createElement('img');
    foto.src = j.avatar;
    foto.alt = '';
    foto.style.borderColor = j.color;
    const nombre = document.createElement('b');
    nombre.textContent = j.nombre; // textContent: ¡nunca innerHTML con lo que escriben los jugadores!
    const dicho = document.createElement('span');
    dicho.className = 'da-dicho';
    dicho.textContent = puesto >= 0 ? `✅ ¡${puesto + 1}º!` : fallos[j.id] || '';
    fila.append(foto, nombre, dicho);
    return fila;
  }));
}

function pintarGaleria() {
  // En vertical, menos columnas
  const vertical = window.innerWidth < window.innerHeight;
  const columnas = vertical ? (dibujos.length <= 2 ? 1 : dibujos.length <= 4 ? 2 : 3) : dibujos.length <= 4 ? dibujos.length : Math.ceil(dibujos.length / 2);
  el.marcos.style.setProperty('--columnas', columnas);
  el.marcos.style.setProperty('--filas', Math.ceil(dibujos.length / columnas));
  el.marcos.replaceChildren(...dibujos.map((d) => {
    const marco = document.createElement('div');
    marco.className = 'da-marco';
    const copia = crearLienzo({ resolucion: 500 });
    copia.cargar(d.trazos);
    const titulo = document.createElement('b');
    titulo.textContent = d.palabra;
    const autor = document.createElement('small');
    autor.textContent = `de ${d.artista.nombre}`;
    const suyos = document.createElement('div');
    suyos.className = 'da-votos';
    marco.append(copia.canvas, titulo, autor, suyos);
    return marco;
  }));
}

// "Ana", "Ana y Biel", "Ana, Biel y Carla"
function unirNombres(nombres) {
  if (nombres.length <= 1) return nombres.join('');
  return nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1];
}

// Desordena una lista (algoritmo de Fisher-Yates)
function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
