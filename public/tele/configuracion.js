// =============================================================
//  CONFIGURACIÓN DE LA PARTIDA
//  - Qué opciones hay (modo, equipos, rondas…) y sus valores por defecto.
//  - Leer los datos de cada minijuego (para cuántos jugadores es, equipos…).
//  - Decidir si un minijuego se puede jugar con la partida actual.
//  - Pintar la pantalla del configurador (⚙️ Configurar partida).
//  La configuración se guarda en el navegador de la tele (localStorage)
//  para que la próxima vez salga igual.
// =============================================================

const CLAVE = 'juegoparty-config';
export const MAX_JUGADORES = 8;
// Lo que dura la partida: cuántas rondas (un minijuego en cada una)
export const DURACIONES = [
  { rondas: 4, texto: '⚡ Rápida' },
  { rondas: 8, texto: '🎲 Normal' },
  { rondas: 12, texto: '🏁 Larga' },
];

export function configPorDefecto() {
  return {
    modo: 'individual',          // 'individual' | 'equipos'
    numEquipos: 2,               // 2, 3 o 4
    formarEquipos: 'elegir',     // 'elegir' (cada uno en su móvil) | 'azar'
    individualesEnEquipos: true, // en modo equipos, ¿también salen minijuegos individuales?
    rondas: 8,                   // lo que dura la partida (ver DURACIONES)
    finalDoble: false,           // ¿la última ronda vale el doble?
    beber: true,                 // true = 🍺 Beber (en todos los juegos se bebe) · false = 🎉 Normal (en ninguno)
    desactivados: [],            // carpetas de minijuegos que NO entran en la partida
    tematicasQuitadas: [],       // Quiz: temáticas que NO entran
    votarTematica: false,        // Quiz: ¿la eligen los jugadores? (false = al azar)
  };
  // Guardamos los DESACTIVADOS (y no los activados) para que un minijuego
  // nuevo que añada alguien al grupo entre en la partida sin tener que marcarlo.
}

// Comprueba un cambio de configuración que llega del móvil del jefe 👑.
// Del móvil puede llegar cualquier cosa: solo se queda con lo que es válido.
//   carpetas:  las carpetas de los minijuegos que existen
//   tematicas: las temáticas del Quiz que existen
export function cambioValido(cambios, carpetas, tematicas = []) {
  const limpio = {};
  if (!cambios || typeof cambios !== 'object') return limpio;
  if (['individual', 'equipos'].includes(cambios.modo)) limpio.modo = cambios.modo;
  if ([2, 3, 4].includes(cambios.numEquipos)) limpio.numEquipos = cambios.numEquipos;
  if (['elegir', 'azar'].includes(cambios.formarEquipos)) limpio.formarEquipos = cambios.formarEquipos;
  if (typeof cambios.individualesEnEquipos === 'boolean') limpio.individualesEnEquipos = cambios.individualesEnEquipos;
  if (DURACIONES.some((d) => d.rondas === cambios.rondas)) limpio.rondas = cambios.rondas;
  if (typeof cambios.finalDoble === 'boolean') limpio.finalDoble = cambios.finalDoble;
  if (typeof cambios.beber === 'boolean') limpio.beber = cambios.beber;
  if (Array.isArray(cambios.desactivados)) {
    limpio.desactivados = [...new Set(cambios.desactivados.filter((c) => carpetas.includes(c)))];
  }
  if (typeof cambios.votarTematica === 'boolean') limpio.votarTematica = cambios.votarTematica;
  if (Array.isArray(cambios.tematicasQuitadas)) {
    const quitadas = tematicas.filter((t) => cambios.tematicasQuitadas.includes(t));
    if (quitadas.length < tematicas.length) limpio.tematicasQuitadas = quitadas; // siempre queda una
  }
  return limpio;
}

