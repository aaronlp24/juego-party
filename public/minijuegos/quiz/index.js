import { preguntas } from './preguntas.js';

const colores = ['#d33860', '#2865cd', '#a75808', '#087e72'];
const letras = 'ABCD';

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export default {
  nombre: 'Quiz Party',
  autor: 'Aaron',
  instrucciones: 'Vota un tema y responde 5 preguntas desde el móvil. ¡20 puntos por acierto!',
  jugadores: { min: 1, max: 8 },
  equipos: 'si',

  empezar(jugadores, ctx) {
    this.ctx = ctx;
    this.jugadoresActivos = jugadores;
    this.marcador = Object.fromEntries(jugadores.map(j => [j.id, 0]));
    this.fin = false;
    this.numero = 0;
    this.temas = Object.keys(preguntas);

    // Solo se inserta la estructura fija. Los textos se rellenan por separado.
    ctx.contenedor.innerHTML = `
      <style>
        .quiz {height:100%; display:grid; align-content:center; justify-items:center;
          gap:4vh; text-align:center; color:white; background:radial-gradient(ellipse at top,#49278a,#111330 85%)}
        .quiz h2 {max-width:90vw; margin:0; font-size:min(5.7vh,5vw); line-height:1.15; text-wrap:balance}
        .quiz section {width:86vw; display:grid; grid-template-columns:1fr 1fr; gap:2vh}
        .quiz article {display:flex; align-items:center; gap:2vh; padding:2vh; min-height:12vh;
          font-size:min(4vh,3vw); font-weight:900; border-radius:2.5vh; text-align:left;
          box-shadow:inset 0 -0.7vh #0003; transition:opacity .2s}
        .quiz b {background:#0004; padding:1vh 1.6vh; border-radius:1.4vh}
        .quiz footer {font-size:min(3.3vh,3vw); font-weight:800; color:#ffe78c}
        .quiz .correcta {outline:.6vh solid #92ffbf}
      </style>
      <div class="quiz"><h2></h2><section></section><footer></footer></div>`;
    this.panel = ctx.contenedor.querySelector('.quiz');
    this.mostrar('¿Qué tema jugamos?', this.temas, 10);
  },

  mostrar(titulo, opciones, segundos) {
    this.respuestas = new Map();
    this.abierta = true;
    const votacion = this.numero === 0;
    const mensaje = votacion ? 'Vota un tema' : `${this.tema} · ${this.numero}/5`;
    this.ctx.mensaje(mensaje);
    this.panel.querySelector('h2').textContent = titulo;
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
    this.actualizarContador();
    this.reloj = this.ctx.cuentaAtras(segundos, () => this.cerrar());
    this.ctx.mandarPantalla('todos', {
      tipo: 'botones', titulo: mensaje,
      opciones: opciones.map((texto, i) => ({ texto: votacion ? texto : letras[i], color: colores[i] })),
    });
  },

  actualizarContador() {
    this.estado.textContent = `${this.numero ? 'Respuestas' : 'Votos'} · ${this.respuestas.size} de ${this.jugadoresActivos.length}`;
  },

  alRecibirInput(id, datos) {
    if (!this.abierta || !this.reloj.restante() || datos?.accion !== 'boton') return;
    if (!Object.hasOwn(this.marcador, id) || this.respuestas.has(id)) return;
    const i = datos.indice;
    if (!Number.isInteger(i) || i < 0 || i > 3) return;
    this.respuestas.set(id, i);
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
      this.mazo = mezclar(preguntas[this.tema]);
      this.estado.textContent = '¡Jugamos a ' + this.tema + '!';
      this.ctx.mandarPantalla('todos', { tipo: 'espera', texto: this.tema });
      this.ctx.esperar(1800, () => this.siguiente());
      return;
    }

    const tarjetas = this.panel.querySelectorAll('article');
    tarjetas.forEach((tarjeta, i) => {
      if (i === this.correcta) tarjeta.classList.add('correcta');
      else tarjeta.style.opacity = '0.32';
    });
    let aciertos = 0;
    for (const { id } of this.jugadoresActivos) {
      const acierto = this.respuestas.get(id) === this.correcta;
      if (acierto) {
        this.marcador[id] += 20;
        aciertos++;
      }
      this.ctx.mandarPantalla(id, {
        tipo: 'espera', emoji: acierto ? '🎉' : '💡',
        texto: acierto ? '¡Bien! +20' : 'Correcta: ' + this.solucion,
      });
    }
    this.estado.textContent = `Correcta · ${letras[this.correcta]} · ${aciertos} de ${this.jugadoresActivos.length} han acertado`;
    if (aciertos) this.ctx.sonido('puntos');
    this.ctx.esperar(3200, () => {
      if (this.numero === 5) this.fin = true;
      else this.siguiente();
    });
  },

  siguiente() {
    this.numero++;
    const [titulo, ...opciones] = this.mazo.pop();
    this.solucion = opciones[0];
    const mezcla = mezclar(opciones);
    this.correcta = mezcla.indexOf(this.solucion);
    this.mostrar(titulo, mezcla, 15);
  },

  actualizar() {},
  haTerminado() { return this.fin; },
  puntos() { return this.marcador; },
  limpiar() {
    this.reloj?.parar();
    this.abierta = false;
    this.ctx = this.panel = this.estado = null;
  },
};
