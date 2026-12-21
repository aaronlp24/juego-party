import { clasica, crearMazo, progresivas } from './formatos.js';
import { crearPista } from './pista.js';
import { imagenDe, prepararImagenes } from './imagenes.js';
import { estaSilenciado } from '../../tele/sonido.js';
import { preguntas } from './preguntas.js';

const colores = ['#d33860', '#2865cd', '#a75808', '#087e72', '#6d3fc4']; // el 5.º solo en la votación de temas
const letras = 'ABCDE';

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
  instrucciones: 'Vota un tema y responde 5 preguntas desde el móvil. ¡Hasta 20 puntos por acierto!',
  jugadores: { min: 1, max: 8 },
  equipos: 'si',
  editor: { enlace: '/editor-quiz/', texto: '✏️ Editar preguntas' },

  async empezar(jugadores, ctx) {
    this.banco = await cargarBanco();
    this.ctx = ctx;
    this.jugadoresActivos = jugadores;
    this.marcador = Object.fromEntries(jugadores.map(j => [j.id, 0]));
    this.fin = false;
    this.numero = 0;
    this.ficha = null;
    this.pintar = null;
    this.temas = Object.keys(preguntas);

    // Solo se inserta la estructura fija. Los textos se rellenan por separado.
    ctx.contenedor.innerHTML = `
      <style>
        .quiz {height:100%; display:grid; align-content:center; justify-items:center;
          gap:2vh; padding-top:5vh; text-align:center; color:white; background:radial-gradient(ellipse at top,#49278a,#111330 85%)}
        .quiz h2 {max-width:90vw; margin:0; font-size:min(5.7vh,5vw); line-height:1.15; text-wrap:balance}
        .quiz h2 strong {color:#ffdc69; font-weight:900; text-shadow:0 .12em .5em #ffb00030}
        .quiz section {width:86vw; display:grid; grid-template-columns:1fr 1fr; gap:2vh}
        .quiz article {display:flex; align-items:center; gap:2vh; padding:2vh; min-height:12vh;
          font-size:min(4vh,3vw); font-weight:900; border-radius:2.5vh; text-align:left;
          box-shadow:inset 0 -0.7vh #0003; transition:opacity .2s}
        .quiz b {background:#0004; padding:1vh 1.6vh; border-radius:1.4vh}
        .quiz footer {font-size:min(3.3vh,3vw); font-weight:800; color:#ffe78c}
        .quiz .correcta {outline:.6vh solid #92ffbf}
        .quiz article:last-child:nth-child(odd) {grid-column:1 / -1; justify-self:center; width:calc(50% - 1vh)}
      .quiz aside {font-size:min(11vh,10vw); line-height:1.4}
        .quiz aside:empty {display:none}
        .quiz canvas {display:block; width:min(48vh,80vw); background:#eeeaff; border-radius:2vh}
        .quiz .foto-pregunta {display:block; height:min(34vh,60vw); width:auto; max-width:min(80vw,70vh); object-fit:contain; border-radius:2vh; box-shadow:0 1vh 3vh #0007}
        .quiz section:empty {display:none}
        .quiz:has(:is(canvas,.foto-pregunta)) h2 {font-size:min(4.5vh,4.6vw)}
        .quiz:has(:is(canvas,.foto-pregunta)) article {min-height:10vh; padding:1vh 2vh; font-size:min(3.5vh,3vw)}
        /* Pantalla en vertical (tablet o móvil): respuestas una debajo de otra y letra más grande */
        @media (max-aspect-ratio: 4/5) {
          .quiz {padding:9vh 4vw 3vh; gap:1.6vh}
          .quiz h2, .quiz:has(:is(canvas,.foto-pregunta)) h2 {font-size:min(3.4vh,6vw)}
          .quiz section {width:92vw; grid-template-columns:1fr; gap:1.2vh}
          .quiz article, .quiz:has(:is(canvas,.foto-pregunta)) article {min-height:6.5vh; padding:1vh 2vh; font-size:min(2.8vh,5vw)}
          .quiz footer {font-size:min(2.4vh,4.4vw)}
          .quiz canvas {width:min(80vw,40vh)}
          .quiz .foto-pregunta {height:min(30vh,70vw)}
        }
      </style>
      <div class="quiz"><h2></h2><aside></aside><section></section><footer></footer></div>`;
    this.panel = ctx.contenedor.querySelector('.quiz');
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
    this.mostrar('¿Qué tema jugamos?', this.temas, 10);
  },

  mostrar(titulo, opciones, segundos) {
    this.respuestas = new Map();
    this.premios = new Map();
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
    const rejilla = this.panel.querySelector('section');
    rejilla.replaceChildren();
    opciones.forEach((texto, i) => {
      const tarjeta = document.createElement('article');
      tarjeta.style.background = colores[i];
      const letra = document.createElement('b');
      letra.textContent = letras[i];
      tarjeta.append(letra, texto);
      rejilla.append(tarjeta);
    });
    this.estado = this.panel.querySelector('footer');
    this.reloj = this.ctx.cuentaAtras(segundos, () => this.cerrar());
    this.actualizarContador();
    this.ctx.mandarPantalla('todos', {
      tipo: 'botones', titulo: mensaje,
      opciones: opciones.map((texto, i) => ({ texto: votacion ? texto : letras[i], color: colores[i] })),
    });
  },

  valor() {
    if (!progresivas.includes(this.ficha?.tipo)) return 20;
    const restante = this.reloj.restante();
    return restante > 10 ? 20 : restante > 5 ? 15 : 10;
  },

  actualizarContador() {
    this.valorVisible = this.valor();
    this.estado.textContent = `${this.numero ? 'Respuestas' : 'Votos'} · ${this.respuestas.size} de ${this.jugadoresActivos.length}` +
      (this.numero ? '   •   +' + this.valorVisible + ' puntos' : '');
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
    this.premios.set(id, this.valor());
    this.actualizarContador();
    this.ctx.mandarPantalla(id, { tipo: 'espera', emoji: '✅', texto: this.numero ? 'Respuesta ' + letras[i] : this.temas[i] });
    if (this.respuestas.size === this.jugadoresActivos.length) this.cerrar();
  },

  cerrar() {
    this.abierta = false;
    this.reloj.parar();
    if (this.numero === 0) {
      // Si hay empate (incluso sin votos), sorteamos entre los más votados.
      const votos = this.temas.map(() => 0);
      for (const i of this.respuestas.values()) votos[i]++;
      this.tema = mezclar(this.temas.filter((_, i) => votos[i] === Math.max(...votos)))[0];
      this.mazo = crearMazo(this.banco[this.tema], this.tema, mezclar, !estaSilenciado() && !!window.Howl);
      // Mientras sale el tema elegido, buscamos ya las imágenes de las 5 preguntas
      prepararImagenes(this.mazo, this.tema);
      this.estado.textContent = '¡Jugamos a ' + this.tema + '!';
      this.ctx.mandarPantalla('todos', { tipo: 'espera', texto: this.tema });
      this.ctx.esperar(1800, () => this.siguiente());
      return;
    }

    this.pintar?.(1);
    if (this.ficha.tipo === 'Memoria') this.panel.querySelector('aside').textContent = this.ficha.pista;
    const tarjetas = this.panel.querySelectorAll('article');
    tarjetas.forEach((tarjeta, i) => {
      if (i === this.correcta) tarjeta.classList.add('correcta');
      else tarjeta.style.opacity = '0.32';
    });
    let aciertos = 0;
    for (const { id } of this.jugadoresActivos) {
      const acierto = this.respuestas.get(id) === this.correcta;
      if (acierto) {
        this.marcador[id] += this.premios.get(id);
        aciertos++;
      }
      this.ctx.mandarPantalla(id, {
        tipo: 'espera', emoji: acierto ? '🎉' : '💡',
        texto: acierto ? '¡Bien! +' + this.premios.get(id) : 'Correcta: ' + this.solucion,
      });
    }
    this.estado.textContent = `Correcta · ${letras[this.correcta]} · ${aciertos} de ${this.jugadoresActivos.length} aciertos`;
    if (aciertos) this.ctx.sonido('puntos');
    this.ctx.esperar(3200, () => {
      if (this.numero === 5) this.fin = true;
      else this.siguiente();
    });
  },

  async siguiente() {
    this.numero++;
    this.ficha = this.mazo.pop();
    const ficha = this.ficha;
    const pista = this.panel.querySelector('aside');
    pista.replaceChildren();
    this.panel.querySelector('section').replaceChildren();
    this.estado.textContent = '';
    this.panel.querySelector('h2').textContent = '';
    // Imagen automática del título entre ** (ver imagenes.js). Si no hay, sale sin imagen.
    if (!ficha.imagen) {
      const url = await imagenDe(ficha, ficha.tema || this.tema);
      if (!this.panel || this.ficha !== ficha) return;   // el minijuego ha acabado mientras buscábamos
      if (url) Object.assign(ficha, { imagen: url, imagenAuto: true });
    }
    this.pintar = crearPista(pista, ficha, mezclar, (ok = true) => {
      if (!ok) {
        // Si falla una imagen automática, la pregunta sigue igual (sin imagen)
        if (!ficha.imagenAuto && (ficha.tipo !== 'Clásica' || ficha.id === 'foto-torre')) this.ficha = clasica(preguntas[ficha.tema || this.tema][1]);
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
    this.mostrar(titulo, mezcla, opciones.length === 2 ? 8 : 15);
    const ficha = this.ficha;
    if (ficha.tipo === 'Audio') {
      for (const inicio of [500, 5500, 10500]) {
        for (let i = 0; i < ficha.patron.length; i++) {
          this.ctx.esperar(inicio + i * 520, () => {
            if (this.abierta && this.ficha === ficha) this.ctx.sonido('tic', {
              velocidad: ficha.patron[i] === '↑' ? 1.5 : 0.65,
            });
          });
        }
      }
    }
  },

  actualizar() {
    if (!this.abierta || !progresivas.includes(this.ficha?.tipo)) return;
    this.pintar(1 - this.reloj.restante() / 15);
    if (this.valorVisible !== this.valor()) this.actualizarContador();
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