// Las temáticas que hay (las dice el minijuego del Quiz en "tematicas") y las que entran.
export function todasLasTematicas(minijuegos) {
  return minijuegos.find(({ modulo }) => Array.isArray(modulo.tematicas))?.modulo.tematicas || [];
}
export function tematicasActivas(tematicas, config) {
  const activas = tematicas.filter((t) => !config.tematicasQuitadas.includes(t));
  return activas.length ? activas : tematicas;
}

export function cargarConfig() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE));
    if (guardada && typeof guardada === 'object') {
      const config = { ...configPorDefecto(), ...guardada };
      // Antes se elegía el número de rondas: si no es de los de ahora, partida normal
      if (!DURACIONES.some((d) => d.rondas === config.rondas)) config.rondas = configPorDefecto().rondas;
      return config;
    }
  } catch (e) {
    // Si está estropeada, usamos la de por defecto
  }
  return configPorDefecto();
}

export function guardarConfig(config) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(config));
  } catch (e) {
    // Sin localStorage no se recuerda, pero funciona igual
  }
}

// -------------------------------------------------------------
//  Datos de cada minijuego (todos opcionales; ver CLAUDE.md):
//    jugadores:  { min: 2, max: 8 }          por defecto 1–8
//    equipos:    'no' | 'si' | 'solo'        por defecto 'no'
//    numEquipos: [2, 3, 4]                   con cuántos equipos funciona
//    internet:   true                        sin internet no sale en la partida
// -------------------------------------------------------------
export function infoMinijuego(modulo) {
  const j = modulo.jugadores || {};
  const min = limitar(entero(j.min, 1), 1, MAX_JUGADORES);
  const max = limitar(entero(j.max, MAX_JUGADORES), min, MAX_JUGADORES);
  const equipos = ['no', 'si', 'solo'].includes(modulo.equipos) ? modulo.equipos : 'no';
  let numEquipos = Array.isArray(modulo.numEquipos)
    ? modulo.numEquipos.filter((n) => Number.isInteger(n) && n >= 2 && n <= 4)
    : [];
  if (numEquipos.length === 0) numEquipos = [2, 3, 4];
  return { min, max, equipos, numEquipos };
}

// ¿Se puede jugar este minijuego con estos jugadores y esta configuración?
// Devuelve null si SÍ, o un texto que explica por qué NO.
export function motivoNoCompatible(modulo, numJugadores, config) {
  const info = infoMinijuego(modulo);
  if (numJugadores < info.min) return `Necesita al menos ${info.min} ${info.min === 1 ? "jugador" : "jugadores"}`;
  if (modulo.internet && !navigator.onLine) return 'Necesita internet';
  if (numJugadores > info.max) return `Es para ${info.max} jugadores como mucho`;
  if (config.modo === 'individual' && info.equipos === 'solo') return 'Solo se juega por equipos';
  if (config.modo === 'equipos') {
    if (info.equipos === 'no' && !config.individualesEnEquipos) return 'Es individual';
    if (info.equipos !== 'no' && !info.numEquipos.includes(config.numEquipos)) {
      return `Solo funciona con ${unirConY(info.numEquipos)} equipos`;
    }
  }
  return null;
}

export function textoJugadores(info) {
  return info.min === info.max ? `👥 ${info.min}` : `👥 ${info.min}–${info.max}`;
}

export function textoEquipos(info) {
  if (info.equipos === 'solo') return '🤝 Solo equipos';
  if (info.equipos === 'si') return '🤝 Equipos o individual';
  return '👤 Individual';
}

// Lo que sale debajo de Rápida / Normal / Larga: cuántos juegos son y si se van a repetir
export function notaDuracion(config, disponibles) {
  const nota = `Son ${config.rondas} juegos.`;
  if (disponibles === 0 || disponibles >= config.rondas) return nota;
  return disponibles === 1
    ? `${nota} Solo hay 1 disponible: saldrá siempre el mismo.`
    : `${nota} Hay ${disponibles} disponibles: algunos se repetirán.`;
}

