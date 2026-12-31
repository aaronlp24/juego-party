// =============================================================
//  MANDO "sala": el del jefe 👑 en la sala de espera
//  Configura la partida (lo mismo que ⚙️ Configurar de la tele) y la empieza.
//  La tele lo manda solo al jefe y se lo vuelve a mandar cada vez que algo
//  cambia; como tiene actualizar(), no se recrea (no parpadea ni pierde el scroll).
//
//  Opciones (las pone la tele):
//    pantalla.config        { modo, numEquipos, formarEquipos, individualesEnEquipos,
//                             rondas, finalDoble, beber, desactivados,
//                             tematicasQuitadas, votarTematica }   (estas dos, del Quiz)
//    pantalla.tematicas     ['Películas', …]   las del Quiz (si no hay, no sale su pestaña)
//    pantalla.duraciones    [{ rondas: 4, texto: '⚡ Rápida' }, …]   lo que puede durar la partida
//    pantalla.notaDuracion  "Son 4 juegos."
//    pantalla.minijuegos    [{ carpeta, nombre, icono, activo, motivo }]
//    pantalla.puedeEmpezar  true/false
//    pantalla.pista         por qué no se puede empezar (o '')
//    pantalla.resumen       "👤 Individual · ⚡ Partida rápida (4 juegos) · …"
//  Envía: { accion: 'config', cambios: { … } }  y  { accion: 'empezar' }
//  (la tele comprueba todo lo que llega)
// =============================================================

