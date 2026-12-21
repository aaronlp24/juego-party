# Editor de Quiz Party

Desde la raíz del proyecto con las dependencias instaladas, ejecuta `node --use-system-ca editor-quiz/server.js` (Node 26) y abre http://127.0.0.1:39473/. El servidor del juego se inicia por separado con `npm start`.

El panel edita las preguntas clásicas de las cuatro temáticas. Escribe la respuesta correcta primero. El juego mezcla las opciones. Openverse busca recursos CC0 y de dominio público. Comprueba la fuente y el contenido antes de guardar. TMDB y MyAnimeList abren búsquedas externas. Importa archivos propios o autorizados desde el equipo.

Los cambios se leen al iniciar cada ronda del quiz. Recarga la tele al actualizar el código del juego. Copia public/minijuegos/quiz/personalizadas.json y la carpeta imagenes al desplegar en otro equipo. Los códigos de las preguntas originales usan tema y posición, así que añade nuevas preguntas base al final sin reordenar las existentes. Al sustituir una imagen se conserva el archivo anterior.
