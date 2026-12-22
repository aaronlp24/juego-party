// La pista identifica el contexto. Ninguna opción debe limitarse a nombrar el dibujo.
// Las rutas SVG conservan el color y nunca se usan para siluetas.
export const extras = {
  Anime: {
    visuales: [
      ['En **Fullmetal Alchemist**, ¿qué mecánica de Resembool repara este tipo de prótesis a Edward?', '🦾', 'Winry', 'Riza', 'Izumi', 'Olivier'],
      ['En **Naruto**, ¿cómo se llama el local donde el protagonista suele comer esto?', '🍜', 'Ichiraku', 'Baratie', 'Yukihira', 'Anteiku'],
      ['En **One Piece**, ¿quién le entrega a Luffy su versión de este objeto?', '👒', 'Shanks', 'Roger', 'Ace', 'Garp'],
      ['En **Haikyū!!**, ¿qué instituto representa Hinata?', '🏐', 'Karasuno', 'Nekoma', 'Aoba Jōsai', 'Shiratorizawa'],
      ['En **Dragon Ball**, ¿cómo se llama la nube voladora de Goku?', '☁️', 'Kinton', 'Shenlong', 'Karin', 'Kaito'],
      ['En **Death Note**, ¿quién se vuelve loco por esta fruta?', '🍎', 'Ryuk', 'Light', 'L', 'Misa'],
      ['En **Doraemon**, ¿qué le comió un robot con forma de este animal?', '🐭', 'Las orejas', 'La cola', 'Los bigotes', 'Una mano'],
    ],
    emojis: [
      ['📻 ⏳ 🍌 🧪', 'Steins;Gate', 'Erased', 'Dr. Stone', 'Tokyo Revengers'],
      ['🌕 🐺 🦌 🌳', 'La princesa Mononoke', 'Mi vecino Totoro', 'El viaje de Chihiro', 'El castillo ambulante'],
      ['👊 👨‍🦲 🦸 💥', 'One Punch Man', 'My Hero Academia', 'Mob Psycho 100', 'Baki'],
      ['🏴‍☠️ 👒 🍖 🌊', 'One Piece', 'Black Lagoon', 'Fairy Tail', 'Naruto'],
      ['📓 🖊️ 💀 🍎', 'Death Note', 'Bleach', 'Another', 'Soul Eater'],
    ],
    frase: [
      ['¿Con qué hermanos asocias el principio del «intercambio equivalente»?', 'Elric', 'Uchiha', 'Zoldyck', 'Kamado'],
      ['¿Quién declara que será el dios del nuevo mundo en **Death Note**?', 'Light', 'Mikami', 'Mello', 'Near'],
      ['¿Quién repite «¡Seré el Rey de los Piratas!»?', 'Luffy', 'Zoro', 'Shanks', 'Buggy'],
      ['¿Qué héroe de **My Hero Academia** llega diciendo «¡Ya estoy aquí!»?', 'All Might', 'Endeavor', 'Eraserhead', 'Hawks'],
      ['¿Quién es famoso por decir «Ya estás muerto»?', 'Kenshiro', 'Guts', 'Vegeta', 'Jotaro'],
    ],
    binaria: [
      ['En **Naruto**, Minato fue el cuarto Hokage.', true],
      ['En **Dragon Ball Z**, Goku aprende la teletransportación en Namek.', false],
      ['En **One Piece**, quien come una fruta del diablo ya no puede nadar.', true],
      ['**El viaje de Chihiro** ganó el Óscar a la mejor película de animación.', true],
      ['En **Naruto**, el zorro sellado dentro del protagonista tiene siete colas.', false],
    ],
    memoria: ['🍜', '🍙', '🍥', '🍣', '🥟', '🍱'],
  },
  Películas: {
    visuales: [
      ['En **Tiburón**, ¿cómo se llama el barco que sale a cazar a este animal?', '🦈', 'Orca', 'Pequod', 'Nautilus', 'Poseidón'],
      ['En **Jurassic Park**, ¿quién roba los embriones de estas criaturas?', '🦖', 'Dennis Nedry', 'Ian Malcolm', 'Alan Grant', 'Ray Arnold'],
      ['En **Coco**, ¿de quién era originalmente el instrumento que Miguel toma del mausoleo?', '🎸', 'Héctor', 'Ernesto', 'Miguel', 'Julio'],
      ['En **Up**, ¿a qué lugar quiere llevar Carl su casa?', '🎈', 'Cataratas Paraíso', 'Cataratas del Iguazú', 'Salto Ángel', 'Cataratas Victoria'],
      ['En **El rey león**, ¿cómo se llama el hermano traidor del rey?', '🦁', 'Scar', 'Banzai', 'Zazú', 'Rafiki'],
      ['En **Titanic**, ¿en qué puerto sube Jack a este barco?', '🚢', 'Southampton', 'Cherburgo', 'Liverpool', 'Queenstown'],
      ['En **E.T., el extraterrestre**, ¿qué niño vuela con él montado en esto?', '🚲', 'Elliott', 'Michael', 'Billy', 'Kevin'],
    ],
    emojis: [
      ['🧼 ✊ 🏢 💥', 'El club de la lucha', 'Snatch', 'American Psycho', 'Trainspotting'],
      ['📷 📝 🧠 🔙', 'Memento', 'Shutter Island', 'Origen', 'El efecto mariposa'],
      ['🐀 👨‍🍳 🍲 🗼', 'Ratatouille', 'Los Aristogatos', 'Stuart Little', 'Chocolat'],
      ['🤡 🎈 🌧️ 🚸', 'It', 'Joker', 'Saw', 'Poltergeist'],
      ['🦖 🏝️ 🧬 🚙', 'Jurassic Park', 'King Kong', 'Godzilla', 'Avatar'],
    ],
    frase: [
      ['¿Quién pronuncia «Yo he visto cosas que vosotros no creeríais» en **Blade Runner**?', 'Roy Batty', 'Deckard', 'Tyrell', 'Gaff'],
      ['¿Quién le dice a Neo que no hay cuchara en **Matrix**?', 'Un niño', 'Morfeo', 'El Oráculo', 'Trinity'],
      ['¿En qué película se dice «Francamente, querida, me importa un bledo»?', 'Lo que el viento se llevó', 'Casablanca', 'Ben-Hur', 'Eva al desnudo'],
      ['¿Quién dice «Sayonara, baby» en **Terminator 2**?', 'El T-800', 'John Connor', 'Sarah Connor', 'El T-1000'],
      ['¿Quién dice «¡Hasta el infinito y más allá!» en **Toy Story**?', 'Buzz Lightyear', 'Woody', 'Rex', 'Slinky'],
    ],
    binaria: [
      ['**Alien, el octavo pasajero** y **Aliens, el regreso** tuvieron el mismo director.', false],
      ['**El Señor de los Anillos: el retorno del rey** ganó los once Óscar a los que estaba nominada.', true],
      ['En **El imperio contraataca**, Darth Vader dice exactamente «Luke, yo soy tu padre».', false],
      ['**Titanic** ganó once premios Óscar.', true],
      ['**Toy Story** fue el primer largometraje animado entero por ordenador.', true],
    ],
    memoria: ['🎞️', '🎬', '📽️', '🎥', '📺', '📷'],
  },
  'Cultura general': {
    visuales: [
      ['¿Qué ciudad fue sede de la corte imperial de este país antes de Tokio?', './japon.svg', 'Kioto', 'Osaka', 'Hiroshima', 'Yokohama'],
      ['¿Cuántas vértebras cervicales tiene normalmente este mamífero?', '🦒', '7', '12', '14', '19'],
      ['¿Cuál es el satélite más grande de este planeta?', '🪐', 'Titán', 'Europa', 'Ganímedes', 'Tritón'],
      ['Por su mecanismo de producción del sonido, ¿a qué familia pertenece?', '🎷', 'Viento madera', 'Viento metal', 'Percusión', 'Cuerda frotada'],
      ['¿Cuántos corazones tiene este animal?', '🐙', '3', '1', '2', '8'],
      ['¿Cuántas cuerdas tiene normalmente este instrumento?', '🎻', '4', '3', '5', '6'],
      ['¿Cuánto suman siempre dos caras opuestas de esto?', '🎲', '7', '6', '8', '9'],
    ],
    emojis: [
      ['🐑 🧬 🧫', 'Dolly', 'Laika', 'Koko', 'Ham'],
      ['🍎 🌙 📐 🪐', 'Newton', 'Kepler', 'Galileo', 'Copérnico'],
      ['🍎 👸 🪞 7️⃣', 'Blancanieves', 'Cenicienta', 'La bella durmiente', 'Rapunzel'],
      ['🐴 🪵 🏛️ ⚔️', 'La guerra de Troya', 'Las Cruzadas', 'Las guerras púnicas', 'La batalla de Waterloo'],
      ['🚀 🌕 👨‍🚀 👣', 'Apolo 11', 'Sputnik 1', 'Voyager 1', 'Challenger'],
    ],
    frase: [
      ['¿A qué filósofo se atribuye «Pienso, luego existo»?', 'Descartes', 'Kant', 'Hume', 'Spinoza'],
      ['¿Qué personaje de Shakespeare pronuncia «Ser o no ser»?', 'Hamlet', 'Macbeth', 'Otelo', 'Romeo'],
      ['¿A quién se atribuye «Vine, vi, vencí»?', 'Julio César', 'Augusto', 'Alejandro Magno', 'Napoleón'],
      ['¿A qué filósofo se atribuye «Solo sé que no sé nada»?', 'Sócrates', 'Aristóteles', 'Epicuro', 'Séneca'],
      ['¿Quién dijo «Tengo un sueño» en un discurso de 1963?', 'Martin Luther King', 'Malcolm X', 'Nelson Mandela', 'John F. Kennedy'],
    ],
    binaria: [
      ['La Universidad de Oxford ya impartía clases antes de fundarse Tenochtitlan.', true],
      ['La luz del Sol tarda menos de un minuto en llegar a la Tierra.', false],
      ['La Gran Muralla China se ve a simple vista desde la Luna.', false],
      ['Los pulpos tienen la sangre azul.', true],
      ['Australia, de este a oeste, es más ancha que la Luna.', true],
    ],
    memoria: ['🌍', '🌎', '🌏', '🌕', '🌑', '🪐'],
  },
  España: {
    visuales: [
      ['¿Qué provincia de esta comunidad tiene costa atlántica y mediterránea?', './andalucia.svg', 'Cádiz', 'Huelva', 'Málaga', 'Almería'],
      ['¿Qué ciudad gaditana celebra la feria dedicada a este animal en el parque González Hontoria?', '🐎', 'Jerez de la Frontera', 'Sanlúcar de Barrameda', 'Arcos de la Frontera', 'El Puerto de Santa María'],
      ['¿Qué variedad de arroz con D. O. Valencia usarías para este plato?', '🥘', 'Bomba', 'Arborio', 'Carnaroli', 'Basmati'],
      ['¿Dónde está el Teatro-Museo del pintor que representó estos objetos derritiéndose?', '🕰️', 'Figueres', 'Reus', 'Tarragona', 'Sitges'],
      ['¿En qué pueblo valenciano se tiran esto durante La Tomatina?', '🍅', 'Buñol', 'Alzira', 'Requena', 'Sueca'],
      ['¿Por qué calle pasan los encierros de San Fermín con este animal?', '🐂', 'Estafeta', 'Laurel', 'Sierpes', 'Larios'],
      ['¿Qué provincia española produce más aceite de este fruto?', '🫒', 'Jaén', 'Córdoba', 'Sevilla', 'Toledo'],
    ],
    emojis: [
      ['🛡️ 🌬️ ⚔️ 🌾', 'Don Quijote', 'El Cid', 'Lazarillo de Tormes', 'La Celestina'],
      ['🐚 🎬 🌊 🍢', 'San Sebastián', 'Santander', 'Gijón', 'A Coruña'],
      ['🔥 🎆 🎨 🍊', 'Las Fallas', 'San Fermín', 'La Feria de Abril', 'La Tomatina'],
      ['🎭 🔴 💶 🏦', 'La casa de papel', 'Vis a vis', 'Élite', 'El ministerio del tiempo'],
      ['🥚 🥔 🧅 🍳', 'Tortilla de patatas', 'Gazpacho', 'Fabada', 'Croquetas'],
    ],
    frase: [
      ['¿Quién escribió «Caminante, no hay camino»?', 'Antonio Machado', 'Juan Ramón Jiménez', 'Miguel Hernández', 'Rafael Alberti'],
      ['¿Quién escribió «Verde que te quiero verde»?', 'Federico García Lorca', 'Luis Cernuda', 'Pedro Salinas', 'Jorge Guillén'],
      ['¿Qué libro empieza con «En un lugar de la Mancha…»?', 'Don Quijote', 'La Celestina', 'Lazarillo de Tormes', 'La Regenta'],
      ['¿Quién escribió «Toda la vida es sueño, y los sueños, sueños son»?', 'Calderón de la Barca', 'Lope de Vega', 'Tirso de Molina', 'Góngora'],
      ['¿Quién escribió «Poderoso caballero es don Dinero»?', 'Quevedo', 'Góngora', 'Lope de Vega', 'Garcilaso'],
    ],
    binaria: [
      ['La ciudad de Málaga está más al sur que la de Almería.', true],
      ['Extremadura limita con cuatro comunidades autónomas españolas.', false],
      ['El Teide es la montaña más alta de España.', true],
      ['España ha ganado Eurovisión tres veces.', false],
      ['Ceuta y Melilla están en el continente africano.', true],
    ],
    memoria: ['🏰', '⛪', '🏛️', '🏟️', '🏘️', '🏫'],
  },
  Videojuegos: {
    visuales: [
      ['En **Super Mario Bros.**, ¿qué le pasa a Mario al coger esto?', '🍄', 'Se hace grande', 'Gana una vida', 'Lanza bolas de fuego', 'Se vuelve invencible'],
      ['En **Minecraft**, ¿de qué material tiene que ser esta herramienta para picar obsidiana?', '⛏️', 'Diamante', 'Hierro', 'Oro', 'Piedra'],
      ['En **The Legend of Zelda**, ¿cómo se llama la espada que solo puede empuñar el héroe?', '🗡️', 'Espada Maestra', 'Espada Biggoron', 'Espada Kokiri', 'Espada de los Sabios'],
      ['En **Pac-Man**, ¿cómo se llama el fantasma rojo?', '👻', 'Blinky', 'Pinky', 'Inky', 'Clyde'],
      ['En **Sonic**, ¿qué pasa si te golpean sin llevar ninguno de estos?', '💍', 'Pierdes una vida', 'Vas más lento', 'Pierdes el salto', 'No pasa nada'],
      ['En **Plants vs. Zombies**, ¿qué produce esta planta?', '🌻', 'Soles', 'Monedas', 'Guisantes', 'Abono'],
      ['En **Mario Kart**, ¿qué le pasa a quien pisa esto?', '🍌', 'Derrapa y pierde el control', 'Va más rápido', 'Se hace pequeño', 'Se vuelve invisible'],
    ],
    emojis: [
      ['🍄 🐢 🏰 👸', 'Super Mario Bros.', 'The Legend of Zelda', 'Donkey Kong', 'Spyro'],
      ['⚡ 🐭 🔴 ⚪', 'Pokémon', 'Digimon', 'Yo-kai Watch', 'Monster Hunter'],
      ['🔵 🦔 💍 💨', 'Sonic', 'Crash Bandicoot', 'Rayman', 'Spyro'],
      ['🚀 🔪 👨‍🚀 🤫', 'Among Us', 'Dead Space', 'Fall Guys', 'Halo'],
      ['🐦 😡 🐷 🏗️', 'Angry Birds', 'Flappy Bird', 'Duck Hunt', 'Minecraft'],
    ],
    frase: [
      ['¿En qué saga dicen «Wololo» los sacerdotes para convertir al enemigo?', 'Age of Empires', 'Warcraft', 'Civilization', 'StarCraft'],
      ['¿Qué personaje no para de decir «¡Hey! ¡Escucha!» en **Ocarina of Time**?', 'Navi', 'Tingle', 'Midna', 'Fi'],
      ['¿De qué juego viene la broma «La tarta es mentira»?', 'Portal', 'Half-Life', 'BioShock', 'Undertale'],
      ['¿Quién le dice a Mario que la princesa está en otro castillo?', 'Toad', 'Luigi', 'Yoshi', 'Bowser'],
      ['¿De qué saga es «Nada es verdad, todo está permitido»?', 'Assassin\'s Creed', 'Hitman', 'Dishonored', 'Prince of Persia'],
    ],
    binaria: [
      ['**Tetris** se creó en la Unión Soviética.', true],
      ['Mario salió por primera vez en **Super Mario Bros.**', false],
      ['En **Pokémon**, los ataques eléctricos no afectan a los de tipo Tierra.', true],
      ['El creador de **Minecraft** es sueco.', true],
      ['**Fortnite** salió antes que **Minecraft**.', false],
    ],
    memoria: ['🎮', '🕹️', '👾', '🏆', '💎', '🍄'],
  },
};

