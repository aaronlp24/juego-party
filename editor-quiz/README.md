# Editor de Quiz Party

Al iniciar el juego con `npm start`, abre la tele en localhost y entra en **Configurar partida → Minijuegos → Quiz Party → Editar preguntas**. El panel se abre en una pestaña aparte en `/editor-quiz/`. Solo se permite editar desde el propio PC. También se puede iniciar de forma independiente con `node --use-system-ca editor-quiz/server.js` (Node 26) en http://127.0.0.1:39473/.

El panel edita las preguntas clásicas de las cuatro temáticas. Escribe la respuesta correcta primero. El juego mezcla las opciones. Busca por número, por ejemplo #042, en cualquier tema. El número se conserva al editar.

Marca **Con imagen** para buscar el primer texto destacado entre dobles asteriscos en Wikimedia y, si hace falta, Openverse. Revisa la selección automática y su fuente antes de guardar. Puedes cambiar la búsqueda o elegir otra miniatura. Al desmarcar la casilla y guardar se quita la pista.

El juego carga la imagen por internet desde la URL guardada en personalizadas.json. Solo necesitas copiar la carpeta imagenes si has subido archivos manualmente. Las rondas nuevas leen los cambios al empezar.
