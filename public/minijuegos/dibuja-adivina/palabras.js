// =============================================================
//  PALABRAS DE "DIBUJA Y ADIVINA"
//
//  Cada línea es una cosa para dibujar. Al que le toca dibujar le
//  salen 3 al azar y elige una.
//  - Si se puede decir de varias formas, separadlas con " / ":
//    todas valen, y en la tele sale la primera.
//  - Las tildes, las mayúsculas, los artículos y los plurales dan igual.
//  Cada línea tiene un número (su posición) que sale en el editor:
//  las nuevas, AL FINAL (o mejor, desde ✏️ en ⚙️ Configurar).
// =============================================================

export const PALABRAS = [
  // Animales
  'perro', 'gato', 'elefante', 'jirafa', 'pulpo', 'tiburón', 'caracol', 'pingüino', 'cocodrilo', 'mariposa',
  'araña', 'tortuga', 'serpiente', 'murciélago', 'canguro', 'unicornio', 'dinosaurio', 'flamenco', 'medusa', 'erizo',
  'camello / dromedario', 'cangrejo', 'abeja', 'pavo real', 'mosquito', 'ballena', 'loro / papagayo', 'gallina', 'oveja', 'mono',

  // Comida y bebida
  'pizza', 'hamburguesa', 'tortilla de patatas / tortilla', 'paella', 'helado', 'sushi', 'croqueta', 'churros', 'huevo frito', 'plátano / banana',
  'sandía', 'piña', 'palomitas', 'jamón', 'cerveza / birra', 'cubata / copa', 'chupito', 'café', 'tarta / pastel', 'espaguetis / pasta',
  'perrito caliente', 'donut / rosquilla', 'piruleta / chupachups', 'zanahoria', 'aguacate', 'queso', 'ketchup', 'botellón', 'roscón de reyes', 'bocadillo / bocata',

  // Cosas de casa y del día a día
  'paraguas', 'tijeras', 'gafas de sol / gafas', 'reloj', 'bombilla', 'llave', 'sofá', 'nevera / frigorífico', 'lavadora', 'váter / retrete',
  'papel higiénico', 'cepillo de dientes', 'escalera', 'martillo', 'ventilador', 'espejo', 'vela', 'cama', 'mochila', 'maleta',
  'microondas', 'mando de la tele / mando a distancia / mando', 'auriculares / cascos', 'móvil / teléfono', 'cargador', 'enchufe', 'calcetín', 'chancla', 'secador', 'aspiradora',

  // Sitios y naturaleza
  'playa', 'volcán', 'isla desierta / isla', 'castillo', 'faro', 'arcoíris', 'cascada', 'desierto', 'luna', 'cactus',
  'palmera', 'iglesia', 'hospital', 'aeropuerto', 'discoteca', 'gasolinera', 'cementerio', 'parque de atracciones', 'noria', 'montaña rusa',
  'Torre Eiffel', 'Sagrada Familia', 'pirámide', 'Estatua de la Libertad', 'muñeco de nieve', 'tormenta', 'tornado', 'cueva', 'puente', 'camping',

  // Transportes
  'bicicleta / bici', 'moto', 'avión', 'helicóptero', 'submarino', 'cohete', 'barco', 'tren', 'autobús / bus', 'patinete',
  'tractor', 'globo aerostático / globo', 'ambulancia', 'furgoneta', 'teleférico',

  // Gente y personajes
  'pirata', 'astronauta', 'bombero', 'vampiro', 'zombi', 'fantasma', 'sirena', 'payaso', 'mago', 'torero',
  'superhéroe', 'extraterrestre / alien / marciano', 'Papá Noel', 'Reyes Magos', 'ratoncito Pérez', 'momia', 'bruja', 'robot', 'princesa', 'vaquero',
  'Pikachu', 'Super Mario / Mario', 'Bob Esponja', 'Spiderman', 'Harry Potter', 'Darth Vader', 'Shrek', 'Homer Simpson', 'Mickey Mouse', 'Batman',

  // Deportes y cosas que se hacen
  'fútbol', 'baloncesto', 'tenis', 'boxeo', 'surf', 'esquiar', 'pescar', 'nadar', 'yoga', 'bailar',
  'dormir', 'roncar', 'cocinar', 'conducir', 'llorar', 'besarse / beso', 'hacerse un selfi / selfi', 'estornudar', 'tatuarse / tatuaje', 'ducharse / ducha',
  'cortarse el pelo / peluquería', 'karaoke', 'jugar a la consola / videojuegos', 'vomitar', 'ligar', 'hacer dedo / autostop', 'sacar la basura / basura', 'tirarse en paracaídas / paracaídas', 'tocar la guitarra / guitarra', 'tirarse un pedo / pedo',

  // Difíciles (¡las más divertidas!)
  'resaca', 'exnovio / ex', 'lunes', 'wifi', 'amor', 'suegra', 'boda', 'examen', 'infierno', 'pesadilla',
  'despedida de soltero', 'embarazo / embarazada', 'multa', 'atasco', 'lotería', 'Navidad', 'San Fermín / encierro', 'siesta', 'vecino ruidoso', 'mudanza',
  'cita a ciegas', 'celos', 'inteligencia artificial / IA', 'gravedad', 'viaje en el tiempo / máquina del tiempo', 'fin del mundo', 'cuñado', 'influencer', 'quedarse sin batería / sin batería', 'mala suerte',
];