// ---------- Pixelada: adivinar qué sale en la imagen ----------
// Sale una imagen con cuadros enormes que se van haciendo pequeños. Cada temática tiene
// varios grupos (portadas, personajes, lugares…) y se elige uno al azar. Las otras tres
// respuestas salen del mismo grupo. La imagen se busca sola en Wikipedia.
//   titulos: 'Texto' o ['Respuesta', 'artículo de Wikipedia'] si no se llaman igual.
//   portada: true → solo vale una imagen de una peli, un anime o un juego (ver imagenes.js).
export const pixeladas = {
  Películas: [
    { pregunta: '¿Qué película es?', portada: true, titulos: [
      ['Titanic', 'Titanic (película de 1997)'], ['Jurassic Park', 'Jurassic Park (película)'], ['El rey león', 'El rey león (película de 1994)'],
      ['Matrix', 'The Matrix'], 'Pulp Fiction', ['El padrino', 'El padrino (película)'], ['Avatar', 'Avatar (película)'], 'Shrek',
      'Buscando a Nemo', 'Regreso al futuro', 'E.T., el extraterrestre', ['Gladiator', 'Gladiator (película de 2000)'], 'Toy Story',
      ['Frozen', 'Frozen (película de 2013)'], ['Origen', 'Inception'], ['Joker', 'Joker (película)'], ['Tiburón', 'Tiburón (película)'],
      'Harry Potter y la piedra filosofal', ['Cazafantasmas', 'Los cazafantasmas'], ['Forrest Gump', 'Forrest Gump (película)'],
      ['Up', 'Up (película de 2009)'], ['Coco', 'Coco (película de 2017)'],
    ] },
    { pregunta: '¿Qué personaje es?', titulos: [
      'Darth Vader', 'Chewbacca', 'Yoda', 'Indiana Jones', 'Gollum', 'Freddy Krueger', 'King Kong', 'Groot', 'Simba', 'Buzz Lightyear',
      'Jack Sparrow', ['Joker', 'Joker (personaje)'], ['Shrek', 'Shrek (personaje)'], ['Harry Potter', 'Harry Potter (personaje)'],
      'Batman', 'Spider-Man', 'R2-D2', 'Hannibal Lecter', ['Minions', 'Minions (personajes)'],
    ] },
  ],
  Anime: [
    { pregunta: '¿Qué anime es?', portada: true, titulos: [
      'Naruto', 'One Piece', 'Dragon Ball Z', 'Death Note', ['Ataque a los titanes', 'Shingeki no Kyojin'], 'Fullmetal Alchemist', ['Bleach', 'Bleach (manga)'],
      ['Demon Slayer', 'Kimetsu no Yaiba'], 'Jujutsu Kaisen', ['My Hero Academia', 'Boku no Hero Academia'], 'One Punch Man', 'Hunter × Hunter',
      'Spy × Family', 'Chainsaw Man', 'Tokyo Ghoul', ['El viaje de Chihiro', 'Sen to Chihiro no Kamikakushi'],
      ['Mi vecino Totoro', 'Tonari no Totoro'], ['Akira', 'Akira (película de 1988)'], 'Haikyū!!', 'Cowboy Bebop', 'Sailor Moon', ['Evangelion', 'Neon Genesis Evangelion (manga)'],
    ] },
    { pregunta: '¿Qué personaje es?', titulos: [
      ['Goku', 'Son Goku'], 'Vegeta', ['Luffy', 'Monkey D. Luffy'], ['Naruto', 'Naruto Uzumaki'], ['Sasuke', 'Sasuke Uchiha'],
      ['Kakashi', 'Kakashi Hatake'], 'Pikachu', 'Edward Elric', 'Light Yagami', ['Sailor Moon', 'Usagi Tsukino'],
      ['Doraemon', 'Doraemon (personaje)'], ['Astro Boy', 'Astroboy'], ['Ichigo', 'Ichigo Kurosaki'],
      ['Shinji', 'Shinji Ikari'], ['Sakura', 'Sakura Haruno'], ['Spike', 'Spike Spiegel'],
    ] },
  ],
  Videojuegos: [
    { pregunta: '¿Qué videojuego es?', portada: true, titulos: [
      'Grand Theft Auto V', ['Zelda: Breath of the Wild', 'The Legend of Zelda: Breath of the Wild'], 'Super Mario Bros.', 'Super Mario 64',
      'The Last of Us', ['God of War', 'God of War (videojuego de 2018)'], 'Red Dead Redemption 2', ['Overwatch', 'Overwatch (videojuego)'],
      ['Halo', 'Halo: Combat Evolved'], 'Portal 2', 'Fortnite', 'Among Us', 'Cyberpunk 2077', 'Elden Ring', ['Sonic', 'Sonic the Hedgehog (videojuego de 1991)'],
      'Resident Evil 4', ['Animal Crossing', 'Animal Crossing: New Horizons'], ['Crash Bandicoot', 'Crash Bandicoot (videojuego)'], 'Hollow Knight',
      'BioShock', 'Dark Souls', 'Los Sims', 'Mario Kart 8',
    ] },
    { pregunta: '¿Qué personaje es?', titulos: [
      ['Mario', 'Mario (personaje)'], 'Luigi', ['Sonic', 'Sonic (personaje)'], ['Pac-Man', 'Pac-Man (personaje)'], 'Kirby',
      'Lara Croft', ['Kratos', 'Kratos (God of War)'], 'Jefe Maestro', ['Donkey Kong', 'Donkey Kong (personaje)'], 'Yoshi', 'Bowser',
      'Samus Aran', ['Mega Man', 'Mega Man (personaje)'], 'Cloud Strife', ['Peach', 'Princesa Peach'], 'Tails',
      ['Ryu', 'Ryu (Street Fighter)'], 'Solid Snake', 'Pikachu',
    ] },
    { pregunta: '¿Qué consola es?', titulos: [
      'Game Boy', ['NES', 'Nintendo Entertainment System'], 'Super Nintendo', ['GameCube', 'Nintendo GameCube'], 'Wii', 'Nintendo 3DS',
      'Nintendo DS', 'PlayStation 2', 'PlayStation 5', ['PSP', 'PlayStation Portable'], ['Xbox', 'Xbox (consola)'], 'Sega Saturn',
      ['Mega Drive', 'Sega Mega Drive'], 'Atari 2600', 'Game Boy Advance',
    ] },
  ],
  'Cultura general': [
    { pregunta: '¿Qué lugar es?', titulos: [
      // (el artículo normal de la Torre Eiffel solo tiene el logo; este tiene la foto)
      ['Torre Eiffel', 'Anexo:72 científicos de la Torre Eiffel'], ['Coliseo de Roma', 'Coliseo'], 'Estatua de la Libertad', 'Taj Mahal', 'Machu Picchu', 'Big Ben', 'Torre de Pisa',
      'Stonehenge', 'Partenón', 'Petra', 'Chichén Itzá', 'Ópera de Sídney', 'Cristo Redentor', 'Gran Muralla China',
      'Angkor Wat', ['Pirámides de Guiza', 'Necrópolis de Guiza'],
    ] },
    { pregunta: '¿Qué cuadro es?', titulos: [
      'La Gioconda', 'La noche estrellada', 'El grito', 'La joven de la perla', 'El nacimiento de Venus', ['La última cena', 'La última cena (Leonardo)'], 'American Gothic',
      ['El beso', 'El beso (Klimt)'], 'La libertad guiando al pueblo', 'La gran ola de Kanagawa', 'La ronda de noche', 'La creación de Adán',
    ] },
    { pregunta: '¿Qué animal es?', titulos: [
      ['Pulpo', 'Octopoda'], ['Koala', 'Phascolarctos cinereus'], ['Pingüino', 'Aptenodytes forsteri'], ['Camaleón', 'Chamaeleonidae'], ['Jirafa', 'Giraffa camelopardalis'],
      ['Ornitorrinco', 'Ornithorhynchus anatinus'], ['Perezoso', 'Folivora'], ['Suricata', 'Suricata suricatta'], ['Flamenco', 'Phoenicopterus'], ['Erizo', 'Erinaceinae'],
      ['Panda rojo', 'Ailurus fulgens'], ['Tucán', 'Ramphastos toco'], ['Armadillo', 'Dasypodidae'], ['Morsa', 'Odobenus rosmarus'], ['Lémur', 'Lemur catta'],
    ] },
    { pregunta: '¿Qué objeto es?', titulos: [
      'Microscopio', 'Telescopio', 'Brújula', 'Reloj de arena', 'Máquina de escribir', 'Acordeón', 'Saxofón', 'Violín', 'Tocadiscos', 'Ábaco', 'Paraguas', 'Tijera', 'Bicicleta',
      'Cubo de Rubik', 'Prismáticos',
    ] },
  ],
  España: [
    { pregunta: '¿Qué lugar es?', titulos: [
      ['Sagrada Familia', 'Templo Expiatorio de la Sagrada Familia'], 'Alhambra', ['Mezquita de Córdoba', 'Mezquita-catedral de Córdoba'], 'Acueducto de Segovia',
      'Catedral de Santiago de Compostela', ['Museo Guggenheim', 'Museo Guggenheim Bilbao'], 'Puerta de Alcalá', ['La Giralda', 'Giralda'],
      ['El Escorial', 'Monasterio de El Escorial'], ['Plaza de España de Sevilla', 'Plaza de España (Sevilla)'], 'Alcázar de Segovia',
      'Teatro romano de Mérida', ['Park Güell', 'Parque Güell'], ['Ciudad de las Artes', 'Hemisfèric'],
      'Palacio Real de Madrid', ['Basílica del Pilar', 'Catedral-basílica de Nuestra Señora del Pilar'],
    ] },
    { pregunta: '¿Qué plato es?', titulos: [
      'Paella', 'Tortilla de patatas', 'Gazpacho', ['Churros', 'Churro'], ['Croquetas', 'Croqueta'], ['Fabada', 'Fabada asturiana'], 'Pulpo a la gallega', 'Salmorejo',
      'Jamón ibérico', 'Cocido madrileño', 'Crema catalana', 'Patatas bravas', 'Pan con tomate', ['Calçots', 'Calçot'],
    ] },
    { pregunta: '¿Qué cuadro es?', titulos: [
      'Las meninas', ['Guernica', 'Guernica (cuadro)'], 'La maja vestida', ['El tres de mayo', 'El tres de mayo de 1808 en Madrid'], 'Saturno devorando a su hijo',
      'La persistencia de la memoria', 'La rendición de Breda', 'El entierro del conde de Orgaz', 'La maja desnuda',
      'Las hilanderas', 'Las señoritas de Avignon',
    ] },
  ],
};

