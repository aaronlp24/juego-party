// =============================================================
//  PLANTILLA 2D  (minijuego hecho con HTML normal: divs y textos)
//
//  CÓMO USARLA PARA HACER TU MINIJUEGO:
//    1. Copia esta carpeta entera y ponle otro nombre (sin espacios
//       ni tildes), p. ej. "mi-juego".
//    2. Añade una línea en public/minijuegos/lista.js:
//         { carpeta: 'mi-juego' },
//    3. Cambia nombre, autor e instrucciones, y ve cambiando el
//       código poco a poco. ¡Prueba a menudo!
//
//  QUÉ HACE ESTE EJEMPLO (es solo un ejemplo, mínimo a propósito):
//    - La tele dice "Elegid un número del 1 al 4".
//    - Cada móvil enseña 4 botones: 1, 2, 3 y 4.
//    - Cuando todos han elegido (o se acaban 10 segundos), la tele
//      saca un número al azar. Quien acierte gana 100 puntos.
//
//  CÓMO FUNCIONA UN MINIJUEGO (lo hace la tele, en este orden):
//    1. empezar(jugadores, ctx)   → una vez, al principio.
//    2. alRecibirInput(id, datos) → cada vez que un móvil pulsa algo.
//    3. actualizar(dt)            → unas 60 veces por segundo.
//    4. haTerminado()             → la tele lo pregunta todo el rato;
//                                   cuando devuelve true, se acaba.
//    5. puntos()                  → la tele pide los puntos de la ronda.
//    6. limpiar()                 → para recoger lo que hayamos dejado.
//
//  ¿Y BEBER? En modo 🍺 Beber, la tele ya dice que beba quien haga menos
//  puntos. Si quieres tus propias reglas, mira «🍺 Beber o 🎉 Normal» en CLAUDE.md.
// =============================================================


// -------------------------------------------------------------
//  ESTADO DEL MINIJUEGO
//  Estas variables guardan "cómo va la partida".
//  OJO: este archivo se carga UNA sola vez, pero el minijuego se
//  puede jugar MUCHAS veces (en otra partida, en modo pruebas...).
//  Por eso les damos su valor de verdad dentro de empezar(): si no,
//  la segunda vez empezarían con lo que quedó de la vez anterior.
// -------------------------------------------------------------
let ctx = null;          // las herramientas que nos da la tele (ver CLAUDE.md)
let jugadores = [];      // [{ id, nombre, color, indiceColor }]
let elecciones = {};     // qué ha elegido cada uno: { j1: 3, j4: 1, ... }
let fase = 'eligiendo';  // 'eligiendo' → 'resultado'
let numeroGanador = 0;   // el número que sale al azar (1 a 4)
let terminado = false;   // cuando sea true, la tele pasa a los resultados
let cuenta = null;       // la cuenta atrás (para poder pararla)

// Trozos de la pantalla de la tele que vamos a ir cambiando
let elListaJugadores = null;
let elNumeroGrande = null;


