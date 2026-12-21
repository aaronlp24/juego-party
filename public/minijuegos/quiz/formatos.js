// La pista identifica el contexto. Ninguna opción debe limitarse a nombrar el dibujo.
// Las rutas SVG conservan el color y nunca se usan para siluetas.
export const extras = {
  Anime: {
    visuales: [
      ['En **Fullmetal Alchemist**, ¿qué mecánica de Resembool repara este tipo de prótesis a Edward?', '🦾', 'Winry', 'Riza', 'Izumi', 'Olivier'],
      ['En **Naruto**, ¿cómo se llama el local donde el protagonista suele comer esto?', '🍜', 'Ichiraku', 'Baratie', 'Yukihira', 'Anteiku'],
      ['En **One Piece**, ¿quién le entrega a Luffy su versión de este objeto?', '👒', 'Shanks', 'Roger', 'Ace', 'Garp'],
      ['En **Haikyū!!**, ¿qué instituto representa Hinata?', '🏐', 'Karasuno', 'Nekoma', 'Aoba Jōsai', 'Shiratorizawa'],
    ],
    emojis: [
      ['📻 ⏳ 🍌 🧪', 'Steins;Gate', 'Erased', 'Dr. Stone', 'Tokyo Revengers'],
      ['🌕 🐺 🦌 🌳', 'La princesa Mononoke', 'Mi vecino Totoro', 'El viaje de Chihiro', 'El castillo ambulante'],
    ],
    frase: [
      ['¿Con qué hermanos asocias el principio del «intercambio equivalente»?', 'Elric', 'Uchiha', 'Zoldyck', 'Kamado'],
      ['¿Quién declara que será el dios del nuevo mundo en **Death Note**?', 'Light', 'Mikami', 'Mello', 'Near'],
    ],
    binaria: [
      ['En **Naruto**, Minato fue el cuarto Hokage.', true],
      ['En **Dragon Ball Z**, Goku aprende la teletransportación en Namek.', false],
    ],
    memoria: ['🍜', '🍙', '🍥', '🍣', '🥟', '🍱'],
  },
  Películas: {
    visuales: [
      ['En **Tiburón**, ¿cómo se llama el barco que sale a cazar a este animal?', '🦈', 'Orca', 'Pequod', 'Nautilus', 'Poseidón'],
      ['En **Jurassic Park**, ¿quién roba los embriones de estas criaturas?', '🦖', 'Dennis Nedry', 'Ian Malcolm', 'Alan Grant', 'Ray Arnold'],
      ['En **Coco**, ¿de quién era originalmente el instrumento que Miguel toma del mausoleo?', '🎸', 'Héctor', 'Ernesto', 'Miguel', 'Julio'],
      ['En **Up**, ¿a qué lugar quiere llevar Carl su casa?', '🎈', 'Cataratas Paraíso', 'Cataratas del Iguazú', 'Salto Ángel', 'Cataratas Victoria'],
    ],
    emojis: [
      ['🧼 ✊ 🏢 💥', 'El club de la lucha', 'Snatch', 'American Psycho', 'Trainspotting'],
      ['📷 📝 🧠 🔙', 'Memento', 'Shutter Island', 'Origen', 'El efecto mariposa'],
    ],
    frase: [
      ['¿Quién pronuncia «Yo he visto cosas que vosotros no creeríais» en **Blade Runner**?', 'Roy Batty', 'Deckard', 'Tyrell', 'Gaff'],
      ['¿Quién le dice a Neo que no hay cuchara en **Matrix**?', 'Un niño', 'Morfeo', 'El Oráculo', 'Trinity'],
    ],
    binaria: [
      ['**Alien, el octavo pasajero** y **Aliens, el regreso** tuvieron el mismo director.', false],
      ['**El Señor de los Anillos: el retorno del rey** ganó los once Óscar a los que estaba nominada.', true],
    ],
    memoria: ['🎞️', '🎬', '📽️', '🎥', '📺', '📷'],
  },
  'Cultura general': {
    visuales: [
      ['¿Qué ciudad fue sede de la corte imperial de este país antes de Tokio?', './japon.svg', 'Kioto', 'Osaka', 'Hiroshima', 'Yokohama'],
      ['¿Cuántas vértebras cervicales tiene normalmente este mamífero?', '🦒', '7', '12', '14', '19'],
      ['¿Cuál es el satélite más grande de este planeta?', '🪐', 'Titán', 'Europa', 'Ganímedes', 'Tritón'],
      ['Por su mecanismo de producción del sonido, ¿a qué familia pertenece?', '🎷', 'Viento madera', 'Viento metal', 'Percusión', 'Cuerda frotada'],
    ],
    emojis: [
      ['🐑 🧬 🧫', 'Dolly', 'Laika', 'Koko', 'Ham'],
      ['🍎 🌙 📐 🪐', 'Newton', 'Kepler', 'Galileo', 'Copérnico'],
    ],
    frase: [
      ['¿A qué filósofo se atribuye «Pienso, luego existo»?', 'Descartes', 'Kant', 'Hume', 'Spinoza'],
      ['¿Qué personaje de Shakespeare pronuncia «Ser o no ser»?', 'Hamlet', 'Macbeth', 'Otelo', 'Romeo'],
    ],
    binaria: [
      ['La Universidad de Oxford ya impartía clases antes de fundarse Tenochtitlan.', true],
      ['La luz del Sol tarda menos de un minuto en llegar a la Tierra.', false],
    ],
    memoria: ['🌍', '🌎', '🌏', '🌕', '🌑', '🪐'],
  },
  España: {
    visuales: [
      ['¿Qué provincia de esta comunidad tiene costa atlántica y mediterránea?', './andalucia.svg', 'Cádiz', 'Huelva', 'Málaga', 'Almería'],
      ['¿Qué ciudad gaditana celebra la feria dedicada a este animal en el parque González Hontoria?', '🐎', 'Jerez de la Frontera', 'Sanlúcar de Barrameda', 'Arcos de la Frontera', 'El Puerto de Santa María'],
      ['¿Qué variedad de arroz con D. O. Valencia usarías para este plato?', '🥘', 'Bomba', 'Arborio', 'Carnaroli', 'Basmati'],
      ['¿Dónde está el Teatro-Museo del pintor que representó estos objetos derritiéndose?', '🕰️', 'Figueres', 'Reus', 'Tarragona', 'Sitges'],
    ],
    emojis: [
      ['🛡️ 🌬️ ⚔️ 🌾', 'Don Quijote', 'El Cid', 'Lazarillo de Tormes', 'La Celestina'],
      ['🐚 🎬 🌊 🍢', 'San Sebastián', 'Santander', 'Gijón', 'A Coruña'],
    ],
    frase: [
      ['¿Quién escribió «Caminante, no hay camino»?', 'Antonio Machado', 'Juan Ramón Jiménez', 'Miguel Hernández', 'Rafael Alberti'],
      ['¿Quién escribió «Verde que te quiero verde»?', 'Federico García Lorca', 'Luis Cernuda', 'Pedro Salinas', 'Jorge Guillén'],
    ],
    binaria: [
      ['La ciudad de Málaga está más al sur que la de Almería.', true],
      ['Extremadura limita con cuatro comunidades autónomas españolas.', false],
    ],
    memoria: ['🏰', '⛪', '🏛️', '🏟️', '🏘️', '🏫'],
  },
  Videojuegos: {
    visuales: [
      ['En **Super Mario Bros.**, ¿qué le pasa a Mario al coger esto?', '🍄', 'Se hace grande', 'Gana una vida', 'Lanza bolas de fuego', 'Se vuelve invencible'],
      ['En **Minecraft**, ¿de qué material tiene que ser esta herramienta para picar obsidiana?', '⛏️', 'Diamante', 'Hierro', 'Oro', 'Piedra'],
      ['En **The Legend of Zelda**, ¿cómo se llama la espada que solo puede empuñar el héroe?', '🗡️', 'Espada Maestra', 'Espada Biggoron', 'Espada Kokiri', 'Espada de los Sabios'],
      ['En **Pac-Man**, ¿cómo se llama el fantasma rojo?', '👻', 'Blinky', 'Pinky', 'Inky', 'Clyde'],
    ],
    emojis: [
      ['🍄 🐢 🏰 👸', 'Super Mario Bros.', 'The Legend of Zelda', 'Donkey Kong', 'Spyro'],
      ['⚡ 🐭 🔴 ⚪', 'Pokémon', 'Digimon', 'Yo-kai Watch', 'Monster Hunter'],
    ],
    frase: [
      ['¿En qué saga dicen «Wololo» los sacerdotes para convertir al enemigo?', 'Age of Empires', 'Warcraft', 'Civilization', 'StarCraft'],
      ['¿Qué personaje no para de decir «¡Hey! ¡Escucha!» en **Ocarina of Time**?', 'Navi', 'Tingle', 'Midna', 'Fi'],
    ],
    binaria: [
      ['**Tetris** se creó en la Unión Soviética.', true],
      ['Mario salió por primera vez en **Super Mario Bros.**', false],
    ],
    memoria: ['🎮', '🕹️', '👾', '🏆', '💎', '🍄'],
  },
};

