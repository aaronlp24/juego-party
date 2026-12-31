import { clasica, crearMazo } from './formatos.js';
import { crearPista } from './pista.js';
import { imagenDe, prepararImagenes } from './imagenes.js';
import { preguntas } from './preguntas.js';
import { ponerFondo, aparecer } from '../../comun/fondo-juego.js';
import { sacarSinRepetir } from '../../comun/sin-repetir.js';

const colores = ['#d33860', '#2865cd', '#a75808', '#087e72', '#6d3fc4']; // el 5.º solo en la votación de temas
const letras = 'ABCDE';

const PUNTOS = 20;                                    // por acierto en las preguntas normales
const PUNTOS_ORDEN = [20, 17, 14, 12, 10, 8, 6, 5];   // pixelada: el 1.º que acierta, el 2.º, el 3.º…
const SEGUNDOS_PIXELADA = 20;                         // lo que tarda la imagen en verse bien
const MEDALLAS = ['🥇', '🥈', '🥉'];

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Lee una lista de preguntas en JSON. Si falla o no existe, da una lista vacía.
async function leerJson(url) {
  try {
    const respuesta = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    return respuesta.ok ? await respuesta.json() : [];
  } catch { return []; }
}

// Preguntas = las de preguntas.js + las de personalizadas.json (vienen con el proyecto)
// + las del editor, que el servidor guarda en /datos/quiz.json (fuera de git).
// Si una pregunta se ha editado, la versión editada sustituye a la original.
export async function cargarBanco() {
  const banco = structuredClone(preguntas);
  const [delProyecto, editadas] = await Promise.all([
    leerJson(new URL('./personalizadas.json', import.meta.url)),
    leerJson('/datos/quiz.json'),
  ]);
  for (const ficha of [...delProyecto, ...editadas]) {
    if (!Object.hasOwn(banco, ficha.tema) || !Array.isArray(ficha.datos) || ficha.datos.length !== 5) continue;
    const lista = banco[ficha.tema];
    // Las originales se reconocen por su posición ("Anime-3"); las nuevas, por su id
    const indice = lista.findIndex((otra, i) => (otra.id && otra.id === ficha.id) || ficha.id === ficha.tema + '-' + i);
    if (indice < 0) lista.push(ficha);
    else lista[indice] = ficha;
  }
  return banco;
}