export default {
  nombre: 'Plantilla 2D',
  autor: 'El equipo',
  instrucciones: 'Elige un número del 1 al 4. ¡Si aciertas el que sale, ganas!',

  // Para cuántos jugadores es (la tele no lo pondrá en partidas con más o menos gente)
  jugadores: { min: 1, max: 8 },
  // 'no' = individual. 'si' = individual o por equipos. 'solo' = solo por equipos.
  // Un juego individual también puede salir en modo equipos: cada equipo gana
  // la media de los puntos de sus jugadores (eso lo hace la tele sola).
  equipos: 'no',

  // -----------------------------------------------------------
  //  EMPEZAR: se llama una vez al empezar el minijuego.
  //  Aquí reiniciamos TODO el estado y dibujamos la pantalla.
  // -----------------------------------------------------------
  empezar(listaJugadores, herramientas) {
    // 1) Reiniciar el estado (ver el comentario de arriba)
    ctx = herramientas;
    jugadores = listaJugadores;
    elecciones = {};
    fase = 'eligiendo';
    numeroGanador = 0;
    terminado = false;

    // 2) Dibujar la pantalla de la tele.
    //    ctx.contenedor es un <div> a pantalla completa solo para
    //    nosotros. La tele lo vacía sola al terminar, así que todo
    //    lo que metamos aquí dentro (incluido el <style>) se borra solo.
    //    Usamos innerHTML SOLO con texto nuestro, nunca con nombres de
    //    jugadores (esos van siempre con textContent).
    ctx.contenedor.innerHTML = `
      <style>
        /* Todas las clases empiezan por "p2d-" para no chocar con
           los estilos de la tele ni de otros minijuegos. */
        .p2d-caja {
          height: 100%; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 4vh;
          color: white; font-family: sans-serif; text-align: center;
        }
        .p2d-titulo { font-size: 6vh; margin: 0; }
        .p2d-lista  { display: flex; flex-wrap: wrap; gap: 2vh; justify-content: center; }
        .p2d-jugador {
          padding: 1.5vh 3vh; border-radius: 2vh; font-size: 3.5vh;
          border: 0.6vh solid; opacity: 0.4;   /* apagado = aún no ha elegido */
        }
        .p2d-jugador.p2d-listo { opacity: 1; }
        .p2d-numero { font-size: 30vh; font-weight: bold; line-height: 1; }
      </style>
      <div class="p2d-caja">
        <h1 class="p2d-titulo">Elegid un número del 1 al 4</h1>
        <div class="p2d-numero"></div>
        <div class="p2d-lista"></div>
      </div>
    `;
    elListaJugadores = ctx.contenedor.querySelector('.p2d-lista');
    elNumeroGrande = ctx.contenedor.querySelector('.p2d-numero');
    pintarJugadores();

    // 3) Decirle a los móviles qué pantalla enseñar.
    //    El objeto es una "pantalla" (ver la tabla de mandos en CLAUDE.md).
    //    'todos' = a todos los móviles. También se puede poner un id.
    //    Con 'botones', cada pulsación nos llega como
    //    { accion: 'boton', indice } (indice 0 = el primer botón).
    ctx.mandarPantalla('todos', {
      tipo: 'botones',
      titulo: 'Elige un número',
      opciones: ['1', '2', '3', '4'],
    });

    // 4) Cuenta atrás: sale un contador en la tele y, cuando llega a
    //    0, se llama a la función que le pasamos. La guardamos para
    //    poder pararla si todos eligen antes de tiempo.
    cuenta = ctx.cuentaAtras(10, sacarNumero);
  },

  // -----------------------------------------------------------
  //  ALRECIBIRINPUT: un móvil ha enviado algo.
  //  idJugador = quién (p. ej. "j3"); datos = lo que ha enviado.
  // -----------------------------------------------------------
  alRecibirInput(idJugador, datos) {
    // Si ya ha salido el número, ignoramos todo
    if (fase !== 'eligiendo') return;
    // Solo nos interesan los botones
    if (datos.accion !== 'boton') return;
    // Cada jugador elige una sola vez
    if (elecciones[idJugador] !== undefined) return;
    // Nunca te fíes del todo de lo que llega: comprobamos que es válido
    if (!(datos.indice >= 0 && datos.indice <= 3)) return;

    const numero = datos.indice + 1;   // el botón 0 es el número 1, etc.
    elecciones[idJugador] = numero;

    // A ESE jugador (y solo a él) le cambiamos la pantalla del móvil
    ctx.mandarPantalla(idJugador, { tipo: 'espera', texto: 'Has elegido el ' + numero });

    pintarJugadores();

    // ¿Han elegido ya todos? Entonces no esperamos a la cuenta atrás.
    if (Object.keys(elecciones).length === jugadores.length) {
      cuenta.parar();
      sacarNumero();
    }
  },

  // -----------------------------------------------------------
  //  ACTUALIZAR: unas 60 veces por segundo. dt = segundos desde la
  //  vez anterior (unos 0.016). En este juego no hace falta (todo
  //  pasa cuando alguien pulsa o con la cuenta atrás), pero en un
  //  juego de acción aquí se mueven las cosas.
  // -----------------------------------------------------------
  actualizar(dt) {},

  // -----------------------------------------------------------
  //  HATERMINADO: la tele lo pregunta continuamente.
  //  En cuanto devuelve true, pasa a la pantalla de resultados.
  // -----------------------------------------------------------
  haTerminado() {
    return terminado;
  },

  // -----------------------------------------------------------
  //  PUNTOS: los puntos ganados en ESTA ronda, por id de jugador.
  //  Incluimos a TODOS los jugadores (aunque tengan 0).
  //  Ejemplo de lo que devuelve: { j1: 100, j2: 0, j3: 100 }
  // -----------------------------------------------------------
  puntos() {
    const resultado = {};
    for (const j of jugadores) {
      resultado[j.id] = elecciones[j.id] === numeroGanador ? 100 : 0;
    }
    return resultado;
  },

  // -----------------------------------------------------------
  //  LIMPIAR: se llama al terminar (o si se pulsa Esc).
  //  La tele ya vacía ctx.contenedor y cancela ctx.esperar y la
  //  cuenta atrás. Aquí quitaríamos lo que hayamos puesto FUERA de
  //  ctx.contenedor: addEventListener en window, setInterval, sonidos...
  //  Este ejemplo no ha puesto nada de eso, así que no hay nada que hacer.
  // -----------------------------------------------------------
  limpiar() {},

  // Opcionales (no los usamos aquí): alDesconectarseJugador(id) y
  // alVolverJugador(id). Si alguien se desconecta sin elegir, no pasa
  // nada: la cuenta atrás terminará la ronda igualmente.
};


