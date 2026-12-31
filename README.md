# 🐸 Charcadas

> Nombre provisional (por el meme de la charca 🐸). Antes se llamaba «Juego Party»; el repo, Docker y el código siguen usando `juego-party`.

**Charcadas** es un juego party web para **2 a 8 jugadores**: la **tele o el PC** hace de pantalla principal y los **móviles** de los jugadores son los mandos, desde el navegador y sin instalar nada.

> Las reglas técnicas del proyecto (cómo se hablan la tele, los móviles y los minijuegos) están en [CLAUDE.md](CLAUDE.md). Si usas Claude Code, las lee solo.

---

## 🚀 Instalar y arrancar (la primera vez)

1. Instala **Node.js** (versión LTS) desde https://nodejs.org
2. Instala **Git** desde https://git-scm.com
3. Descarga el proyecto (solo la primera vez). Abre PowerShell en la carpeta donde lo quieras y escribe:
   ```powershell
   git clone https://github.com/aaronlp24/juego-party.git
   ```
4. Entra en la carpeta e instala las librerías:
   ```powershell
   cd juego-party
   npm install
   ```
5. Arranca el juego:
   ```powershell
   npm start
   ```
   Saldrá algo así:
   ```
   📺 Tele:    http://localhost:3000/tele
   📱 Móviles: http://192.168.1.12:3000
   ```

## 🎮 Jugar

1. En el PC (o en la tele conectada al PC), abre **http://localhost:3000/tele**
2. Cada jugador **escanea el QR** de la tele con la cámara del móvil, escribe su **nombre** y elige su **avatar** o se hace una **📷 foto**: su cara será su personaje en todos los juegos. (También se puede escribir la dirección que pone en la tele y el código de sala.)
3. Los móviles tienen que estar en el **mismo WiFi** que el PC.
4. Con **⚙️ Configurar partida** elegís:
   - **¿Cómo jugáis?** **🍺 Beber** (se bebe en todos los juegos) o **🎉 Normal** (los mismos juegos, sin beber).
   - **Modo:** individual o **por equipos** (2, 3 o 4 equipos; cada uno elige en su móvil o al azar).
   - **Partida** ⚡ rápida (4 juegos), 🎲 normal (8) o 🏁 larga (12), y si la **última ronda vale doble**. Si hay menos minijuegos marcados que juegos tiene la partida, se repiten hasta completarla: solo con el Quiz y la partida rápida, se juegan 4 Quiz, con otra temática y otras preguntas.
   - **Qué minijuegos entran** (todos o solo algunos).
   - **Quiz:** qué temáticas entran y si las votan los jugadores (si no, sale una al azar).
5. Pulsad **¡Empezar!** Solo salen los minijuegos que encajan con el número de jugadores y el modo.
6. **Entre juego y juego hay una pausa:** la tele se queda en los resultados hasta que el jefe 👑 pulsa **«▶️ Siguiente juego»** en su móvil (o alguien lo pulsa en la tele). ¡Hay tiempo para rellenar vasos! Antes de cada juego pasa lo mismo: salen las instrucciones y no empieza hasta que el jefe pulsa **«▶️ ¡Empezar!»**.