export default function (contenedor, pantalla, enviar) {
  let estado = pantalla;
  let pestana = 'partida'; // 'partida' | 'juegos' | 'quiz'

  const caja = crear('div', 'mando-sala');
  const titulo = crear('h2', 'mando-titulo sala-titulo', '👑 Eres el jefe: configura y empieza');
  const menu = crear('div', 'sala-pestanas');
  const zona = crear('div', 'sala-zona'); // la parte con scroll
  const resumen = crear('p', 'sala-resumen');
  const pista = crear('p', 'sala-pista');
  const empezar = crear('button', 'boton-grande sala-empezar', '▶️ ¡Empezar!');
  empezar.type = 'button';
  empezar.addEventListener('click', () => {
    if (!estado.puedeEmpezar) return;
    empezar.disabled = true; // la tele cambiará de pantalla enseguida
    enviar({ accion: 'empezar' });
  });
  caja.append(titulo, menu, zona, resumen, pista, empezar);
  contenedor.append(caja);

  const cambiar = (cambios) => enviar({ accion: 'config', cambios });

  // ---------- Pintar ----------
  function pintar() {
    const { config, minijuegos = [] } = estado;
    const activos = minijuegos.filter((m) => m.activo).length;

    // Pestañas
    menu.replaceChildren(
      pestanaBoton('partida', '🎲 Partida'),
      pestanaBoton('juegos', `🧩 Juegos ${activos}/${minijuegos.length}`),
      ...(estado.tematicas?.length ? [pestanaBoton('quiz', '❓ Quiz')] : []),
    );

    // Contenido (guardamos el scroll para dejarlo igual)
    const scroll = zona.scrollTop;
    zona.replaceChildren(...(pestana === 'partida' ? opcionesPartida(config)
      : pestana === 'quiz' ? opcionesQuiz(config, estado.tematicas || [])
      : listaJuegos(config, minijuegos)));
    zona.scrollTop = scroll;

    resumen.textContent = estado.resumen || '';
    pista.textContent = estado.pista || '';
    empezar.disabled = !estado.puedeEmpezar;
  }

  function pestanaBoton(valor, texto) {
    const boton = crear('button', 'sala-pestana', texto);
    boton.type = 'button';
    boton.setAttribute('aria-pressed', String(pestana === valor));
    boton.addEventListener('click', () => {
      if (pestana === valor) return;
      pestana = valor;
      zona.scrollTop = 0;
      pintar();
    });
    return boton;
  }

  function opcionesPartida(config) {
    const bloques = [
      bloque('¿Cómo jugáis?', segmentos(
        [{ valor: true, texto: '🍺 Beber' }, { valor: false, texto: '🎉 Normal' }],
        config.beber, (beber) => cambiar({ beber }),
      )),
      bloque('Modo de juego', segmentos(
        [{ valor: 'individual', texto: '👤 Individual' }, { valor: 'equipos', texto: '🤝 Por equipos' }],
        config.modo, (modo) => cambiar({ modo }),
      )),
    ];
    if (config.modo === 'equipos') {
      bloques.push(
        bloque('Número de equipos', segmentos(
          [2, 3, 4].map((n) => ({ valor: n, texto: String(n) })),
          config.numEquipos, (numEquipos) => cambiar({ numEquipos }),
        )),
        bloque('¿Cómo se forman?', segmentos(
          [{ valor: 'elegir', texto: '📱 Cada uno elige' }, { valor: 'azar', texto: '🔀 Al azar' }],
          config.formarEquipos, (formarEquipos) => cambiar({ formarEquipos }),
        ), casilla('Incluir individuales (puntúa la media del equipo)', config.individualesEnEquipos,
          (individualesEnEquipos) => cambiar({ individualesEnEquipos }))),
      );
    }
    bloques.push(
      bloque('Partida', segmentos(
        (estado.duraciones || []).map((d) => ({ valor: d.rondas, texto: d.texto })),
        config.rondas, (rondas) => cambiar({ rondas }),
      ), crear('p', 'sala-nota', estado.notaDuracion || '')),
      bloque('Extras', casilla('⭐ La última ronda vale el doble', config.finalDoble,
        (finalDoble) => cambiar({ finalDoble }))),
    );
    return bloques;
  }

  // Quiz: qué temáticas entran y si las votan los jugadores
  function opcionesQuiz(config, tematicas) {
    const quitadas = config.tematicasQuitadas || [];
    const activas = tematicas.filter((t) => !quitadas.includes(t));
    return [
      bloque('Temáticas que entran', ...tematicas.map((tema) => casilla(tema, activas.includes(tema), (marcada) => {
        const nuevas = marcada ? [...activas, tema] : activas.filter((t) => t !== tema);
        if (nuevas.length) cambiar({ tematicasQuitadas: tematicas.filter((t) => !nuevas.includes(t)) });
      })), ...(activas.length === 1 ? [crear('p', 'sala-nota', 'Tiene que quedar al menos una.')] : [])),
      bloque('¿Quién la elige?',
        casilla('🗳️ Los jugadores votan la temática', config.votarTematica, (votarTematica) => cambiar({ votarTematica })),
        crear('p', 'sala-nota', config.votarTematica ? 'Antes de empezar, cada uno vota en su móvil.' : 'Ahora: 🔀 al azar entre las marcadas.')),
    ];
  }

  function listaJuegos(config, minijuegos) {
    const todas = minijuegos.map((m) => m.carpeta);
    const fila = crear('div', 'sala-fila-botones');
    const todos = crear('button', 'sala-boton-pequeno', '✅ Todos');
    todos.type = 'button';
    todos.addEventListener('click', () => cambiar({ desactivados: [] }));
    const ninguno = crear('button', 'sala-boton-pequeno', '⬜ Ninguno');
    ninguno.type = 'button';
    ninguno.addEventListener('click', () => cambiar({ desactivados: todas }));
    fila.append(todos, ninguno);

    const lista = crear('ul', 'sala-juegos');
    for (const m of minijuegos) {
      const li = crear('li', 'sala-juego');
      li.classList.toggle('apagado', !m.activo);
      const boton = crear('button', 'sala-juego-boton');
      boton.type = 'button';
      boton.setAttribute('aria-pressed', String(m.activo));
      if (m.icono) {
        const icono = crear('img', 'sala-juego-icono');
        icono.src = m.icono;
        icono.alt = '';
        boton.append(icono);
      } else {
        boton.append(crear('span', 'sala-juego-icono sala-sin-icono', '❓'));
      }
      const textos = crear('span', 'sala-juego-textos');
      textos.append(crear('span', 'sala-juego-nombre', m.nombre)); // textContent (lo hace crear)
      if (m.activo && m.motivo) textos.append(crear('span', 'sala-juego-motivo', '⚠️ ' + m.motivo));
      boton.append(textos, crear('span', 'sala-marca', m.activo ? '✓' : ''));
      boton.addEventListener('click', () => {
        const sin = config.desactivados.filter((c) => c !== m.carpeta);
        cambiar({ desactivados: m.activo ? [...sin, m.carpeta] : sin });
      });
      li.append(boton);
      lista.append(li);
    }
    return [fila, lista];
  }

  pintar();

  return {
    actualizar(nueva) {
      estado = nueva;
      pintar();
    },
    destruir() {},
  };
}

// ---------- Piezas pequeñas ----------
function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto != null) el.textContent = texto; // nunca innerHTML
  return el;
}

function bloque(titulo, ...hijos) {
  const div = crear('div', 'sala-bloque');
  div.append(crear('h3', 'sala-bloque-titulo', titulo), ...hijos);
  return div;
}

// Fila de botones de los que solo uno está elegido
function segmentos(opciones, actual, alElegir) {
  const fila = crear('div', 'sala-segmentos');
  for (const { valor, texto } of opciones) {
    const boton = crear('button', 'sala-segmento', texto);
    boton.type = 'button';
    boton.setAttribute('aria-pressed', String(valor === actual));
    boton.addEventListener('click', () => { if (valor !== actual) alElegir(valor); });
    fila.append(boton);
  }
  return fila;
}

// Casilla de sí/no (un botón grande, más fácil de tocar que un checkbox)
function casilla(texto, marcada, alCambiar) {
  const boton = crear('button', 'sala-casilla');
  boton.type = 'button';
  boton.setAttribute('aria-pressed', String(Boolean(marcada)));
  boton.append(crear('span', 'sala-marca', marcada ? '✓' : ''), crear('span', '', texto));
  boton.addEventListener('click', () => alCambiar(!marcada));
  return boton;
}