// =============================================================
//  FUNCIONES DE AYUDA (las usa el objeto de arriba)
// =============================================================

// Vuelve a dibujar la lista de jugadores de la tele.
// Los que ya han elegido se ven encendidos (sin decir QUÉ han elegido).
function pintarJugadores() {
  elListaJugadores.textContent = '';   // borrar lo que había
  for (const j of jugadores) {
    const el = document.createElement('div');
    el.className = 'p2d-jugador';
    if (elecciones[j.id] !== undefined) el.classList.add('p2d-listo');
    el.textContent = j.nombre;         // textContent, ¡nunca innerHTML con nombres!
    el.style.borderColor = j.color;    // j.color es el color en hex, p. ej. '#ff4757'
    el.style.color = j.color;
    elListaJugadores.appendChild(el);
  }
}

// Saca el número al azar, lo enseña y, 3 segundos después, termina.
function sacarNumero() {
  // Puede llamarse dos veces (si todos eligen justo cuando acaba la
  // cuenta atrás); con esto nos aseguramos de que solo pasa una vez.
  if (fase !== 'eligiendo') return;
  fase = 'resultado';

  numeroGanador = Math.floor(Math.random() * 4) + 1;   // 1, 2, 3 o 4
  elNumeroGrande.textContent = numeroGanador;
  ctx.mensaje('¡Ha salido el ' + numeroGanador + '!');

  // A cada móvil le decimos si ha acertado
  for (const j of jugadores) {
    const acierto = elecciones[j.id] === numeroGanador;
    ctx.mandarPantalla(j.id, {
      tipo: 'espera',
      emoji: acierto ? '🎉' : '😅',
      texto: acierto ? '¡Has acertado!' : 'Ha salido el ' + numeroGanador,
    });
  }

  // ctx.esperar es como setTimeout, pero se cancela solo si el
  // minijuego se corta antes (p. ej. con Esc). Dejamos 3 segundos
  // para que se vea el número y luego decimos que hemos terminado.
  ctx.esperar(3000, () => {
    terminado = true;
  });
}