**🍺 ¿Quién bebe?** En modo Beber, los juegos marcados con 🍺 en [la tabla de minijuegos](#️-minijuegos) tienen sus propias reglas. En los demás, bebe quien haga **menos puntos** en la ronda (o el equipo entero): sale en los resultados y en su móvil. En modo Normal nadie bebe y los puntos son los mismos.

**📵 ¿Se te ha ido el móvil a media partida?** Si solo se ha bloqueado, vuelve solo. Si has cerrado la página, escanea otra vez el QR (o entra con el código) y pon **el mismo nombre**: sigues con tu personaje y tus puntos. También sirve para que otro juegue por ti. Mientras no estás, tu personaje no sale en el juego. En la sala de espera, en cambio, no puede haber dos con el mismo nombre.

**👑 El jefe lo hace todo desde el móvil.** El primero que entra en la sala es el **jefe** (sale con 👑 en la tele; si se va, pasa al siguiente). En su móvil tiene:
- todo lo de ⚙️ Configurar, con las pestañas **🎲 Partida**, **🧩 Juegos** y **❓ Quiz**;
- el botón **▶️ ¡Empezar!**;
- después, **«✅ ¡Listos!»** (y «🔀 Mezclar») al hacer los equipos, **«▶️ Siguiente juego»** entre juegos y **«🏠 Volver a la sala»** en el podio.

Así se juega una partida entera sin tocar el ordenador. Los demás móviles esperan, y lo que cambia el jefe sale en la tele al momento.

**El salvapantallas no salta.** Mientras haya alguien en la sala o una partida a medias, la tele pide al navegador que no apague la pantalla. Funciona en `http://localhost` y con HTTPS (el servidor de Jan), con la pestaña de la tele a la vista. Si abrís la tele con `http://192.168…`, el navegador no deja.

**¿Qué versión tiene el servidor?** Arriba a la izquierda de la tele sale, muy pequeñito, algo como `v·e57a7b · 21/12 23:17`: una huella del código y cuándo arrancó el servidor. El mismo código da el mismo número en cualquier PC: si en tu PC (con lo último de `main`) y en el servidor de Jan sale igual, el servidor ya está al día.

**Probar sin móviles:** abre varias pestañas en `http://localhost:3000` y cada una hará de jugador.

### 🌍 Jugar por internet (cada uno desde su casa)
El juego está siempre encendido en el servidor de Jan, con HTTPS:

- 📺 **Tele:** https://server.tailf22772.ts.net/tele
- 📱 **Móviles:** https://server.tailf22772.ts.net (o escanead el QR de la tele)

Abre la tele **desde esa dirección** (no desde `localhost`), así el QR y la dirección que enseña son los buenos.

#### 🔄 Cuándo se pone la versión nueva
El servidor de Jan se actualiza solo cuando se junta algo en `main`, pero **nunca en mitad de una partida** (⚠️ pendiente de que Jan confirme los detalles en el issue #28):

1. Más o menos **cada minuto** mira si hay algo nuevo en `main`.
2. Si lo hay, pregunta al juego si hay alguna sala en uso (`/api/salas`). Una sala está en uso si **la tele o algún móvil** tiene el juego abierto.
3. **Solo si no hay ninguna**, descarga lo nuevo y reinicia el juego (tarda unos segundos). Si hay alguien, lo vuelve a mirar al minuto siguiente.
4. **Las páginas no se recargan solas.** Como solo se actualiza cuando nadie tiene el juego abierto, la próxima vez que abráis la tele o el móvil ya sale la versión nueva. Si tenéis una pestaña vieja abierta de antes, recargadla (F5).

⚠️ Si al acabar de jugar dejáis la tele o algún móvil con el juego abierto, **la actualización espera** hasta que lo cerréis.

Las preguntas y frases que guardéis con los editores **no se pierden** al actualizar (están en un volumen de Docker aparte).

Para montarlo en otro servidor: `docker compose up -d --build` (el puerto se cambia con `PUERTO_JUEGO` en un archivo `.env`).

### ✏️ Editar preguntas y frases
Los juegos de preguntas y frases tienen editor: **⚙️ Configurar partida → 🧩 Minijuegos** y el botón amarillo de cada juego.

- **Quiz Party** → ✏️ Editar preguntas (`/editor-quiz/`)
- **Yo nunca**, **¿Quién es más probable…?**, **Ruleta de retos**, **Foto reto**, **Móvil en la frente**, **¿Quién soy?**, **¿Qué prefieres?**, **El precio justo** y **Dibuja y adivina** → ✏️ Editar frases/preguntas/retos/palabras/personajes/dilemas/precios (`/editor-frases/`). Se pueden añadir, cambiar y quitar frases (también las que vienen con el juego).

**¿Quién puede editar?**
- **Desde el PC donde corre el servidor** (`localhost`): siempre, sin clave.
- **Desde fuera** (el servidor de Jan, un móvil…): pide una **clave**. Te la da quien lleva el servidor; él la pone en su archivo `.env` con la línea `CLAVE_EDITOR=la-clave` y reinicia (`docker compose up -d --build`). Sin esa línea, desde fuera no se puede editar.
- La clave **nunca** se sube al repo: se pasa por privado.

**¿Dónde se guarda?** En la carpeta `datos/` del servidor, que **no está en git**: cada servidor tiene sus propias preguntas y frases, y actualizar el juego no las borra. Lo que viene con el juego (los archivos `.js` y `personalizadas.json`) sigue en git.

### Si los móviles no consiguen entrar
- La primera vez que arrancas, **Windows pregunta si deja que Node.js use la red**: marca **"Redes privadas"** y acepta.
- Si dijiste que no, busca en Windows **"Permitir una aplicación a través del Firewall"** y activa **Node.js** en "Privada".
- Comprueba que el WiFi de casa está configurado como **red privada** en Windows (no "pública").
- Algunas redes (de institutos, de bibliotecas…) no dejan que los dispositivos se vean entre sí. En casa no suele haber problema.

---

## 🕹️ Minijuegos

Todos los minijuegos del juego, explicados. **Si haces uno, añade aquí su ficha** (hay un modelo al final de esta sección).

| Minijuego | Hecho por | Jugadores | Se juega | Mando del móvil | Dura |
|---|---|---|---|---|---|
| 🛒 [Carrito de supermercado](#-carrito-de-supermercado) | Ian | 2–8 | Individual | Joystick | 55 s |
| ⚖️ [No lo sueltes](#️-no-lo-sueltes) | Ian | 2–8 | Individual | Inclinar el móvil | 45 s |
| 🎧 [Adivina el opening](#-adivina-el-opening) 🍺 | Aaron | 1–8 | Individual | Botones (4 animes) | 6 openings |
| 🎮 [Adivina el videojuego](#-adivina-el-videojuego) 🍺 | Aaron | 1–8 | Individual | Botones (4 videojuegos) | 6 videojuegos |
| 🎨 [Dibuja y adivina](#-dibuja-y-adivina) 🍺 | Aaron | 2–8 (mejor 3+) | Individual (por turnos) | Dibujar y escribir | Un dibujo cada uno |
| 📷 [Foto reto](#-foto-reto) 🍺 | Aaron | 3–8 | Individual | Cámara del móvil | 3 fotos |
| 📱 [Móvil en la frente](#-móvil-en-la-frente) | Aaron | 2–8 (mejor 4+) | Equipos (2, 3 o 4) o individual | Móvil en la frente | 45 s por turno |
| 🚦 [Luz verde, luz roja](#-luz-verde-luz-roja) 🍺 | Aaron | 2–8 | Individual | Agitar el móvil | 2 carreras |
| 🤔 [¿Quién soy?](#-quién-soy) 🍺 | Aaron | 2–8 (mejor 3+) | Individual (por turnos) | Botones (sí / no) | Hasta 6 min |
| 🔀 [¿Qué prefieres?](#-qué-prefieres) 🍺 | Aaron | 3–8 | Individual | Botones (dos opciones) | 2–3 min |
| 🤠 [Duelo del oeste](#-duelo-del-oeste) 🍺 | Aaron | 2–8 | Individual (por duelos) | Levantar el móvil | 1–3 min |
| 🛒 [El precio justo](#-el-precio-justo) 🍺 | Aaron | 2–8 | Individual | Escribir un número | 2–3 min |
| ⚽ [Fútbol gigante](#-fútbol-gigante) 🍺 | Aaron | 2–8 | Individual o equipos (2) | Joystick y un botón | 90 s de juego |
| 🪢 [Tirar la cuerda](#-tirar-la-cuerda) | Aaron | 2–8 | Solo equipos (2, 3 o 4) | Un botón | Hasta 30 s |
| 🏗️ [Construid la torre](#️-construid-la-torre) | Aaron | 1–8 | Individual o equipos (2, 3 o 4) | Un botón (por turnos) | 60 s |
| ❓ [Quiz Party](#-quiz-party) | Aaron | 1–8 | Individual o equipos (2, 3 o 4) | Botones (A, B, C, D) | 5 preguntas |
| 👉 [¿Quién es más probable que…?](#-quién-es-más-probable-que) 🍺 | Aaron | 3–8 | Individual | Botones (votar) | 5 preguntas |
| 🙊 [Yo nunca](#-yo-nunca) 🍺 | Aaron | 2–8 | Individual | Botones (sí / no) | 6 frases |
| ⚡ [Reflejos](#-reflejos) 🍺 | Aaron | 2–8 | Individual | Un botón | 5 rondas |
| 🃏 [Más alto o más bajo](#-más-alto-o-más-bajo) 🍺 | Aaron | 2–8 | Individual (por turnos) | Botones | 2–3 vueltas |
| 🎡 [Ruleta de retos](#-ruleta-de-retos) 🍺 | Aaron | 2–8 | Individual | Botones (hecho / me rajo, votar) | 4 retos |

> En **modo equipos** también salen los minijuegos individuales: cada equipo gana la **media** de lo que hacen sus jugadores.

### 🛒 Carrito de supermercado
*Hecho por Ian · 2 a 8 jugadores · individual · `carrito-super`*

Carrera de carritos por el súper. Cada jugador tiene su pasillo en la tele, con las mismas cosas en el mismo sitio (cambian en cada partida).

- **Cómo se juega:** con el joystick, **arriba para acelerar** y a los lados para moverte. Sin tocar nada, el carrito avanza despacio.
- **Cuidado con:** las **cajas** 📦. Si chocas, frenas de golpe.
- **Recoge:** la comida que hay por el camino (🍎 🥛 🍞 🧀 🍓 🥕 🍪).
- **Puntos:** 5 por cada producto, hasta 25 por lo lejos que llegues, 25 más si cruzas la meta y −2 por cada caja.
- **Se acaba:** cuando todos llegan a la meta o a los 55 segundos.

### ⚖️ No lo sueltes
*Hecho por Ian · 2 a 8 jugadores · individual · `no-lo-sueltes`*

Cada jugador lleva un plato encima de un palo, como en el circo, con su personaje rodando por arriba. ¡Que no se caiga!

- **Cómo se juega:** **inclina el móvil** para inclinar el plato (la primera vez, algunos móviles piden permiso: sale un botón para tocarlo). Tienes 5 segundos para prepararte; la postura en la que tengas el móvil al empezar cuenta como «recto». Si te caes del plato, estás fuera.
- **El viento 💨:** empuja a todos hacia el mismo lado, va cambiando y cada vez sopla más. No vale quedarse quieto.
- **Puntos:** 2 por cada segundo que aguantas (como mucho, 90).
- **Se acaba:** cuando se caen todos o a los 45 segundos.
- **Ojo:** el sensor del móvil solo funciona con **HTTPS**, o sea, jugando en el [servidor de Jan](#-jugar-por-internet-cada-uno-desde-su-casa). En casa con `http://192.168…` sale un joystick y el plato se inclina con el dedo.

### 🎧 Adivina el opening
*Hecho por Aaron · 1 a 8 jugadores · individual · 🍺 de beber · 🌐 necesita internet · `adivina-opening`*

Suena el opening de un anime en la tele y hay que decir de cuál es.

- **Cómo se juega:** en el móvil salen **4 animes**: toca el bueno (los otros tres son del mismo estilo o época). Tienes 20 segundos (la barra de la tele se va vaciando) y solo un intento; si contestáis todos antes, no hace falta esperar. Al acabar, la tele dice el anime y cómo se llama la canción.
- **Puntos:** según el orden en que aciertas: 20, 17, 14, 12, 10, 8, 6 y 5.
- **Quién bebe 🍺:** quien falla o no contesta.
- **Se acaba:** a los 6 openings.
- **No se repite:** la tele recuerda los animes que ya han sonado y no los vuelve a poner hasta que casi no quedan más.
- **Añadir animes:** en `public/minijuegos/adivina-opening/animes.js`, una línea por anime, en su grupo (arriba del archivo pone cómo).
- **De dónde sale la música:** de [AnimeThemes](https://animethemes.moe), una web de fans, gratis y sin clave, que se puede usar mientras no se gane dinero. Deja hacer **90 consultas por minuto** y el juego hace **una por partida**.
- **Ojo:** sin internet no sale en la partida. Si la música deja de llegar a medias, lo dice y pasa al siguiente juego.

### 🎮 Adivina el videojuego
*Hecho por Aaron · 1 a 8 jugadores · individual · 🍺 de beber · 🌐 necesita internet · `adivina-videojuego`*

En la tele sale una captura de un videojuego **muy censurada**, que se va aclarando poco a poco. ¿Cuál es?

- **Cómo se juega:** en el móvil salen **4 videojuegos**: toca el bueno (los otros tres son del mismo tipo y de una época parecida). Tienes 20 segundos y solo un intento; si contestáis todos antes, no hace falta esperar.
- **Puntos:** cuanto antes aciertas, más: de 20 a 5. La tele enseña cuánto vale en cada momento.
- **Quién bebe 🍺:** quien falla o no contesta.
- **Se acaba:** a los 6 videojuegos.
- **No se repite:** la tele recuerda los que ya han salido y no los vuelve a poner hasta que casi no quedan más.
- **Añadir videojuegos:** en `public/minijuegos/adivina-videojuego/videojuegos.js`, una línea por juego, en su grupo (arriba del archivo pone cómo). Hay desde recreativas hasta PlayStation 3 y Wii U; de consolas más nuevas, la colección casi no tiene.
- **De dónde salen las imágenes:** de [libretro-thumbnails](https://github.com/libretro-thumbnails/libretro-thumbnails), la colección de capturas de RetroArch, sin clave. No se guardan en el proyecto: la tele las carga al jugar. La colección no dice con qué condiciones se pueden usar y los juegos son de sus compañías, así que esto es solo para jugar entre amigos.
- **Ojo:** sin internet no sale en la partida. Si las imágenes dejan de llegar, lo dice y pasa al siguiente juego.

### 🎨 Dibuja y adivina
*Hecho por Aaron · 2 a 8 jugadores (mejor 3 o más) · individual · 🍺 de beber · `dibuja-adivina`*

Uno dibuja con el dedo en el móvil, el dibujo sale **en directo en la tele** y los demás escriben qué es.

- **Cómo se juega:** al artista le salen **3 palabras** y elige una (10 segundos). Los demás escriben todas las veces que quieran. Los fallos salen en la tele; si te falta poco, tu móvil te dice **«🔥 ¡Casi!»**.
- **Vale escribirlo de cualquier manera:** dan igual las tildes, las mayúsculas, el artículo y el plural.
- **Pistas:** la tele enseña cuántas letras tiene y va destapando algunas: a la mitad del tiempo y al final.
- **Quién bebe 🍺:** los que no lo aciertan. Si lo aciertan todos, el **último**. Si no lo acierta nadie, **el artista**.
- **Al final** se vota el **peor dibujo** en el móvil, y bebe quien lo ha hecho (hacen falta 3 dibujos).
- **Puntos:** cuanto antes aciertas, más ganas. El artista gana más cuanta más gente lo acierta.
- **Se acaba:** cuando ha dibujado todo el mundo (si sois 2, dos veces cada uno). Hay entre 50 y 70 segundos por dibujo, según cuántos seáis; cuando alguien acierta, a los demás les quedan 20 como mucho.
- **Vuestras palabras:** con el botón **✏️ Editar palabras** de ⚙️ Configurar. Si algo se puede decir de varias formas, separadlas con `/` (*«móvil / teléfono»*). Las 225 que vienen con el juego están en `palabras.js`.

### 📷 Foto reto
*Hecho por Aaron · 3 a 8 jugadores · individual · 🍺 de beber · `foto-reto`*

La tele pide una foto (*«Cara de haber roto algo caro»*, *«🔎 El objeto más feo de la casa»*) y hay que hacerla con el móvil **a contrarreloj**: el tictac va cada vez más deprisa.

- **Cómo se juega:** tenéis **30 segundos**. La foto se manda sola al hacerla y se puede **🔁 Repetir** mientras quede tiempo (vale la última). Cuando están todas, quedan 4 segundos.
- **La votación:** las fotos se descubren en la tele de una en una y cada uno vota la mejor en el móvil. La tuya no la puedes votar.
- **Puntos:** 8 por mandar la foto y hasta 25 más según los votos.
- **Quién bebe 🍺:** quien no manda foto y quien se queda sin ningún voto.
- **Se acaba:** a las 3 fotos. Al final salen otra vez las ganadoras.
- **La cámara:** con HTTPS (el servidor de Jan) se ve dentro del juego; la primera vez, el móvil pide permiso. Jugando en casa por WiFi (`http://`) los navegadores no dejan: sale un botón que abre la cámara normal del móvil.
- **Las fotos no se guardan:** van del móvil a la tele y se borran al acabar el juego.
- **Vuestros retos:** con el botón **✏️ Editar retos** de ⚙️ Configurar. Los que empiezan por 🔎 abren la cámara de atrás; los demás, la de delante. Los 64 que vienen con el juego están en `retos.js`.

### 📱 Móvil en la frente
*Hecho por Aaron · 2 a 8 jugadores (mejor 4 o más) · por equipos o individual · `movil-frente`*

Uno se pone el móvil en la frente, con una palabra que él no ve, y su equipo le da pistas sin decirla. **Primero juega un equipo y después el otro: gana quien acierte más.**

- **Cómo se juega:** a quien le toca elige un mazo (pelis, famosos, animales, mímica…), pulsa **«¡Listo!»** y se pone el móvil tumbado en la frente, con la pantalla hacia los demás. Tiene **45 segundos**.
- **¿La sabe?** Agacha la cabeza y sale otra. **¿Pasa?** Mira al techo. Entre una y otra, hay que volver a mirar al frente.
- **Los demás** ven la palabra en su móvil: los de su equipo, para dar pistas; los rivales, para vigilar que nadie la diga. En el mazo 🤫 **Mímica** no se puede hablar.
- **Quién juega contra quién:** por equipos, los de la partida. En individual, si sois 4 o más se hacen dos equipos al azar; si sois 2 o 3, cada uno por su cuenta y los demás le dan las pistas.
- **Turnos:** con 2 equipos, dos turnos cada uno (cambia quien se pone el móvil); con más, uno.
- **Puntos:** 12 por acierto (si hay dos turnos, la media).
- **Si el móvil no nota que se inclina:** pasa jugando en casa por WiFi (`http://`) o si no se da permiso. Entonces, a los que dan pistas les salen los botones **«✅ ¡Acertada!»** y **«❌ Pasar»**. En casa la pantalla de la frente también se puede apagar sola: la palabra sigue en los otros móviles.
- **Vuestras palabras:** con el botón **✏️ Editar palabras** de ⚙️ Configurar. Empezadlas con el emoji de su mazo (*«🎬 Titanic»*); sin emoji, van al mazo «Las vuestras» (sale cuando hay 12). Las 320 que vienen con el juego están en `palabras.js`.

### 🚦 Luz verde, luz roja
*Hecho por Aaron · 2 a 8 jugadores · individual · 🍺 de beber · `luz-verde`*

Una carrera hasta la meta con un semáforo que vigila. Con la luz verde duerme: **agita el móvil** y tu muñeco corre. Con la roja abre los ojos: **¡ni te muevas!**

- **Cómo se juega:** cuanto más fuerte agitas, más corres. Al ponerse en rojo tienes menos de un segundo para frenar; si después te mueves, estás **eliminado** de esa carrera.
- **Ojo con los amagos:** a veces abre un poco los ojos, pero la luz sigue verde.
- **Se acaba:** a las 2 carreras, de 50 segundos como mucho. En la segunda vuelven a correr todos.
- **Puntos:** en cada carrera, de 50 a 20 según el puesto. Quien no llega gana unos pocos por lo que ha avanzado.
- **Quién bebe 🍺:** a quien pillan y quien no llega a la meta.
- **Si el móvil no tiene sensor:** pasa jugando en casa por WiFi (`http://`) o si no se da permiso. Entonces se corre **tocando la pantalla muy rápido**, y con la luz roja no se puede tocar.

### 🤔 ¿Quién soy?
*Hecho por Aaron · 2 a 8 jugadores (mejor 3 o más) · individual, por turnos · 🍺 de beber · `quien-soy`*

Todos saben quién eres menos tú. Haz preguntas de **sí o no** hasta que lo adivines.

- **La temática:** la votáis en el móvil: ⭐ famosos, 🎬 personajes, 🎮 videojuegos y anime, 🐔 animales, 📦 objetos, 🥘 comida, 🌍 sitios, 👤 profesiones o 🎲 de todo. Hay 400 personajes, 50 de cada.
- **¡No mires!** La tele dice a quién le toca darse la vuelta, y enseña su personaje 5 segundos a los demás. Así con todos.
- **Tu turno:** pregunta en voz alta «¿Soy…?». Los demás contestan desde el móvil (basta con uno): **Sí** y sigues preguntando (hasta 3 seguidas); **No** y le toca a otro. Si dices quién eres, pulsan **¡Lo ha acertado!**
- **Por si se os olvida:** a los demás les sale tu personaje en el móvil mientras preguntas.
- **Puntos:** 100 el primero que lo adivina, 88 el segundo, 76 el tercero…
- **Quién bebe 🍺:** quien se quede sin adivinarlo.
- **Se acaba:** cuando solo queda uno, o a los 6 minutos.
- **Si se va alguien:** se le espera 7 segundos en su turno; si no, se lo salta hasta que vuelva.
- **Vuestros personajes:** con **✏️ Editar personajes** en ⚙️ Configurar. Empezadlos por el emoji de su temática (`🐔 Pingüino`).

### 🔀 ¿Qué prefieres?
*Hecho por Aaron · 3 a 8 jugadores · individual · 🍺 de beber · `que-prefieres`*

Dos opciones, a cuál peor. Cada uno vota en secreto en su móvil y luego se ve quién ha votado qué.

- **Una partida:** 8 dilemas de una lista de 98, con 15 segundos para votar.
- **Puntos:** 12 por estar con la mayoría y 6 a todos si hay empate.
- **Quién bebe 🍺:** la minoría. Si empatan, todos. Si estáis todos de acuerdo, nadie. Quien no vota, también bebe.
- **Al final** sale el más rarito del grupo: quien más veces se ha quedado en minoría.
- **Vuestros dilemas:** con **✏️ Editar dilemas** en ⚙️ Configurar. Las dos opciones van separadas por una barra con espacios: `Vivir sin café / Vivir sin chocolate`.

### 🤠 Duelo del oeste
*Hecho por Aaron · 2 a 8 jugadores · individual, por duelos · 🍺 de beber · `duelo-oeste`*

Uno contra uno: el móvil es la pistola y gana el más rápido.

- **Cómo se dispara:** baja el brazo con el móvil mirando al suelo. Cuando la tele diga **«¡YA!»**, ¡levántalo!
- **¡Ojo!** Antes la tele puede gritar «¡YATE!», «¡YOGUR!» o «¡LLAMA!». Quien levanta el móvil antes de tiempo, pierde.
- **Los demás apuestan** en su móvil quién va a ganar.
- **Con 4 o más** es un torneo: quien pierde, cae. Con 3 se baten todos contra todos y con 2, al mejor de tres.
- **Puntos:** en el torneo, 100 el campeón, 75 el finalista, 50 en semifinales y 25 antes. Con 2 o 3 jugadores, 20 y 40 más por duelo ganado. Y 5 por apuesta acertada.
- **Quién bebe 🍺:** el que pierde y los que habían apostado por él.
- **Sin sensor** (o sin HTTPS): si a uno de los dos no le va, ese duelo se hace tocando la pantalla, los dos igual.
- **Si alguien se va** en pleno duelo, se le espera 10 segundos; si no vuelve, pierde.

### 🛒 El precio justo
*Hecho por Aaron · 2 a 8 jugadores · individual · 🍺 de beber · `precio-justo`*

Un fichaje, una multa, un plátano pegado a la pared… ¿Cuánto costó? Escribe tu precio en el móvil.

- **Una partida:** 5 precios de una lista de 66, con 30 segundos para cada uno. ¡Fíjate en si son millones!
- **Puntos:** 20 el que más se acerca, 0 el que más se aleja y los demás, en medio.
- **Quién bebe 🍺:** el que más se aleja y quien no contesta. Si alguien lo clava (a menos de un 1 %), elige quién más bebe.
- **Las fotos** se buscan solas en Wikipedia mientras se juega. Sin internet, sale sin foto.
- **Los precios** que vienen son de los que no cambian (lo que costó algo en su día, multas…).
- **Los vuestros:** con **✏️ Editar precios** en ⚙️ Configurar: `La caña del bar de abajo = 1,80 €`. Si queréis foto, el título del artículo de Wikipedia detrás de una barra: `Una PS5 = 499,99 € | PlayStation 5`.

### ⚽ Fútbol gigante
*Hecho por Aaron · 2 a 8 jugadores · individual o por equipos (2) · `futbol-gigante`*

Un partido en **3D** con un balón más grande que los jugadores. El campo tiene vallas: el balón rebota y nunca sale fuera.

- **Cómo se juega:** con el **joystick** corres y con **"⚽ ¡Chuta!"** pegas al balón. Si no hay balón cerca, das un empujón que **tumba a los rivales** un momento.
- **Equipos:** en modo individual, la tele hace dos equipos al azar solo para este juego. Si un equipo tiene menos gente, sus jugadores corren un poco más.
- **Sorpresas:** tres veces por partido pasa algo durante 10 segundos: 🧊 campo helado, ⚽⚽ dos balones, 🤏 balón enano o 🎈 balón globo.
- **Sitios:** cada partido sale uno al azar: ☀️ estadio, 🌙 estadio de noche, 🏖️ playa o 🛋️ salón (sois juguetes en una alfombra). Nunca el mismo dos veces seguidas.
- **Beber 🍺:** en cada gol, bebe el equipo que lo recibe.
- **Puntos:** el equipo que gana se lleva 100 y el que pierde, 30. Si hay empate, 50 cada uno. En individual, quien marca suma 10 más por gol.
- **Se acaba:** a los 90 segundos (el tiempo se para en los goles) o cuando un equipo mete 5. Si hay empate, **gol de oro**: quien marque gana, con 30 segundos como mucho.

### 🪢 Tirar la cuerda
*Hecho por Aaron · 2 a 8 jugadores · solo por equipos (2, 3 o 4) · `tirar-cuerda`*

Cada equipo tira de su cuerda y en el centro hay un nudo. Con 2 equipos es el tira y afloja de toda la vida; con 3 o 4, las cuerdas salen en estrella.

- **Cómo se juega:** en el móvil sale un botón enorme del color de tu equipo. **Pulsa "¡TIRA!" lo más rápido que puedas**: cada tirón acerca el nudo a tu equipo.
- **Justo para todos:** cuenta lo rápido que pulsáis **de media**, no cuántos sois. Un equipo de 3 no gana a uno de 2 solo por ser más.
- **Puntos:** el equipo que gana se lleva 100; el 2º, 40, y el 3º, 20. Si se acaba el tiempo con los equipos igualados, es empate y los primeros se llevan 50.
- **Se acaba:** cuando un equipo arrastra el nudo hasta **su raya** o a los 30 segundos (entonces gana el que lo tenga más cerca).
### 🏗️ Construid la torre
*Hecho por Aaron · 1 a 8 jugadores · individual o por equipos (2, 3 o 4) · `construir-torre`*

Cada equipo (o cada jugador, en individual) construye su torre en su trozo de pantalla. Arriba, cada uno maneja una grúa que mueve el bloque de lado a lado. Si subís mucho, se hace de noche 🌙.

- **Cómo se juega:** por **turnos**: al que le toca le sale **"⬇️ ¡SUELTA!"** en el móvil (los demás ven de quién es el turno). Pulsa cuando el bloque esté justo encima de la torre.
- **Ojo con lo que sobresale:** se corta y se cae, y la torre se va estrechando. Si lo clavas: **¡Perfecto!** y no pierdes nada.
- **Vidas:** si el bloque no toca la torre, pierdes una ❤️. Con 3 fallos, vuestra torre se acaba. Si no pulsas en 5 segundos, se suelta solo.
- **Cada vez más difícil:** cuanto más alta la torre, más rápido se mueve la grúa.
- **Puntos:** la torre más alta se lleva 100, y las demás, en proporción (la mitad de pisos, 50).
- **Se acaba:** a los 60 segundos o cuando todas las torres se quedan sin vidas.
### ❓ Quiz Party
*Hecho por Aaron · 1 a 8 jugadores · individual o equipos · `quiz`*

Concurso de 5 preguntas de una temática: Películas, Anime, Videojuegos, Cultura general o España.

- **Cómo se juega:** la pregunta y las respuestas salen en la tele, y en el móvil pulsas la letra.
- **La temática:** sale una al azar. En ⚙️ Configurar → **❓ Quiz** elegís cuáles entran y si las votan los jugadores.
- **Las preguntas:** 4 clásicas y 1 especial. En uno de cada tres Quiz, la especial es una **pixelada**; en los demás, de otro tipo (emojis, frase, verdadero o falso, memoria, imagen o silueta).
- **La pixelada:** una portada, un personaje, un lugar… con cuadros enormes que se van haciendo pequeños. Las imágenes se buscan en Wikipedia, así que hace falta internet; si no hay, sale otra clásica.
- **Puntos:** 20 por acierto. En la pixelada, según el orden en que acertáis: 20, 17, 14, 12, 10, 8, 6 y 5.
- **Vuestras preguntas:** las clásicas, con el botón **✏️ Editar preguntas** de ⚙️ Configurar. Las pixeladas están en las listas `pixeladas` de `formatos.js`.

### 👉 ¿Quién es más probable que…?
*Hecho por Aaron · 3 a 8 jugadores · individual · 🍺 de beber · `quien-es-mas-probable`*

La tele hace una pregunta (*«¿Quién es más probable que… acabe llorando esta noche?»*) y cada uno vota a un amigo en su móvil.

- **Cómo se juega:** vota a quien más pegue con la frase (vale votarte a ti). La tele marca con ✅ quién ha votado, pero no a quién… hasta el final.
- **Quién bebe 🍺:** el más votado (si hay empate, todos los empatados). La tele enseña quién ha votado a quién.
- **Puntos:** 20 cada vez que votas a uno de los que beben (piensas como el grupo).
- **Se acaba:** después de 5 preguntas (20 segundos para votar cada una).
- **Vuestras preguntas:** con el botón **✏️ Editar preguntas** de ⚙️ Configurar (ver «✏️ Editar preguntas y frases» en «🎮 Jugar»). ¡Meted las bromas del grupo! Las que vienen con el juego están en `preguntas.js`.
### 🙊 Yo nunca
*Hecho por Aaron · 2 a 8 jugadores · individual · 🍺 de beber · `yo-nunca`*

La tele dice una frase (*«Yo nunca he… mentido para no ir a un plan»*) y cada uno contesta en el móvil.

- **Cómo se juega:** pulsa **«🍺 Yo sí»** si lo has hecho o **«😇 Yo nunca»** si no. En la tele, la tarjeta de cada uno se pone amarilla cuando contesta.
- **Quién bebe 🍺:** los que han dicho que sí. La tele los enseña a todos… ¡y quien no contesta a tiempo también bebe!
- **Puntos:** 20 por cada «Yo sí» (premio a la sinceridad).
- **Se acaba:** después de 6 frases (15 segundos cada una). Al final, la tele dice quién es **el más pecador** de la noche 😈.
- **Vuestras frases:** con el botón **✏️ Editar frases** de ⚙️ Configurar (ver «✏️ Editar preguntas y frases» en «🎮 Jugar»). Las que vienen con el juego están en `frases.js`.
### ⚡ Reflejos
*Hecho por Aaron · 2 a 8 jugadores · individual · 🍺 de beber · `reflejos`*

En la tele hay un botón con cara de pocos amigos y todo está en rojo. En un momento al azar la pantalla entera se pone **verde**… ¡y hay que pulsar!

- **Cómo se juega:** el botón **«⚡ ¡YA!»** ya está en el móvil desde el principio. Púlsalo en cuanto la tele se ponga verde.
- **Trampa:** a veces la tele se pone **amarilla** un momento antes. ¡No piques!
- **Quién bebe 🍺:** si pulsas antes de tiempo, **2 sorbos**. El más lento de la ronda (o quien no pulsa), **1 sorbo**.
- **Puntos por ronda:** 30 el más rápido, 20 el segundo y 10 el tercero.
- **Se acaba:** después de 5 rondas. El tiempo incluye lo que tarda el WiFi, más o menos igual para todos.
### 🃏 Más alto o más bajo
*Hecho por Aaron · 2 a 8 jugadores · individual, por turnos · 🍺 de beber · `mas-alto-mas-bajo`*

En la tele hay una carta boca arriba (del As al Rey). ¿La siguiente será más alta o más baja?

- **Cómo se juega:** por turnos. Al que le toca le salen dos botones en el móvil: **«⬆️ Más alta»** o **«⬇️ Más baja»**. Si no elige en 10 segundos, elige el juego al azar.
- **La cadena 🔥:** cada acierto alarga la cadena y el turno pasa al siguiente.
- **Quién bebe 🍺:** si fallas (o sale la misma carta), bebes **tantos sorbos como cartas llevaba la cadena** (mínimo 1, máximo 5), y la cadena vuelve a 0.
- **Puntos:** cada acierto vale 10 por la longitud de la cadena (10, 20, 30…).
- **Se acaba:** después de 3 vueltas (2 si sois más de 4). As = 1, J = 11, Q = 12, K = 13.
### 🎡 Ruleta de retos
*Hecho por Aaron · 2 a 8 jugadores · individual · 🍺 de beber · `ruleta-retos`*

La tele gira una ruleta con las caras de todos, elige a uno y le pone un reto (*«Habla como un robot hasta tu próximo turno»*).

- **Cómo se juega:** el elegido tiene en el móvil **«✅ ¡Hecho!»** y **«🍺 Me rajo»**. Tiene 60 segundos. La ruleta va eligiendo a los que menos han salido.
- **Si dice que lo ha hecho:** los demás votan **«👍 Vale»** o **«👎 No vale»** (no se ve qué vota cada uno hasta el final).
- **Quién bebe 🍺:** si se raja, **3 sorbos**. Si la mayoría dice que no vale, **2 sorbos**. Si vale, **+50 puntos** y **reparte 2 sorbos** a quien quiera.
- **Se acaba:** después de 4 retos.
- **Vuestros retos:** con el botón **✏️ Editar retos** de ⚙️ Configurar (ver «✏️ Editar preguntas y frases» en «🎮 Jugar»). Que sean para reírse, nada peligroso. Los que vienen con el juego están en `retos.js`.

### 📐 Plantillas (ejemplos para copiar)
No son juegos de verdad: son ejemplos cortos y muy comentados para empezar el tuyo. No salen en la partida; si quieres ver una en marcha, añádela un momento a `lista.js`.

| Plantilla | Para aprender | Qué hace |
|---|---|---|
| `_plantilla-2d` | Un juego con HTML normal y el mando de **botones** | Cada uno elige un número del 1 al 4; si sale el suyo, 100 puntos. |
| `_plantilla-3d` | **3D** (Three.js), **físicas** (Rapier), **joystick** y **equipos** | Cada uno mueve su bola por una plataforma; 100 puntos menos 25 por caída. |
| `_plantilla-dibujo` | El mando de **dibujar** con el dedo | Todos dibujan y la tele lo enseña en directo; 100 puntos por dibujar algo. |

### ✍️ Modelo de ficha (cópialo para tu minijuego)
Añade una fila a la tabla de arriba y una ficha como esta:

```markdown
### 🎯 Nombre del minijuego
*Hecho por Tu nombre · X a Y jugadores · individual / equipos · `nombre-de-la-carpeta`*

Una o dos frases contando de qué va.

- **Cómo se juega:** qué hay que hacer con el móvil.
- **Puntos:** cómo se ganan (y se pierden).
- **Se acaba:** cuándo termina.
- **Ojo:** (si hace falta) algo que haya que saber.
```

---

## 📏 Reglas para todos
Para que todo el juego parezca hecho por la misma persona. Si un pull request no las cumple, se arregla antes de juntarlo.

1. **🎨 Cada minijuego, con su icono.** Un `icono.svg` en su carpeta, con el estilo de los demás (ver «🧩 Crear un minijuego», paso 5). Sin icono sale ❓ y un aviso en ⚙️ Configurar.
2. **🖍️ Colores y letras del juego, no otros.**
   - Colores con las variables: `var(--tinta)` (azul oscuro de los bordes y el texto), `var(--azul)`, `var(--sol)` (amarillo).
   - Bordes con `var(--borde)` y relieve con `var(--relieve)`.
   - Letras: `var(--titulo)` (Lilita One) para títulos y Nunito para el resto.
   - Nada de letras ni librerías bajadas de internet: el juego tiene que funcionar sin conexión.
   - **Los emojis salen con nuestros dibujos.** Escribidlos en el texto como siempre (`'🍺 ¡Bebe!'`) y se cambian solos. Si uno no tiene dibujo, añadidlo en `public/comun/iconos.js` (se ven todos en `/comun/iconos.html`).
3. **🔘 Botones y tarjetas como los del juego.**
   - En la tele, usad las clases que ya hay: `boton`, `boton-principal`, `boton-pequeno` y `tarjeta`.
   - Si hacéis los vuestros: borde gordo azul oscuro, esquinas redondeadas y relieve abajo.
   - **Nada de `<select>`:** la lista que abre la pinta el navegador y queda fea. Usad `crearDesplegable()` de `public/comun/desplegable.js` (con `/comun/estilos/desplegable.css`): funciona igual, pero con nuestro estilo.
4. **🚫 Nada de alertas del navegador** (`alert`, `confirm`, `prompt`): quedan feísimas. En su lugar:
   - un aviso del juego;
   - un botón **«↩️ Deshacer»**;
   - o pedir un segundo toque, como la ✕ del móvil.
5. **📜 Nada de páginas ni de scroll de toda la pantalla.** La tele siempre cabe entera. Si una lista es larga, tiene **su propio scroll dentro** (como Configurar → Minijuegos o el editor de frases).
6. **📱 Responsive siempre.**
   - La tele, de 1280×720 a 4K, y también en vertical: medidas en `vh`/`vw`/`rem`, no en `px`.
   - El móvil, desde 360 px de ancho.
   - Probadlo en varios tamaños antes de subirlo; el **🧪 Modo pruebas** ayuda.
7. **🧩 Los estilos de un minijuego, en su carpeta y con prefijo propio** (`rr-`, `mab-`…), para no pisar los de la tele. Los de la tele, cada uno en el archivo de su pantalla.
8. **✍️ Lo que escriben los jugadores, siempre con `textContent`**, nunca con `innerHTML`.
9. **🔊 Solo suena la tele**, nunca los móviles.
10. **🇪🇸 Todo en español:** código, comentarios y textos. Los textos del juego, cortos y con algún emoji.
11. **📚 Cada minijuego, con su ficha** en la sección «🕹️ Minijuegos» del README.

## 🧩 Crear un minijuego

1. Copia la carpeta `public/minijuegos/_plantilla-2d` (o `_plantilla-3d` si es en 3D).
2. Cambia el nombre de la copia, sin espacios ni tildes: por ejemplo `mi-juego`.
3. Abre `public/minijuegos/lista.js` y añade una línea:
   ```js
   { carpeta: 'mi-juego' },
   ```
4. En el `index.js` de tu minijuego, rellena **para cuántos jugadores es** y si se juega **por equipos**:
   ```js
   jugadores: { min: 2, max: 8 },  // la tele no lo pondrá si hay menos o más gente
   equipos: 'no',                  // 'no' = individual · 'si' = individual o equipos · 'solo' = solo equipos
   ```
   ¿Se bebe en tu juego? No hace falta hacer nada: en modo 🍺 Beber, bebe quien haga menos puntos. Si quieres **reglas propias**, añade `beber: 'Quien falle, bebe 🍺'` y enséñalas **solo si `ctx.beber` es `true`** (en `instrucciones`, nada de beber).

   Un juego individual también vale en modo equipos: cada equipo gana la media de lo que hacen sus jugadores. Si tu juego es de equipos de verdad, mira cómo lo hace la `_plantilla-3d` con `ctx.equipos`. Para dibujar con el dedo, mira la `_plantilla-dibujo`.
5. **Dibuja su icono** (`icono.svg` en la carpeta del minijuego). Es **obligatorio**: cambia el de la plantilla por uno tuyo.

   **🎨 Icono obligatorio:** cada minijuego tiene un `icono.svg` en su carpeta, con el estilo de los demás (míralos de ejemplo):
   - cuadrado, `viewBox="0 0 128 128"`;
   - fondo de **un color vivo propio** (que no se parezca al de otro juego), con esquinas redondeadas (`rx="30"`);
   - dibujo sencillo que se entienda en pequeño, con **bordes gordos** `#152f59` (como el título);
   - sin textos ni letras (no se ven bien en pequeño) y sin imágenes de fuera.
   
   Sale en ⚙️ Configurar y en la pantalla de antes de jugar. Si falta, el juego funciona, pero en ⚙️ Configurar sale con ❓ y «⚠️ Falta su icono.svg».
6. Arranca el juego, abre la tele y usa el **🧪 Modo pruebas** para jugar solo tu minijuego.
7. Durante el minijuego, la tecla **Esc** te devuelve a la sala.
8. Para darle vidilla: `ctx.sonido('go')` suena un efecto, `ctx.musica(...)` cambia la música de fondo y `ctx.confeti()` lanza confeti. Tienes todos los detalles en CLAUDE.md.
9. Cuando esté listo, **añade su ficha** en la sección [🕹️ Minijuegos](#️-minijuegos) de este README, en el mismo pull request.

Las plantillas están muy comentadas: léelas para entender cada parte. Si usas Claude Code, puedes pedirle *"crea un minijuego nuevo a partir de la plantilla 3D que haga…"*.

**Para ver los errores:** en la tele, pulsa **F12** y mira la pestaña **Console**.

---

## 👥 Trabajar en equipo con GitHub

Así no nos pisamos el trabajo los unos a los otros:

### Cada vez que vayas a ponerte a trabajar
```powershell
git checkout main
git pull
```
(Esto descarga lo último que han subido los demás.)

### 1. Crea una rama para lo que vas a hacer
Una rama es una "copia" del proyecto donde haces tus cambios sin romper lo de los demás:
```powershell
git checkout -b minijuego-mi-juego
```

### 2. Trabaja y guarda tus cambios (commit)
Cuando algo funcione, guárdalo con un mensaje que explique qué has hecho:
```powershell
git add .
git commit -m "Añado el minijuego mi-juego"
```

### 3. Sube tu rama a GitHub
```powershell
git push -u origin minijuego-mi-juego
```

### 4. Pide que lo junten (pull request)
1. Entra en https://github.com/aaronlp24/juego-party
2. Saldrá un aviso amarillo con el botón **"Compare & pull request"**: púlsalo.
3. Explica qué has hecho y pulsa **"Create pull request"**.
4. **Otro del grupo** lo revisa, lo prueba y pulsa **"Merge"**. Ya está en el juego.

### Reglas del equipo
- **Nunca trabajes directamente en `main`.** Siempre en tu rama.
- **Cada uno trabaja en sus carpetas.** Los archivos compartidos (`server.js`, `public/tele/`, `public/movil/`, `public/comun/`) los toca solo el responsable de esa parte. Si necesitas un cambio ahí, pídeselo o abre una tarea (issue).
- **Haz commits pequeños y a menudo.** Es mejor que un commit gigante al final.
- **Antes de subir, prueba que el juego arranca.**

### Tareas
Las tareas están en la pestaña **[Issues](https://github.com/aaronlp24/juego-party/issues)** del repositorio. Coge una, asígnatela (**Assignees → assign yourself**) y cuando la termines, ciérrala desde tu pull request escribiendo `Closes #número` en la descripción.

---

## 🗂️ Estructura del proyecto

```
server.js                 ← servidor (solo pasa mensajes)
public/
  tele.html, tele/        ← pantalla grande: fases, marcador, podio
    configuracion.js      ← ⚙️ configurar partida
    equipos.js            ← modo por equipos
    sonido.js, efectos.js ← sonido, confeti y animaciones
  sonidos/                ← sonidos comunes (provisionales: ¡cambiadlos por los buenos!)
  avatares/               ← imágenes de los avatares (provisionales: ¡cambiadlas por las buenas!)
  movil.html, movil/      ← mandos del móvil
    mandos/               ← un archivo por tipo de mando
    foto-avatar.js        ← la foto de tu cara al entrar (no se guarda en el servidor)
  comun/colores.js        ← colores de los jugadores
  comun/dibujo.js         ← pintar los dibujos del móvil en la tele
  comun/avatares.js       ← lista de avatares (para añadir o quitar uno, aquí)
  comun/fondo-juego.js    ← fondo con dibujos en movimiento para los minijuegos
  minijuegos/
    lista.js              ← qué minijuegos salen en el juego
    _plantilla-2d/        ← plantilla para copiar
    _plantilla-3d/        ← plantilla 3D para copiar
    _plantilla-dibujo/    ← ejemplo del mando de dibujar con el dedo
```

## 🛠️ Tecnología
- **Servidor:** Node.js + Express + Socket.IO
- **Tele y móviles:** HTML + CSS + JavaScript (sin compilar nada)
- **3D:** Three.js + Rapier (físicas)
- **Sonido:** Howler.js (solo suena la tele). Arriba a la derecha, dos botones: 🎵 quita la **música de fondo** (tecla **M**) y 🔊 quita los **sonidos** (tecla **S**). Las canciones de «Adivina el opening» suenan siempre: sin ellas no se puede jugar
- **Efectos:** canvas-confetti (confeti) y GSAP (animaciones)

## 💡 Comandos útiles
| Comando | Para qué |
|---|---|
| `npm start` | Arrancar el juego |
| `npm run dev` | Arrancar y reiniciar solo si cambias `server.js` |
| `git status` | Ver qué archivos has cambiado |
| `git pull` | Bajarte lo último de los demás |
