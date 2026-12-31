// Las cosas de «El precio justo». Se pueden añadir, cambiar y quitar en la web:
// ⚙️ Configurar → Minijuegos → ✏️ Editar precios.
// (Si las ponéis aquí, AL FINAL de la lista: así no cambian los números de las demás.)
//
// Cómo se escriben:   'La cosa = precio | foto'
//   - precio: el número y la moneda: 12 € · 1.200,50 € · 35 $ · 222 millones de €
//   - foto (si queréis): el título de su artículo en la Wikipedia en español.
//     La imagen se busca sola mientras se juega; si no hay internet, sale sin foto.
//
// OJO: aquí solo hay precios que no cambian (lo que costó algo en su día, multas…).
// Los del súper o el bar suben cada dos por tres: ponedlos vosotros con los de vuestro barrio.
export const COSAS = [
  // Fútbol
  'El fichaje de Neymar por el PSG (2017) = 222 millones de € | Neymar',
  'El fichaje de Mbappé por el PSG (2017) = 180 millones de € | Kylian Mbappé',
  'El fichaje de João Félix por el Atlético (2019) = 126 millones de € | João Félix',
  'El fichaje de Bale por el Madrid (2013) = 101 millones de € | Gareth Bale',
  'El fichaje de Cristiano por el Madrid (2009) = 94 millones de € | Cristiano Ronaldo',
  'El fichaje de Figo por el Madrid (2000) = 60 millones de € | Luís Figo',
  'El premio de Argentina por ganar el Mundial 2022 = 42 millones de $ | Copa Mundial de Fútbol',
  'La camiseta de Maradona en «la mano de Dios», en una subasta = 9,2 millones de $ | Mano de Dios (fútbol)',
  // Consolas y móviles, el día que salieron
  'Una PS3 el día que salió en España = 599 € | PlayStation 3',
  'Una PS4 el día que salió en España = 399 € | PlayStation 4',
  'Una PS5 con lector de discos el día que salió = 499,99 € | PlayStation 5',
  'Una Wii el día que salió en España = 249,99 € | Wii',
  'Una Nintendo Switch el día que salió en España = 329,99 € | Nintendo Switch',
  'Una Nintendo Switch 2 el día que salió en España = 469,99 € | Nintendo Switch 2',
  'La primera Game Boy en Estados Unidos (1989) = 89,95 $ | Game Boy',
  'El primer iPhone, el más barato (2007) = 499 $ | IPhone (1.ª generación)',
  'El primer móvil de la historia, un ladrillo (1984) = 3.995 $ | Motorola DynaTAC',
  'El primer ordenador de Apple (1976) = 666,66 $ | Apple I',
  'El primer Macintosh (1984) = 2.495 $ | Macintosh 128K',
  'Un Super Mario 64 sin abrir, en una subasta = 1,56 millones de $ | Super Mario 64',
  // Cine
  'Hacer la película «Titanic» = 200 millones de $ | Titanic (película de 1997)',
  'Hacer la primera «Avatar» = 237 millones de $ | Avatar (película)',
  'Hacer la primera «Shrek» = 60 millones de $ | Shrek',
  'Rodar «Paranormal Activity» = 15.000 $ | Paranormal Activity',
  'El bikini de la princesa Leia, en una subasta (2015) = 96.000 $ | Leia Organa',
  // Arte y subastas raras
  'Un plátano pegado a la pared con cinta (dicen que es arte) = 6,2 millones de $ | Comedian (obra de arte)',
  'El cuadro más caro del mundo, de Leonardo da Vinci = 450 millones de $ | Salvator Mundi (Leonardo)',
  'Un cuadro de Banksy que se trituró al venderse, vendido otra vez = 18,6 millones de £ | Banksy',
  'El vestido de Marilyn para cantarle al presidente = 4,8 millones de $ | Marilyn Monroe',
  'Un archivo de imagen de internet (un NFT) de Beeple = 69 millones de $ | Token no fungible',
  'La carta Black Lotus de Magic más cara = 3 millones de $ | Black Lotus',
  'La carta única del Anillo Único de Magic = 2 millones de $ | Anillo Único',
  'La carta de Pikachu que se compró Logan Paul = 5,28 millones de $ | Pikachu',
  'Una piedra del riñón del capitán Kirk de «Star Trek» = 25.000 $ | William Shatner',
  'Un mechón de pelo de Justin Bieber = 40.668 $ | Justin Bieber',
  'Un sándwich tostado con la cara de la Virgen, en eBay = 28.000 $ | Sándwich de queso',
  'La chaqueta roja de Michael Jackson en «Thriller» = 1,8 millones de $ | Michael Jackson\'s Thriller',
  // Empresas
  'Lo que pagó Elon Musk por Twitter = 44.000 millones de $ | Twitter',
  'Lo que pagó Facebook por WhatsApp = 19.000 millones de $ | WhatsApp',
  'Lo que pagó Facebook por Instagram = 1.000 millones de $ | Instagram',
  'Lo que pagó Google por YouTube = 1.650 millones de $ | YouTube',
  'Lo que pagó Microsoft por Minecraft = 2.500 millones de $ | Minecraft',
  'Diseñar el logo de Nike (1971) = 35 $ | Swoosh',
  'El primer contrato de Michael Jordan con Nike = 2,5 millones de $ | Michael Jordan',
  'Un anuncio de 30 segundos en la Super Bowl (2026) = 8 millones de $ | Super Bowl',
  // Cosas enormes
  'Construir el edificio más alto del mundo = 1.500 millones de $ | Burj Khalifa',
  'La Estación Espacial Internacional = 150.000 millones de $ | Estación Espacial Internacional',
  'El telescopio espacial James Webb = 10.000 millones de $ | Telescopio espacial James Webb',
  'Un váter nuevo para la Estación Espacial = 23 millones de $ | Inodoro',
  'Alaska entera, cuando se la vendió Rusia a Estados Unidos (1867) = 7,2 millones de $ | Alaska',
  'Construir el Guggenheim de Bilbao = 89 millones de $ | Museo Guggenheim Bilbao',
  // Viajes
  'El billete del primer turista espacial (2001) = 20 millones de $ | Dennis Tito',
  'Unos minutos en el espacio con Virgin Galactic (2022) = 450.000 $ | Virgin Galactic',
  'El permiso para subir al Everest en primavera = 15.000 $ | Monte Everest',
  'Una plaza en el submarino que bajaba al Titanic = 250.000 $ | Titan (sumergible)',
  'Acercarse a tirar una moneda a la Fontana de Trevi = 2 € | Fontana de Trevi',
  // Comida
  'El perrito con bebida del Costco, igual desde los 80 = 1,50 $ | Perrito caliente',
  'Las dos primeras pizzas pagadas con bitcoins: ¿cuántos bitcoins? = 10.000 bitcoins | Pizza',
  'Un queso de Cabrales de récord, en una subasta (2020) = 20.500 € | Queso de Cabrales',
  'Un racimo de uvas japonesas de lujo (2016) = 1,1 millones de yenes | Uva',
  // España
  'La multa por conducir con el móvil en la mano = 200 € | Teléfono móvil',
  'La multa por conducir sin cinturón = 200 € | Cinturón de seguridad',
  'La multa por dar 0,30 en un control de alcoholemia = 500 € | Alcoholímetro',
  'Un décimo de la Lotería de Navidad = 20 € | Lotería de Navidad (España)',
  'Lo que toca con un décimo del Gordo, antes de Hacienda = 400.000 € | Lotería de Navidad (España)',
  'Una apuesta del Euromillones = 2,50 € | Euromillones',
];
