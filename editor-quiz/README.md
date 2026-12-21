# Editor de Quiz Party

Al iniciar el juego con `npm start`, abre la tele en localhost y entra en **Configurar partida → Minijuegos → Quiz Party → Editar preguntas**. El panel se abre en una pestaña aparte en `/editor-quiz/`. Solo se permite editar desde el propio PC. También se puede iniciar de forma independiente con `node --use-system-ca editor-quiz/server.js` (Node 26) en http://127.0.0.1:39473/.

El panel edita las preguntas clásicas de las cuatro temáticas. Escribe la respuesta correcta primero. El juego mezcla las opciones. Busca por número, por ejemplo #042, en cualquier tema. El número se conserva al editar.

## 🖼️ Imágenes automáticas (no hay que hacer nada)

**Ya no hace falta elegir foto pregunta a pregunta.** Mientras se juega, la tele busca sola la imagen de lo que pongas entre **dobles asteriscos** en la pregunta, en Wikipedia (sin descargar nada ni guardar imágenes en el proyecto):

- `En **Naruto**, ¿quién…?` → portada de Naruto
- `En **El padrino**, ¿quién…?` → cartel de la peli

Para pelis y anime sale el cartel o la portada. Lo que encuentra se guarda unos días en el navegador de la tele, así sale al momento. Sin internet, la pregunta sale sin imagen y ya está.

- **¿Quieres imagen en otra pregunta?** Pon entre `**` lo que hay que buscar: `¿En qué país estaba **Troya**?`
- **¡Ojo!** No pongas entre `**` la respuesta: saldría en la foto. (Si coincide con una respuesta, el juego no busca imagen.)
- **¿No quieres imagen en una pregunta?** En `preguntas.js` ponle `imagen: false`.
- El código está en `public/minijuegos/quiz/imagenes.js`.

## Elegir una foto concreta (opcional)

Si quieres una foto distinta de la automática, marca **Con imagen**: busca en Wikimedia y, si hace falta, Openverse. Revisa la selección y su fuente antes de guardar. Al desmarcar la casilla y guardar se quita la foto (y vuelve la automática).