function pixelada(tema, mezclar) {
  const { pregunta, titulos, portada } = mezclar(pixeladas[tema])[0];
  const cuatro = mezclar(titulos).slice(0, 4).map(t => Array.isArray(t) ? t : [t, t]);
  return { tipo: 'Pixelada', buscar: cuatro[0][1], temaImagen: portada ? tema : 'Libre', datos: [pregunta, ...cuatro.map(([respuesta]) => respuesta)] };
}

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

  // Una pregunta con dibujo. En silueta no valen los SVG ni el balón.
  const tipo = mezclar(['Imagen', 'Silueta'])[0];
  const [titulo, recurso, ...respuestas] = mezclar(grupo.visuales)
    .find(([, r]) => tipo !== 'Silueta' || (!r.startsWith('./') && r !== '🏐'));
  const medio = recurso.startsWith('./') ? { imagen: recurso } : { icono: recurso };
  variantes.push({ tipo, ...medio, datos: [titulo, ...respuestas] });

  // Las 5 preguntas: 3 clásicas (las del editor), 1 pixelada y 1 de otro tipo.
  // La reserva sale en lugar de la pixelada si la imagen no carga (p. ej. sin internet).
  const [reserva, ...clasicas] = mezclar(banco).slice(0, 4).map(clasica);
  return mezclar([...clasicas, { ...pixelada(tema, mezclar), reserva }, mezclar(variantes)[0]]);
}