// Resumen corto para la sala de espera.
// numJugables = minijuegos que encajan con los jugadores de ahora.
// Si todavía no hay jugadores, se cuentan los activados (numActivados).
export function resumenConfig(config, numJugables, numJugadores, numActivados) {
  if (numJugadores === 0) numJugables = numActivados;
  const partes = [config.beber ? '🍺 Beber' : '🎉 Normal'];
  if (config.modo === 'equipos') {
    const como = config.formarEquipos === 'azar' ? 'al azar' : 'cada uno elige';
    partes.push(`🤝 ${config.numEquipos} equipos (${como})`);
  } else {
    partes.push('👤 Individual');
  }
  const [icono, nombre] = DURACIONES.find((d) => d.rondas === config.rondas).texto.split(' ');
  partes.push(`${icono} Partida ${nombre.toLowerCase()} (${config.rondas} juegos)`);
  partes.push(`🧩 ${numJugables} ${numJugables === 1 ? 'minijuego disponible' : 'minijuegos disponibles'}`);
  if (config.finalDoble) partes.push('⭐ Final doble');
  return partes.join('  ·  ');
}

// =============================================================
//  PANTALLA DEL CONFIGURADOR
//  Se vuelve a pintar entera cada vez que se cambia algo.
//    raiz:        <div> donde se pinta
//    minijuegos:  [{ carpeta, modulo }] los que han cargado bien
//    numJugadores: jugadores conectados ahora mismo
//    config:      la configuración actual
//    alCambiar:   función que recibe la configuración nueva
// =============================================================
export function pintarConfigurador(raiz, { minijuegos, numJugadores, config, alCambiar }) {
  const cambiar = (cambios) => alCambiar({ ...config, ...cambios });
  // El cambio de pestaña no cambia las preferencias de la partida.
  const tematicas = todasLasTematicas(minijuegos);
  const vista = raiz.dataset.vista === 'quiz' && !tematicas.length ? 'partida' : raiz.dataset.vista || 'partida';
  function navegar(vista) {
    raiz.dataset.vista = vista;
    pintarConfigurador(raiz, { minijuegos, numJugadores, config, alCambiar });
  }
  raiz.replaceChildren();
  const menu = segmentos([
    { valor: 'partida', texto: '🎲 Partida' },
    { valor: 'juegos', texto: '🧩 Minijuegos' },
    ...(tematicas.length ? [{ valor: 'quiz', texto: '❓ Quiz' }] : []),
  ], vista, (nueva) => navegar(nueva));
  menu.classList.add('config-menu');
  raiz.append(menu);

  const opciones = crear('div', 'config-opciones');

  opciones.append(bloque('¿Cómo jugáis?',
    segmentos(
      [{ valor: true, texto: '🍺 Beber' }, { valor: false, texto: '🎉 Normal' }],
      config.beber,
      (beber) => cambiar({ beber }),
    ),
  ));

  opciones.append(bloque('Modo de juego',
    segmentos(
      [{ valor: 'individual', texto: '👤 Individual' }, { valor: 'equipos', texto: '🤝 Por equipos' }],
      config.modo,
      (modo) => cambiar({ modo }),
    ),
  ));

  if (config.modo === 'equipos') {
    opciones.append(bloque('Número de equipos',
      segmentos([2, 3, 4].map((n) => ({ valor: n, texto: String(n) })), config.numEquipos,
        (numEquipos) => cambiar({ numEquipos })),
    ));
    opciones.append(bloque('¿Cómo se forman?',
      segmentos(
        [{ valor: 'elegir', texto: '📱 Cada uno elige' }, { valor: 'azar', texto: '🔀 Al azar' }],
        config.formarEquipos,
        (formarEquipos) => cambiar({ formarEquipos }),
      ),
      casilla('Incluir individuales · puntúa la media del equipo',
        config.individualesEnEquipos, (individualesEnEquipos) => cambiar({ individualesEnEquipos })),
    ));
  }

  const disponibles = minijuegos.filter(({ carpeta, modulo }) =>
    !config.desactivados.includes(carpeta) && (!numJugadores || !motivoNoCompatible(modulo, numJugadores, config))
  ).length;
  opciones.append(bloque('Partida',
    segmentos(DURACIONES.map((d) => ({ valor: d.rondas, texto: d.texto })), config.rondas,
      (rondas) => cambiar({ rondas })),
    crear('small', 'config-limite', notaDuracion(config, disponibles)),
  ));

  opciones.append(bloque('Extras',
    casilla('⭐ La última ronda vale el doble', config.finalDoble, (finalDoble) => cambiar({ finalDoble })),
  ));

  if (vista === 'quiz') {
    raiz.append(opcionesQuiz(tematicas, config, cambiar));
    return;
  }
  if (vista !== 'juegos') {
    raiz.append(opciones);
    return;
  }

  const columnaJuegos = crear('div', 'config-columna');
  const activos = minijuegos.filter((m) => !config.desactivados.includes(m.carpeta));

  const cabecera = crear('div', 'config-cabecera-juegos');
  const titulo = crear('h3', '', `${activos.length} de ${minijuegos.length} activos`);
  const todos = crear('button', 'boton boton-pequeno', 'Todos');
  todos.addEventListener('click', () => cambiar({ desactivados: [] }));
  const ninguno = crear('button', 'boton boton-pequeno', 'Ninguno');
  ninguno.addEventListener('click', () => cambiar({ desactivados: minijuegos.map((m) => m.carpeta) }));
  cabecera.append(titulo, todos, ninguno);

  function tarjeta({ carpeta, modulo, icono }) {
    const info = infoMinijuego(modulo);
    const activo = !config.desactivados.includes(carpeta);
    const motivo = motivoNoCompatible(modulo, numJugadores, config);

    const li = crear('li', 'config-minijuego');
    li.classList.toggle('apagado', !activo);
    li.classList.toggle('no-encaja', activo && Boolean(motivo));

    const etiqueta = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = activo;
    check.addEventListener('change', () => {
      const sin = config.desactivados.filter((c) => c !== carpeta);
      cambiar({ desactivados: check.checked ? sin : [...sin, carpeta] });
    });
    const nombre = crear('span', 'config-nombre', modulo.nombre || carpeta);
    etiqueta.append(check, nombre);

    const insignias = crear('div', 'config-insignias');
    insignias.append(
      crear('span', 'insignia', textoJugadores(info)),
      crear('span', 'insignia', textoEquipos(info)),
    );

    // Su icono (icono.svg de su carpeta). Si no tiene: ❓ y aviso, porque es obligatorio.
    if (icono) {
      const imagen = crear('img', 'config-icono');
      imagen.src = icono;
      imagen.alt = '';
      li.append(imagen);
    } else {
      li.append(crear('span', 'config-icono sin-icono', '❓'));
      insignias.append(crear('span', 'insignia insignia-falta', '⚠️ Falta su icono.svg'));
    }
    li.append(etiqueta, insignias);
    // Si el minijuego tiene editor (editor: { enlace, texto }), un botón para abrirlo.
    // Desde fuera del PC del servidor el editor pide la clave (CLAVE_EDITOR).
    if (modulo.editor?.enlace) {
      const editar = crear('a', 'config-editar', modulo.editor.texto || '✏️ Editar');
      editar.href = modulo.editor.enlace;
      editar.target = '_blank';
      editar.rel = 'noopener';
      li.append(editar);
    }
    if (activo && motivo && numJugadores > 0) li.append(crear('div', 'config-motivo', `⚠️ ${motivo}`));
    return li;
  }

  // Los juegos mixtos comparten la misma selección en las dos columnas.
  // Cada columna tiene su propio scroll. Como al marcar un juego se vuelve a pintar todo,
  // guardamos por dónde iba el scroll (en raiz.dataset) y lo dejamos igual después.
  const recolocar = [];
  function grupo(titulo, clave, excluido) {
    const juegos = minijuegos.filter(j => infoMinijuego(j.modulo).equipos !== excluido);
    const lado = crear('section', 'config-grupo');
    lado.setAttribute('aria-label', titulo);
    const fila = crear('div', 'config-cabecera-juegos');
    fila.append(crear('h3', '', titulo + ' · ' + juegos.length));
    const lista = crear('ul', 'config-minijuegos');
    for (const juego of juegos) lista.append(tarjeta(juego));
    lista.addEventListener('scroll', () => { raiz.dataset[clave] = lista.scrollTop; }, { passive: true });
    recolocar.push(() => { lista.scrollTop = Number(raiz.dataset[clave] || 0); });
    if (!juegos.length) lista.append(crear('li', 'config-motivo', 'Todavía no hay juegos de este tipo.'));
    lado.append(fila, lista);
    return lado;
  }

  const grupos = crear('div', 'config-grupos');
  grupos.append(grupo('👤 Individuales', 'paginaIndividual', 'solo'), grupo('🤝 Por equipos', 'paginaEquipos', 'no'));
  columnaJuegos.append(cabecera, grupos);
  columnaJuegos.classList.add('config-columna-juegos');
  raiz.append(columnaJuegos);
  for (const fn of recolocar) fn(); // ya están en la página: ahora sí se puede mover el scroll
}

