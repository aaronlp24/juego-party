// Cada ficha visual admite una ruta local (imagen) o un símbolo (icono).
// La respuesta correcta va siempre primero.
export const extras = {
  Anime: {
    visuales: [
      ['¿Qué comida le encanta a Naruto?', '🍜', 'Ramen', 'Sushi', 'Mochi', 'Tempura'],
      ['¿Qué deporte se juega en Haikyū!!?', '🏐', 'Voleibol', 'Béisbol', 'Tenis', 'Golf'],
      ['¿Qué serie encaja con esta pista?', '🏴‍☠️', 'One Piece', 'Death Note', 'Bleach', 'Haikyū!!'],
      ['¿Qué animal representa a Hamtaro?', '🐹', 'Hámster', 'Ratón', 'Conejo', 'Gato'],
    ],
    emojis: ['🐉 🟠 ⭐', 'Dragon Ball', 'Naruto', 'Death Note', 'One Piece'],
    frase: ['¿Qué serie asocias con «¡Yo seré el rey de los piratas!»?', 'One Piece', 'Bleach', 'Pokémon', 'Sailor Moon'],
    binaria: ['En Death Note, Light es un detective llamado L.', 'Falso'],
    memoria: ['🍥 🍙 🍣 🍜', '¿Qué comida estaba al final?', 'Ramen', 'Sushi', 'Onigiri', 'Narutomaki'],
  },
  Películas: {
    visuales: [
      ['¿Qué película sugiere esta pista?', '🦈', 'Tiburón', 'King Kong', 'Alien', 'Rocky'],
      ['¿Qué película sugiere esta pista?', '🦖', 'Jurassic Park', 'Titanic', 'Gladiator', 'Gravity'],
      ['¿Qué instrumento aparece en esta pista?', '🎸', 'Guitarra', 'Arpa', 'Piano', 'Tambor'],
      ['¿Qué película sugiere esta pista?', '🎈', 'Up', 'Cars', 'Ratatouille', 'Brave'],
    ],
    emojis: ['🚢 🧊 💔', 'Titanic', 'Náufrago', 'Avatar', 'Frozen'],
    frase: ['¿En qué saga se dice «Que la fuerza te acompañe»?', 'Star Wars', 'Matrix', 'Star Trek', 'Dune'],
    binaria: ['En Toy Story, Woody es un astronauta.', 'Falso'],
    memoria: ['🎞️ 🎬 🍿 🎟️', '¿Qué había justo antes de las palomitas?', 'Claqueta', 'Entrada', 'Cámara', 'Película'],
  },
  'Cultura general': {
    visuales: [
      ['¿Qué país tiene esta bandera?', './japon.svg', 'Japón', 'Bangladés', 'Suiza', 'Canadá'],
      ['¿Qué animal ves?', '🦒', 'Jirafa', 'Cebra', 'Camello', 'Llama'],
      ['¿Qué planeta destaca por sus anillos?', '🪐', 'Saturno', 'Venus', 'Mercurio', 'Marte'],
      ['¿Qué instrumento ves?', '🎷', 'Saxofón', 'Trompeta', 'Trombón', 'Clarinete'],
    ],
    emojis: ['🗽 🍎 🚕', 'Nueva York', 'Tokio', 'París', 'Londres'],
    frase: ['¿Quién escribió «Ser o no ser»?', 'Shakespeare', 'Cervantes', 'Homero', 'Dante'],
    binaria: ['El sonido viaja más rápido en el agua que en el aire.', 'Verdadero'],
    memoria: ['🦋 🐝 🐌 🐞', '¿Qué animal ocupaba el tercer lugar?', 'Caracol', 'Abeja', 'Mariposa', 'Mariquita'],
  },
  España: {
    visuales: [
      ['¿A qué comunidad pertenece esta bandera?', './andalucia.svg', 'Andalucía', 'Galicia', 'Aragón', 'Cataluña'],
      ['¿Qué animal corre en los encierros de San Fermín?', '🐂', 'Toro', 'Caballo', 'Ciervo', 'Jabalí'],
      ['¿Qué plato valenciano sugiere esta pista?', '🥘', 'Paella', 'Gazpacho', 'Fabada', 'Pulpo'],
      ['¿Qué fruta se toma en Nochevieja con las campanadas?', '🍇', 'Uvas', 'Cerezas', 'Ciruelas', 'Manzanas'],
    ],
    emojis: ['🐻 🌳 👑', 'Madrid', 'Toledo', 'Cádiz', 'Bilbao'],
    frase: ['¿Qué obra comienza con «En un lugar de la Mancha»?', 'Don Quijote', 'La Celestina', 'Lazarillo de Tormes', 'La Regenta'],
    binaria: ['Mallorca pertenece a las islas Baleares.', 'Verdadero'],
    memoria: ['🥘 🍇 🫒 🍅', '¿Qué había entre las uvas y el tomate?', 'Aceituna', 'Limón', 'Paella', 'Ajo'],
  },
};

export const progresivas = ['Pixelada', 'Zoom', 'Revelación'];

export function crearMazo(banco, tema, mezclar, conAudio) {
  const { visuales, emojis, frase, binaria, memoria } = extras[tema];
  const [pista, ...opciones] = emojis;
  const [recuerdo, ...prueba] = memoria;
  const [enunciado, respuesta] = binaria;
  const normales = [
    { tipo: 'Clásica', datos: mezclar(banco)[0] },
    { tipo: 'Emojis', pista, datos: ['¿Qué esconden los emojis?', ...opciones] },
    { tipo: 'Frase', datos: frase },
    { tipo: 'Verdadero o falso', datos: [enunciado, respuesta, respuesta === 'Falso' ? 'Verdadero' : 'Falso'] },
    { tipo: 'Memoria', pista: recuerdo, datos: prueba },
  ];
  if (conAudio) {
    const cantidad = 2 + Math.floor(Math.random() * 4);
    normales.push({ tipo: 'Audio', cantidad, datos: [
      '¿Cuántas notas suenan en cada serie?', String(cantidad),
      ...['2', '3', '4', '5'].filter(n => Number(n) !== cantidad),
    ] });
  }

  // Dos pistas distintas por ronda, una de ellas progresiva.
  const tipos = [mezclar(progresivas)[0], mezclar(['Imagen', 'Silueta'])[0]];
  const disponibles = mezclar(visuales);
  const ilustradas = tipos.map(tipo => {
    const indice = disponibles.findIndex(([, recurso]) => tipo !== 'Silueta' || !recurso.startsWith('./'));
    const [titulo, recurso, ...respuestas] = disponibles.splice(indice, 1)[0];
    const medio = recurso.startsWith('./') ? { imagen: recurso } : { icono: recurso };
    return { tipo, ...medio, datos: [titulo, ...respuestas] };
  });
  return mezclar([...ilustradas, ...mezclar(normales).slice(0, 3)]);
}