export const progresivas = ['Pixelada', 'Zoom', 'Revelación'];

export function clasica(ficha) {
  return Array.isArray(ficha) ? { tipo: 'Clásica', datos: ficha } : { tipo: 'Clásica', ...ficha };
}

function memoria(simbolos, mezclar) {
  const orden = mezclar(simbolos);
  const indice = mezclar([1, 2, 3, 4])[0];
  const opciones = mezclar(orden.filter(s => s !== orden[indice])).slice(0, 3);
  return { tipo: 'Memoria', pista: orden.join(' '),
    datos: ['¿Qué símbolo ocupaba la posición ' + (indice + 1) + ' desde la izquierda?', orden[indice], ...opciones] };
}

function audio(mezclar) {
  const secuencias = mezclar(['↑ ↑ ↓ ↓ ↑', '↑ ↓ ↑ ↓ ↑', '↑ ↓ ↓ ↑ ↑', '↑ ↑ ↓ ↑ ↓', '↑ ↓ ↑ ↑ ↓']);
  return { tipo: 'Audio', patron: secuencias[0].split(' '), pista: '🎧',
    datos: ['¿Qué serie oyes? ↑ agudo · ↓ grave', ...secuencias.slice(0, 4)] };
}

export function crearMazo(banco, tema, mezclar, conAudio) {
  const grupo = extras[tema];
  const [pista, ...opciones] = mezclar(grupo.emojis)[0];
  const [enunciado, cierto] = mezclar(grupo.binaria)[0];
  const variantes = [
    { tipo: 'Emojis', pista, datos: ['¿Qué esconden los emojis?', ...opciones] },
    { tipo: 'Frase', datos: mezclar(grupo.frase)[0] },
    { tipo: 'Verdadero o falso', datos: [enunciado, ...(cierto ? ['Verdadero', 'Falso'] : ['Falso', 'Verdadero'])] },
    memoria(grupo.memoria, mezclar),
  ];
  if (conAudio) variantes.push(audio(mezclar));

  const tipos = [mezclar(progresivas)[0], mezclar(['Imagen', 'Silueta'])[0]];
  const disponibles = mezclar(grupo.visuales);
  const ilustradas = tipos.map(tipo => {
    const indice = disponibles.findIndex(([, recurso]) => tipo !== 'Silueta' || !recurso.startsWith('./') && recurso !== '🏐');
    const [titulo, recurso, ...respuestas] = disponibles.splice(indice, 1)[0];
    const medio = recurso.startsWith('./') ? { imagen: recurso } : { icono: recurso };
    return { tipo, ...medio, datos: [titulo, ...respuestas] };
  });
  return mezclar([...ilustradas, clasica(mezclar(banco)[0]), ...mezclar(variantes).slice(0, 2)]);
}