// Pestaña ❓ Quiz: qué temáticas entran y si las eligen los jugadores
function opcionesQuiz(tematicas, config, cambiar) {
  const activas = tematicasActivas(tematicas, config);
  const fila = crear('div', 'segmentos config-tematicas');
  for (const tema of tematicas) {
    const activa = activas.includes(tema);
    const boton = crear('button', 'segmento', (activa ? '✓ ' : '') + tema);
    boton.classList.toggle('elegido', activa);
    boton.setAttribute('aria-pressed', String(activa));
    boton.disabled = activa && activas.length === 1; // siempre tiene que quedar una
    boton.addEventListener('click', () => {
      const nuevas = activa ? activas.filter((t) => t !== tema) : [...activas, tema];
      cambiar({ tematicasQuitadas: tematicas.filter((t) => !nuevas.includes(t)) });
    });
    fila.append(boton);
  }
  const caja = crear('div', 'config-opciones');
  caja.append(
    bloque('Temáticas que entran', fila,
      ...(activas.length === 1 ? [crear('small', 'config-limite', 'Tiene que quedar al menos una.')] : [])),
    bloque('¿Quién la elige?',
      casilla('🗳️ Los jugadores votan la temática', config.votarTematica, (votarTematica) => cambiar({ votarTematica })),
      crear('small', 'config-limite', config.votarTematica
        ? 'Antes de empezar, cada uno vota en su móvil.'
        : 'Ahora: 🔀 al azar entre las marcadas.')),
  );
  return caja;
}

