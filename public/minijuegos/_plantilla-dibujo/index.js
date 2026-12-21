// =============================================================
//  PLANTILLA DIBUJO  (cómo usar el mando "dibujo")
//
//  CÓMO USARLA: igual que la _plantilla-2d (cópiala, cámbiale el
//  nombre a la carpeta y añádela a public/minijuegos/lista.js).
//
//  QUÉ HACE ESTE EJEMPLO (es solo un ejemplo, mínimo a propósito):
//    - Cada móvil enseña un lienzo para dibujar con el dedo.
//    - La tele enseña EN DIRECTO lo que dibuja cada uno.
//    - Cuando todos pulsan "¡Listo!" (o se acaba el tiempo), termina.
//      Quien ha dibujado algo gana 100 puntos.
//
//  LO IMPORTANTE:
//    1. Al móvil le mandamos  { tipo: 'dibujo', enVivo: true }
//       (con enVivo: false solo llega el dibujo entero al pulsar el botón).
//    2. En la tele creamos un lienzo por jugador con crearLienzo()
//       de /comun/dibujo.js…
//    3. …y en alRecibirInput le damos lo que llega: lienzo.recibir(datos).
//       Él solo se encarga de pintar, deshacer y borrar.
//    4. Cuando el jugador pulsa el botón llega { accion: 'dibujo', trazos }.
//       Si quieres guardar el dibujo para enseñarlo luego: lienzo.trazos
//       (o lienzo.aImagen() para tenerlo como imagen).
// =============================================================
import { crearLienzo } from '/comun/dibujo.js';

const SEGUNDOS = 60;

// Estado (se reinicia en empezar, ver la _plantilla-2d)
let ctx = null;
let jugadores = [];
let lienzos = {};      // { j1: lienzo, j2: lienzo, … }
let tarjetas = {};     // { j1: <div>, … } la tarjeta de cada uno en la tele
let listos = new Set();// quién ha pulsado "¡Listo!"
let terminando = false;
let terminado = false;
let cuenta = null;

export default {
  nombre: 'Plantilla Dibujo',
  autor: 'El equipo',
  instrucciones: 'Dibuja con el dedo en tu móvil. ¡La tele lo enseña en directo!',
  jugadores: { min: 1, max: 8 },
  equipos: 'no',

  empezar(listaJugadores, herramientas) {
    ctx = herramientas;
    jugadores = listaJugadores;
    lienzos = {};
    tarjetas = {};
    listos = new Set();
    terminando = false;
    terminado = false;

    // Cuántas columnas y filas de dibujos caben (1 → 1x1, 4 → 2x2, 6 → 3x2…)
    const columnas = Math.ceil(Math.sqrt(jugadores.length * 1.5));
    const filas = Math.ceil(jugadores.length / columnas);

    ctx.contenedor.innerHTML = `
      <style>
        .pdib-caja {
          height: 100%; display: flex; align-items: center; justify-content: center;
          --columnas: ${columnas}; --filas: ${filas};
        }
        .pdib-rejilla {
          display: grid; gap: 2.5vh;
          grid-template-columns: repeat(var(--columnas), auto);
        }
        .pdib-tarjeta {
          display: flex; flex-direction: column; align-items: center; gap: 1vh;
          font-family: sans-serif; color: white; font-size: 3vh; font-weight: bold;
        }
        .pdib-tarjeta canvas {
          /* el cuadrado más grande que quepa en la rejilla */
          width: min(calc(78vh / var(--filas) - 6vh), calc(88vw / var(--columnas) - 2.5vh));
          border-radius: 2vh; border: 0.8vh solid;
          box-shadow: 0 1vh 3vh rgba(0, 0, 0, 0.4);
        }
        .pdib-tarjeta.pdib-listo canvas { box-shadow: 0 0 0 0.8vh #ffd32a, 0 1vh 3vh rgba(0, 0, 0, 0.4); }
      </style>
      <div class="pdib-caja"><div class="pdib-rejilla"></div></div>
    `;
    const rejilla = ctx.contenedor.querySelector('.pdib-rejilla');

    // Un lienzo por jugador, con su nombre debajo
    for (const j of jugadores) {
      const lienzo = crearLienzo();
      lienzo.canvas.style.borderColor = j.color;

      const nombre = document.createElement('div');
      nombre.textContent = j.nombre;   // ¡textContent con nombres!
      nombre.style.color = j.color;

      const tarjeta = document.createElement('div');
      tarjeta.className = 'pdib-tarjeta';
      tarjeta.append(lienzo.canvas, nombre);
      rejilla.append(tarjeta);

      lienzos[j.id] = lienzo;
      tarjetas[j.id] = tarjeta;
    }

    // A todos los móviles: el mando de dibujar, en directo
    ctx.mandarPantalla('todos', {
      tipo: 'dibujo',
      titulo: '¡Dibuja lo que quieras!',
      enVivo: true,
    });

    ctx.mensaje('✏️ Pulsad "¡Listo!" cuando terminéis');
    cuenta = ctx.cuentaAtras(SEGUNDOS, terminar);
  },

  alRecibirInput(idJugador, datos) {
    const lienzo = lienzos[idJugador];
    if (!lienzo || terminando) return;

    // El lienzo entiende todo lo del mando "dibujo" (trazos, deshacer, borrar…)
    lienzo.recibir(datos);

    // Ha pulsado "¡Listo!"
    if (datos.accion === 'dibujo') {
      listos.add(idJugador);
      tarjetas[idJugador].classList.add('pdib-listo');
      ctx.sonido('entrar');
      ctx.mandarPantalla(idJugador, { tipo: 'espera', emoji: '🎨', texto: '¡Listo! Mira la tele' });
      if (listos.size === jugadores.length) {
        cuenta.parar();
        terminar();
      }
    }
  },

  actualizar(dt) {},

  haTerminado() {
    return terminado;
  },

  puntos() {
    const resultado = {};
    for (const j of jugadores) {
      // 100 puntos si ha dibujado algo
      resultado[j.id] = lienzos[j.id].trazos.length > 0 ? 100 : 0;
    }
    return resultado;
  },

  limpiar() {},
};

// Se acaba: enseñamos los dibujos un momento y terminamos
function terminar() {
  if (terminando) return;
  terminando = true;
  ctx.mensaje('🖼️ ¡Qué artistas!');
  ctx.mandarPantalla('todos', { tipo: 'espera', emoji: '🖼️', texto: '¡Mira la tele!' });
  ctx.confeti();
  ctx.esperar(4000, () => {
    terminado = true;
  });
}