export default {
  nombre: 'Quiz Party',
  autor: 'Aaron',
  tematicas: Object.keys(preguntas),   // salen en ⚙️ Configurar → ❓ Quiz
  instrucciones: 'Responde 5 preguntas desde el móvil: 20 puntos por acierto. Y si sale una imagen pixelada, ¡gana más el más rápido!',
  jugadores: { min: 1, max: 8 },
  equipos: 'si',
  editor: { enlace: '/editor-quiz/', texto: '✏️ Editar preguntas' },

  async empezar(jugadores, ctx) {
    this.banco = await cargarBanco();
    this.ctx = ctx;
    this.jugadoresActivos = jugadores;
    this.conectados = new Set(jugadores.map(j => j.id));
    this.marcador = Object.fromEntries(jugadores.map(j => [j.id, 0]));
    this.fin = false;
    this.numero = 0;
    this.ficha = null;
    this.pintar = null;
    // Las temáticas marcadas en ⚙️ Configurar
    this.temas = ctx.tematicas?.length ? ctx.tematicas : this.tematicas;

    // Solo se inserta la estructura fija. Los textos se rellenan por separado.
    ctx.contenedor.innerHTML = `
      <style>
        /* Plató de concurso: fondo morado con focos, pero con las letras, bordes y relieve del juego */
        .quiz {position:relative; isolation:isolate; height:100%; display:grid; align-content:center; justify-items:center;
          gap:2.4vh; padding-top:5vh; text-align:center; color:white;
          background:
            radial-gradient(ellipse 60% 45% at 50% 0, #8f5cf066, transparent 70%),
            repeating-conic-gradient(from -90deg at 50% -15%, #ffffff0d 0 5deg, transparent 5deg 12deg),
            radial-gradient(ellipse at top, #4a2690, #160f3a 80%)}
        /* La pregunta: como los títulos del juego (Lilita One, blanca con borde azul oscuro) */
        .quiz h2 {max-width:90vw; margin:0; font:400 min(6.2vh,5.4vw)/1.15 var(--titulo); text-wrap:balance;
          -webkit-text-stroke:.14em var(--tinta); paint-order:stroke fill; text-shadow:0 .09em 0 var(--tinta)}
        .quiz h2 strong {color:var(--sol); font-weight:400}
        .quiz section {width:86vw; display:grid; grid-template-columns:1fr 1fr; gap:2.4vh 2vw}
        /* Respuestas: tarjetas del juego (borde gordo y relieve abajo), cada una de su color */
        .quiz article {display:flex; align-items:center; gap:2vh; padding:1.8vh 2.4vh; min-height:12vh;
          font-size:min(4vh,3vw); font-weight:900; border-radius:2.6vh; text-align:left;
          border:var(--borde); box-shadow:inset 0 -.8vh #0003, inset 0 .5vh #ffffff30, 0 .9vh 0 var(--tinta);
          text-shadow:0 .3vh 0 #0004; transition:opacity .25s, transform .25s}
        /* La letra, en un círculo blanco */
        .quiz b {flex:none; display:grid; place-items:center; width:1.75em; aspect-ratio:1; border-radius:50%;
          font:400 1.05em var(--titulo); color:var(--tinta); text-shadow:none; background:#fff;
          border:.35vh solid var(--tinta); box-shadow:0 .4vh 0 var(--tinta)}
        /* Contador de respuestas: una pastilla amarilla */
        .quiz footer {padding:.8vh 2.4vh; font:400 min(3.1vh,2.8vw) var(--titulo); color:var(--tinta);
          background:var(--sol); border:var(--borde); border-radius:99vh; box-shadow:0 .6vh 0 var(--tinta)}
        .quiz footer:empty {display:none}
        .quiz .correcta {animation:quiz-acierto .9s ease-in-out infinite alternate; transform:scale(1.04); outline:.7vh solid #92ffbf; outline-offset:.5vh;
          box-shadow:inset 0 -.8vh #0003, 0 .9vh 0 var(--tinta), 0 0 5vh #92ffbf99}
        @keyframes quiz-acierto {to {transform:scale(1.08)}}
        .quiz aside {font-size:min(11vh,10vw); line-height:1.4; filter:drop-shadow(0 .8vh 0 #0006)}
        .quiz aside:empty {display:none}
        .quiz canvas {display:block; width:min(48vh,80vw); background:#eeeaff; border-radius:2vh;
          border:var(--borde); box-shadow:0 .9vh 0 var(--tinta)}
        .quiz .foto-pregunta {display:block; height:min(34vh,60vw); width:auto; max-width:min(80vw,70vh); object-fit:contain;
          border-radius:2vh; border:var(--borde); box-shadow:0 .9vh 0 var(--tinta), 0 2vh 4vh #0007}
        /* La imagen pixelada es la protagonista: más grande */
        .quiz .imagen-pixelada {width:auto; height:min(40vh,60vw); max-width:80vw; object-fit:contain; background:none}
        .quiz section:empty {display:none}
        /* El 5.º tema de la votación, centrado debajo */
        .quiz article:last-child:nth-child(odd) {grid-column:1 / -1; justify-self:center; width:calc(50% - 1vw)}
        .quiz:has(:is(canvas,.foto-pregunta)) h2 {font-size:min(4.8vh,4.6vw)}
        .quiz:has(:is(canvas,.foto-pregunta)) article {min-height:10vh; padding:1vh 2vh; font-size:min(3.5vh,3vw)}
        /* Pantalla en vertical (tablet o móvil): respuestas una debajo de otra y letra más grande */
        @media (max-aspect-ratio: 4/5) {
          .quiz {padding:13vh 4vw 3vh; gap:1.6vh}  /* arriba, sitio para la barra de mensajes (en vertical ocupa 2 líneas) */
          .quiz h2, .quiz:has(:is(canvas,.foto-pregunta)) h2 {font-size:min(3.6vh,6.4vw)}
          .quiz section {width:92vw; grid-template-columns:1fr; gap:1.4vh}
          .quiz article, .quiz:has(:is(canvas,.foto-pregunta)) article {min-height:6.5vh; padding:1vh 2vh; font-size:min(2.8vh,5vw)}
          .quiz article:last-child:nth-child(odd) {width:auto; justify-self:stretch}
          .quiz footer {font-size:min(2.4vh,4.4vw)}
          .quiz canvas {width:min(80vw,40vh)}
          .quiz .foto-pregunta {height:min(30vh,70vw)}
          .quiz .imagen-pixelada {width:auto; height:min(34vh,80vw)}
        }
      </style>
      <div class="quiz"><h2></h2><aside data-emojis></aside><section></section><footer></footer></div>`;
    this.panel = ctx.contenedor.querySelector('.quiz');
    ponerFondo(this.panel, { dibujos: ['pregunta', 'bombilla', 'estrella'] }); // sin colores: el quiz ya tiene su plató
    // La URL /tele?quiz=fotos permite probar las pistas del editor sin cambiar la partida normal.
    const fotos = [...this.banco.Anime, ...this.banco.Películas].filter(f => f.imagen);
    this.preparandoFotos = new URLSearchParams(window.location?.search).get('quiz') === 'fotos' && fotos.length >= 5;
    if (this.preparandoFotos) {
      this.tema = 'Cine y anime';
      this.mazo = mezclar(fotos).slice(0, 5).map(f => ({ ...f, tipo: 'Imagen' }));
      this.abierta = false;
      this.panel.querySelector('h2').textContent = 'Cine y anime · 5 fotos';
      this.estado = this.panel.querySelector('footer');
      this.estado.textContent = 'Pulsa «Empezar» en el mando cuando estés listo';
      ctx.mandarPantalla('todos', { tipo: 'botones', titulo: 'Cine y anime · 5 fotos', opciones: ['Empezar'] });
      return;
    }
    // Los jugadores votan solo si está activado en ⚙️ Configurar. Si no, al azar.
    if (ctx.votarTematica && this.temas.length > 1) this.mostrar('¿Qué tema jugamos?', this.temas, 10);
    else this.elegirTema(sacarSinRepetir(this.temas)[0]); // si sale otro Quiz en la partida, otro tema
  },

  mostrar(titulo, opciones, segundos) {
    this.respuestas = new Map();
    this.totalOpciones = opciones.length;
    this.abierta = true;
    const votacion = this.numero === 0;
    const mensaje = votacion ? 'Vota un tema' : `${this.tema} · ${this.numero}/5`;
    this.ctx.mensaje(votacion ? mensaje : mensaje + " · " + this.ficha.tipo);
    // Los títulos entre ** se resaltan sin interpretar HTML del editor.
    const enunciado = this.panel.querySelector('h2');
    enunciado.replaceChildren();
    titulo.split(/\*\*([^*]+)\*\*/).forEach((parte, i) => {
      if (i % 2 === 0) return enunciado.append(parte);
      const obra = document.createElement('strong');
      obra.textContent = parte;
      enunciado.append(obra);
    });
    aparecer(enunciado);
    const rejilla = this.panel.querySelector('section');
    rejilla.replaceChildren();
    opciones.forEach((texto, i) => {
      const tarjeta = document.createElement('article');
      tarjeta.style.background = colores[i];
      const letra = document.createElement('b');
      letra.textContent = letras[i];
      tarjeta.append(letra, texto);
      rejilla.append(tarjeta);
      aparecer(tarjeta, { retraso: 200 + i * 90 });
    });
    this.estado = this.panel.querySelector('footer');
    this.reloj = this.ctx.cuentaAtras(segundos, () => this.cerrar());
    this.actualizarContador();
    this.ctx.mandarPantalla('todos', {
      tipo: 'botones', titulo: mensaje,
      opciones: opciones.map((texto, i) => ({ texto: votacion ? texto : letras[i], color: colores[i] })),
    });
  },

  actualizarContador() {
    const premio = this.ficha?.tipo === 'Pixelada' ? '⚡ ¡El más rápido gana más!' : '+' + PUNTOS + ' puntos';
    this.estado.textContent = `${this.numero ? 'Respuestas' : 'Votos'} · ${this.respuestas.size} de ${new Set([...this.conectados, ...this.respuestas.keys()]).size}` +
      (this.numero ? '   •   ' + premio : '');
  },

  // Puntos de cada jugador que ha acertado: { id: puntos }, en el orden en que han respondido.
  // En las pixeladas cuenta la rapidez: solo se mira el orden entre los que aciertan.
  repartirPuntos() {
    const acertantes = [...this.respuestas].filter(([, i]) => i === this.correcta).map(([id]) => id);
    const porOrden = this.ficha.tipo === 'Pixelada';
    return new Map(acertantes.map((id, puesto) => [id, porOrden ? PUNTOS_ORDEN[puesto] ?? PUNTOS_ORDEN.at(-1) : PUNTOS]));
  },

  alRecibirInput(id, datos) {
    if (this.preparandoFotos) {
      if (Object.hasOwn(this.marcador, id) && datos?.accion === 'boton' && datos.indice === 0) {
        this.preparandoFotos = false;
        this.siguiente();
      }
      return;
    }
    if (!this.abierta || !this.reloj.restante() || datos?.accion !== 'boton') return;
    if (!Object.hasOwn(this.marcador, id) || this.respuestas.has(id)) return;
    const i = datos.indice;
    if (!Number.isInteger(i) || i < 0 || i >= this.totalOpciones) return;
    this.respuestas.set(id, i);
    this.actualizarContador();
    this.ctx.mandarPantalla(id, { tipo: 'espera', emoji: '✅', texto: this.numero ? 'Respuesta ' + letras[i] : this.temas[i] });
    this.mirarSiEstanTodos();
  },

  // Si ya han contestado todos los que están conectados, no hace falta esperar más
  mirarSiEstanTodos() {
    if (this.abierta && this.respuestas.size && [...this.conectados].every((id) => this.respuestas.has(id))) this.cerrar();
  },
  alDesconectarseJugador(id) {
    this.conectados.delete(id);
    if (this.abierta) this.actualizarContador();
    this.mirarSiEstanTodos();
  },
  // Al volver, el servidor ya le enseña otra vez la pregunta
  alVolverJugador(id) {
    this.conectados.add(id);
    if (this.abierta) this.actualizarContador();
  },

  // Ya sabemos el tema: se prepara el mazo, se enseña un momento y empieza la primera pregunta.
  elegirTema(tema) {
    this.tema = tema;
    this.abierta = false;
    this.mazo = crearMazo(this.banco[tema], tema, mezclar);
    // Mientras sale el tema, buscamos ya las imágenes de las 5 preguntas
    prepararImagenes(this.mazo.filter(f => !f.temaImagen), tema);
    for (const f of this.mazo) if (f.temaImagen) prepararImagenes([f], f.temaImagen);
    this.panel.querySelector('section').replaceChildren();
    this.estado = this.panel.querySelector('footer');
    this.estado.textContent = '';
    this.panel.querySelector('h2').textContent = '¡Toca ' + tema + '!';
    this.ctx.mensaje('Quiz Party');
    this.ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '❓', texto: '¡Toca ' + tema + '!' });
    this.ctx.esperar(2300, () => this.siguiente());
  },

  cerrar() {
    this.abierta = false;
    this.reloj.parar();
    if (this.numero === 0) {
      // Si hay empate (incluso sin votos), sorteamos entre los más votados.
      const votos = this.temas.map(() => 0);
      for (const i of this.respuestas.values()) votos[i]++;
      this.elegirTema(mezclar(this.temas.filter((_, i) => votos[i] === Math.max(...votos)))[0]);
      return;
    }
    this.pintar?.(1);
    if (this.ficha.tipo === 'Memoria') this.panel.querySelector('aside').textContent = this.ficha.pista;
    const tarjetas = this.panel.querySelectorAll('article');
    tarjetas.forEach((tarjeta, i) => {
      if (i === this.correcta) tarjeta.classList.add('correcta');
      else tarjeta.style.opacity = '0.32';
    });
    const premios = this.repartirPuntos();
    const aciertos = premios.size;
    const puestos = [...premios.keys()];
    const pixelada = this.ficha.tipo === 'Pixelada';
    for (const { id } of this.jugadoresActivos) {
      const premio = premios.get(id);
      if (premio) this.marcador[id] += premio;
      const puesto = pixelada ? ` ${puestos.indexOf(id) + 1}.º en acertar` : '';
      this.ctx.mandarPantalla(id, {
        tipo: 'espera', emoji: premio ? (pixelada && MEDALLAS[puestos.indexOf(id)]) || '🎉' : '💡',
        texto: premio ? '¡Bien!' + puesto + ' +' + premio : 'Correcta: ' + this.solucion,
      });
    }
    if (pixelada && aciertos) {
      // Los tres más rápidos, con sus puntos (textContent: los nombres los escriben los jugadores)
      const nombre = (id) => this.jugadoresActivos.find(j => j.id === id).nombre;
      this.estado.textContent = puestos.slice(0, 3).map((id, i) => `${MEDALLAS[i]} ${nombre(id)} +${premios.get(id)}`).join('   ');
    } else {
      this.estado.textContent = `Correcta · ${letras[this.correcta]} · ${aciertos} de ${this.jugadoresActivos.length} aciertos`;
    }
    if (aciertos) this.ctx.sonido('puntos');
    this.ctx.esperar(3200, () => {
      if (this.numero === 5) this.fin = true;
      else this.siguiente();
    });
  },

  async siguiente() {
    this.numero++;
    this.ficha = this.mazo.pop();
    let ficha = this.ficha;
    const pista = this.panel.querySelector('aside');
    pista.replaceChildren();
    this.panel.querySelector('section').replaceChildren();
    this.estado.textContent = '';
    this.panel.querySelector('h2').textContent = '';
    // Imagen automática del título entre ** (ver imagenes.js). Si no hay, sale sin imagen.
    if (!ficha.imagen) {
      const url = await imagenDe(ficha, ficha.temaImagen || ficha.tema || this.tema);
      if (!this.panel || this.ficha !== ficha) return;   // el minijuego ha acabado mientras buscábamos
      if (url) Object.assign(ficha, { imagen: url, imagenAuto: true });
    }
    // Sin imagen no hay nada que adivinar: sale la pregunta de reserva
    if (ficha.tipo === 'Pixelada' && !ficha.imagen) ficha = this.ficha = ficha.reserva;
    this.pintar = crearPista(pista, ficha, (ok = true) => {
      if (!ok) {
        // Si falla una imagen automática, la pregunta sigue igual (sin imagen)
        if (ficha.tipo === 'Pixelada') { this.ficha = ficha.reserva; this.pintar = null; }
        else if (!ficha.imagenAuto && (ficha.tipo !== 'Clásica' || ficha.id === 'foto-torre')) this.ficha = clasica(preguntas[ficha.tema || this.tema][1]);
        pista.replaceChildren();
      }
      if (ficha.tipo === 'Memoria') {
        this.ctx.mensaje('Memoria');
        this.panel.querySelector('h2').textContent = 'Recuerda el orden';
        this.ctx.mandarPantalla('todos', { tipo: 'espera', texto: '¡Fíjate en la tele!' });
        this.reloj = this.ctx.cuentaAtras(4, () => {
          pista.replaceChildren();
          this.preguntar();
        });
      } else {
        this.preguntar();
      }
    });
  },

  preguntar() {
    const [titulo, ...opciones] = this.ficha.datos;
    this.solucion = opciones[0];
    const mezcla = mezclar(opciones);
    this.correcta = mezcla.indexOf(this.solucion);
    const segundos = this.ficha.tipo === 'Pixelada' ? SEGUNDOS_PIXELADA : opciones.length === 2 ? 8 : 15;
    this.mostrar(titulo, mezcla, segundos);
  },

  actualizar() {
    // La imagen pixelada se va aclarando mientras corre el tiempo
    if (this.abierta && this.ficha?.tipo === 'Pixelada') this.pintar(1 - this.reloj.restante() / SEGUNDOS_PIXELADA);
  },
  haTerminado() { return this.fin; },
  puntos() { return this.marcador; },
  limpiar() {
    this.reloj?.parar();
    this.abierta = false;
    this.pintar = null;
    this.ctx = this.panel = this.estado = null;
  },
};