// ---------------- Piezas pequeñas para pintar ----------------

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto != null) el.textContent = texto; // textContent: nunca innerHTML
  return el;
}

function bloque(titulo, ...hijos) {
  const div = crear('div', 'config-bloque');
  div.append(crear('h3', '', titulo), ...hijos);
  return div;
}

// Fila de botones de los que solo uno está elegido
function segmentos(opciones, actual, alElegir) {
  const fila = crear('div', 'segmentos');
  for (const { valor, texto } of opciones) {
    const boton = crear('button', 'segmento', texto);
    boton.classList.toggle('elegido', valor === actual);
    boton.setAttribute('aria-pressed', String(valor === actual));
    boton.addEventListener('click', () => alElegir(valor));
    fila.append(boton);
  }
  return fila;
}

function casilla(texto, marcada, alCambiar) {
  const etiqueta = crear('label', 'casilla');
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.checked = marcada;
  check.addEventListener('change', () => alCambiar(check.checked));
  etiqueta.append(check, crear('span', '', texto));
  return etiqueta;
}

function entero(valor, porDefecto) {
  const n = Number(valor);
  return Number.isInteger(n) ? n : porDefecto;
}

function limitar(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function unirConY(numeros) {
  if (numeros.length === 1) return String(numeros[0]);
  return numeros.slice(0, -1).join(', ') + ' o ' + numeros[numeros.length - 1];
}
