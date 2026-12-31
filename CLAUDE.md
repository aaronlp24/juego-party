# Charcadas (antes «Juego Party») — reglas del proyecto

Charcadas (nombre provisional) es un juego party web para 2–8 jugadores: la **tele/PC** es la pantalla principal y los **móviles** son mandos desde el navegador (sin instalar nada). Lo desarrolla un equipo de 5 amigos principiantes: **código y comentarios en español, sencillo y bien comentado**.

## Reglas generales
- **Sin paso de compilación.** HTML + CSS + JavaScript con módulos ES (`import`/`export`). Nada de React/Vue/TypeScript/Vite.
- **Toda la lógica del juego va en la tele.** El servidor solo hace de cartero. El móvil solo envía lo que pulsa el jugador y muestra lo que la tele le dice.
- Las **físicas** de los juegos de acción se calculan **solo en la tele**.
- Cada minijuego vive en **su propia carpeta** y no toca archivos de otros.
- **Archivos compartidos** (no se tocan sin avisar al grupo): `server.js`, `editores/*`, `public/tele.html`, `public/tele/*`, `public/movil.html`, `public/movil/*`, `public/comun/*`, `public/minijuegos/lista.js` (en este último solo se añaden líneas).
- Nunca uses `innerHTML` con texto que venga de jugadores (nombres, respuestas): usa `textContent`.

## 📏 Reglas para todos (estilo y diseño)
Las mismas que en el README. **Síguelas siempre** al escribir código o diseñar pantallas:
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

## Estructura
```
server.js                      ← servidor (Express + Socket.IO), solo cartero
editores/comun.js              ← editores: quién puede editar (local o con CLAVE_EDITOR) y guardar en datos/
editor-quiz/                   ← editor de preguntas del Quiz (/editor-quiz/)
editor-frases/                 ← editor de frases de los juegos de beber (/editor-frases/)
datos/                         ← lo que guardan los editores. NO está en git; la tele lo lee en /datos/…
public/
  tele.html                    ← pantalla grande  (se abre en /tele)
  tele/main.js                 ← lógica del juego, fases, puntos
  tele/estilos/<pantalla>.css  ← estilos de la tele, uno por pantalla (sala, configurar, resultados…)
  tele/configuracion.js        ← opciones de partida y pantalla ⚙️ Configurar
  tele/equipos.js              ← equipos (modo por equipos)
  tele/sonido.js               ← sonido (Howler): sonar(), musica(), quitar la música o los sonidos
  tele/efectos.js              ← confeti y números animados (GSAP)
  tele/decorado.js             ← fondo con movimiento de los menús (nubes, confeti, mariposas…)
  tele/pantalla-encendida.js   ← que no salte el salvapantallas mientras se juega (Wake Lock)
  sonidos/                     ← sonidos comunes del juego
  avatares/                    ← imágenes de los avatares de los jugadores
  movil.html                   ← mando del móvil (se abre en /)
  movil/main.js                ← mando: entrar en la sala y enseñar lo que manda la tele
  movil/estilos/<parte>.css    ← estilos del móvil: entrar, juego y uno por tipo de mando
  movil/foto-avatar.js         ← hacerse una foto al entrar, en vez de elegir avatar
  movil/mandos/<tipo>.js       ← un archivo por tipo de mando (sala.js = el del jefe 👑)
  comun/colores.js             ← colores de los jugadores (compartido)
  comun/dibujo.js              ← pintar dibujos del mando "dibujo" (móvil y tele)
  comun/avatares.js            ← lista de avatares (para añadir o quitar, aquí)
  comun/estilos/               ← fuentes, dibujos y colores que usan la tele y el móvil
  comun/frases-guardadas.js    ← juegos de frases: junta las suyas con las del editor
  comun/numeros.js             ← leerNumero('1.200,50') y escribirNumero(1200.5): números a la española
  comun/sin-repetir.js         ← sacarSinRepetir(lista, n): preguntas al azar, primero las que menos han salido
  comun/desplegable.js         ← desplegable con el estilo del juego (en vez de <select>)
  comun/iconos.js              ← los iconos del juego: cambia solo cada emoji por su dibujo (tele, móvil y editores)
  comun/iconos.html            ← para verlos todos juntos
  comun/fondo-juego.js         ← fondo de color con dibujos en movimiento para minijuegos
  minijuegos/lista.js          ← lista de minijuegos activos
  minijuegos/<carpeta>/index.js← cada minijuego
  minijuegos/<carpeta>/icono.svg← su icono (OBLIGATORIO, ver «Plantilla de minijuego»)
  minijuegos/_plantilla-2d/    ← plantilla para copiar (2D)
  minijuegos/_plantilla-3d/    ← plantilla para copiar (3D)
  minijuegos/_plantilla-dibujo/← ejemplo de cómo usar el mando "dibujo"
```
Librerías (instaladas con npm y servidas por el servidor desde `node_modules`, funcionan sin internet). La tele tiene este import map:
```json
{ "imports": {
  "three": "/libs/three/build/three.module.js",
  "three/addons/": "/libs/three/examples/jsm/",
  "@dimforge/rapier3d-compat": "/libs/rapier/dist/rapier.mjs",
  "qrcode-generator": "/libs/qrcode/qrcode.mjs",
  "canvas-confetti": "/libs/confetti/confetti.module.mjs",
  "gsap": "/libs/gsap/index.js",
  "gsap/": "/libs/gsap/"
} }
```
- **Sonido:** Howler.js, cargado en `tele.html` con `<script src="/libs/howler/howler.min.js">` (globales `Howl` y `Howler`), y usado a través de `public/tele/sonido.js`. **Solo suena la tele**, nunca los móviles. Los sonidos comunes están en `public/sonidos/` (los de ahora son provisionales: se cambian sustituyendo el archivo o la ruta en `SONIDOS`). Hay **música de fondo**, una para los menús y otra para los juegos (`MUSICA_MENU` y `MUSICA_JUEGO`; se cambian igual). Dos botones arriba a la derecha, que se recuerdan en `localStorage`: 🎵 quita la música (tecla `M`) y 🔊 quita los sonidos (tecla `S`). **Lo que hace falta oír para jugar no se puede quitar** (los openings; con `ctx.sonido`, la opción `siempre: true`).
- **Confeti** (canvas-confetti) y **animaciones** (GSAP): funciones en `public/tele/efectos.js`. Un minijuego puede hacer `import { gsap } from 'gsap';` para animar lo suyo.
El cliente de Socket.IO se carga con `<script src="/socket.io/socket.io.js"></script>` (crea la función global `io`).

## Estilos (CSS)
Para no chocar al juntar ramas, los estilos están repartidos en archivos pequeños:
- **Tele:** `public/tele/estilos/`: `base.css` (lo común: botones, tarjetas, títulos, lista de jugadores) y un archivo por pantalla: `sala`, `configurar`, `equipos`, `intro`, `jugando` (barra de mensajes de arriba), `resultados`, `podio`, `avisos`. El fondo: `fondo` (cielo y prado quietos) y `decorado` (el de los menús, con movimiento).
- **Móvil:** `public/movil/estilos/`: `base.css`, `entrar.css`, `juego.css` (cabecera y zona del mando) y uno por tipo de mando (`espera`, `botones`, `texto`, `joystick`, `dibujo`, `sala`).
- **Común:** `public/comun/estilos/`: `fuentes.css` (letras incrustadas), `dibujos.css` (pradera, estrellas, amiguitos) , `marca.css` (colores `--tinta`, `--azul`, `--sol`, `--titulo` y el título «JUEGO PARTY») `desplegable.css` (el de `comun/desplegable.js`), `iconos.css` (el de `comun/iconos.js`) y `fondo-juego.css` (el de `comun/fondo-juego.js`, con la etiqueta amarilla `.fj-pastilla` de «Ronda 1 de 5»). Cada pantalla tiene su cielo en su `fondo.css`.
- **Reglas:** cada clase vive en **un solo archivo**: si cambias una pantalla, toca solo el suyo. No repitas una regla al final para "pisar" la de arriba: cámbiala donde está. Un archivo nuevo se añade con su `<link>` en `tele.html` o `movil.html` (el orden importa: el de abajo manda). Las media queries van al final del archivo de su pantalla.
- **Minijuegos:** sus estilos van dentro de su carpeta (p. ej. un `<style>` en `index.js`) con un **prefijo propio** en las clases (`rr-`, `mab-`…) para no pisar los de la tele. Pueden usar las variables `var(--tinta)`, `var(--titulo)`, `var(--sol)`, `var(--borde)`, `var(--relieve)`.

## Jugadores y colores
- Cada jugador tiene `id` (texto, p. ej. `"j3"`, lo pone el servidor), `nombre` (máx. 12 letras) , `color` (índice 0–7 en `COLORES` de `public/comun/colores.js`, cada uno `{ nombre, hex }`) y `avatar` (id de `AVATARES` en `public/comun/avatares.js`, p. ej. `"gato"`; lo elige en el móvil al entrar y se recuerda en `localStorage`). Para pasar un id a imagen: `rutaAvatar(id)` (si no existe, da el primero).
- **El avatar también puede ser una foto** (botón 📷 al entrar, `public/movil/foto-avatar.js`): entonces no es un id, sino la propia foto en texto (`data:image/jpeg;base64,…`, 192×192, máx. 40.000 letras; lo comprueba `limpiarAvatar()` en `server.js`). `rutaAvatar()` la devuelve tal cual, así que **un minijuego no tiene que hacer nada**: usa `jugador.avatar` como dirección de imagen y recórtala en redondo (`border-radius:50%` o un `clipPath`), que la foto es cuadrada. No se guarda en el servidor: se va con la sala. A media partida no se puede cambiar de avatar.

## Mensajes de Socket.IO (el contrato)
**Tele → servidor**
| Evento | Datos | Respuesta / efecto |
|---|---|---|
| `crear-sala` | `{ codigoAnterior, token }` + callback | callback `{ codigo, jugadores:[{id,nombre,color,avatar,conectado}], abierta }`. Si `codigoAnterior` existe y `token` coincide, recupera esa sala (recarga o reconexión de la tele). Si no, crea una nueva. |
| `pantalla` | `{ para, pantalla }` | `para` = id de jugador o `"todos"`. El servidor se la manda a esos móviles y la guarda como su "última pantalla" (se reenvía si el móvil se reconecta). |
| `estado-sala` | `{ abierta }` | `false` al empezar partida (ya no entra gente nueva, solo pueden volver los que estaban). `true` al volver a la sala de espera (el servidor borra a los desconectados y avisa con `jugador-sale` + `eliminado:true`). |

**Servidor → tele**
| Evento | Datos |
|---|---|
| `jugador-entra` | `{ id, nombre, color, avatar, conectado:true }` |
| `jugador-sale` | `{ id, eliminado }`: `eliminado:true` → quitarlo de la lista; `false` → marcarlo como desconectado (puede volver). |
| `jugador-vuelve` | `{ id, nombre, color, avatar, conectado:true }` (conserva sus puntos en la tele) |
| `input` | `{ id, datos }`: lo que ha enviado ese móvil |

**Móvil → servidor**
| Evento | Datos | Respuesta |
|---|---|---|
| `unirse` | `{ codigo, nombre, token, avatar, solo }` (`solo:true` = reintento automático, nadie ha pulsado «Entrar») + callback | `{ ok:true, codigo, id, nombre, color, avatar, teleConectada }` o `{ ok:false, error:"texto para enseñar" }`. Si ya hay alguien con ese nombre: con el mismo `token`, es él volviendo; con otro, en la sala de espera se rechaza y **a media partida le sustituye** (mismo id, avatar, color y puntos; al móvil de antes le llega `reemplazado`). Con `solo:true` y otro `token` no puede echar a quien está conectado. |
| `input` | cualquier objeto (ver mandos) | se reenvía a la tele |
| `salir` | — | sale de la sala |

**Servidor → móvil**: `pantalla` (objeto pantalla), `tele-desconectada`, `tele-vuelve`, `sala-cerrada`, `reemplazado` (se ha conectado el mismo jugador desde otra pestaña).

El `token` es un texto aleatorio que guarda cada pestaña en `sessionStorage` (tanto la tele como el móvil), así en el PC cada pestaña puede ser un jugador distinto para probar. El móvil recuerda además en `localStorage` el nombre, para rellenarlo la próxima vez, y la última sesión: si cierras la pestaña y entras otra vez en la misma sala con el mismo nombre, usa el mismo `token`. Genéralo con `Math.random().toString(36)…` (no con `crypto.randomUUID`, que no funciona en http dentro del WiFi).

## Pantallas del móvil (mandos)
La tele manda `{ tipo, ...opciones }`. Cada tipo es un archivo `public/movil/mandos/<tipo>.js` que exporta por defecto `function (contenedor, pantalla, enviar)` y devuelve `{ destruir() }`. `enviar(datos)` manda un `input` a la tele. Si además devuelve `actualizar(pantalla)`, cuando llega otra pantalla del **mismo tipo** se llama a `actualizar` en vez de recrearlo (no parpadea ni pierde el scroll).

| tipo | opciones | envía |
|---|---|---|
| `espera` | `texto`, `emoji` | nada |
| `botones` | `titulo?`, `opciones`: `["A","B"]` o `[{texto, color?}]`, `unaVez?` (por defecto `true`: tras pulsar se bloquean) | `{ accion:"boton", indice }` |
| `texto` | `titulo?`, `placeholder?`, `maxLongitud?` (80), `unaVez?` (`true`; con `false` se puede enviar muchas veces y, si llega otra pantalla `texto`, solo cambia el título), `numero?` (`true` = solo números, con su teclado, y debajo sale cómo queda escrito), `unidad?` (con `numero`: `"€"`, `"millones de $"`…) | `{ accion:"texto", valor }` (siempre texto; con `numero`, léelo en la tele con `leerNumero()` de `comun/numeros.js`) |
| `joystick` | `titulo?`, `boton?` (texto de un botón de acción opcional) | `{ accion:"joystick", x, y }` (−1..1; x: izq→der, y: arriba −1 → abajo +1, como la pantalla), unas 20 veces/s solo si cambia, y `{x:0,y:0}` al soltar. Si hay botón: `{ accion:"boton", pulsado:true/false }` |
| `equilibrio` | `titulo?` | `{ accion:"inclinacion", x, y }` (−1..1, como el joystick), hasta 20 veces/s y solo si cambia. Inclinando el móvil; la postura al empezar es el «recto». Sin sensor (sin HTTPS, en un PC o sin permiso) sale el joystick y envía lo mismo. |
| `camara` | `titulo?`, `foto` (número de la foto que se pide; si cambia, se empieza otra), `camara?` (`"delante"` por defecto \| `"detras"`), `preparar?` (`true` = se ve la cámara, pero no se puede disparar), `recibida?` | `{ accion:"foto", foto, imagen }` al hacerla (y otra vez si la repite). `imagen` = JPG cuadrado de 800 px en un `ArrayBuffer` (en la tele: `URL.createObjectURL(new Blob([imagen], { type:"image/jpeg" }))`, y `revokeObjectURL` al acabar). La tele contesta con la misma pantalla y `recibida:true`; si no, el móvil la vuelve a mandar. Sin HTTPS o sin permiso, abre la cámara normal del móvil. Ver `foto-reto`. |
| `frente` | `estado` (`"preparar"` = explica cómo va y sale «¡Listo!» \| `"colocar"` = «¡A la frente!» \| `"jugar"` = la palabra a pantalla completa), `titulo?`, `color?`, `palabra` y `n` (número de la palabra: si cambia, es otra) | `{ accion:"listo", sensor }` al tocar «¡Listo!» (o si se recarga la página a medias) y `{ accion:"gesto", gesto:"abajo" \| "arriba", n }` al inclinarlo. Con `sensor:false` (sin HTTPS o sin permiso) no hay gestos: la tele tiene que dejar que otro diga si está acertada. Ver `movil-frente`. |
| `agitar` | `estado` (`"preparar"` = sale «¡Listo!», para dar permiso al sensor \| `"verde"` = a agitar \| `"rojo"` = quietos), `titulo?` | `{ accion:"listo", sensor }` al tocar «¡Listo!» y `{ accion:"agitar", fuerza }` (0 = quieto, 1 = a tope) 10 veces/s mientras se mueve, y un 0 al parar. Sin HTTPS o sin permiso, la fuerza sale de tocar la pantalla muy rápido y envía lo mismo. Ver `luz-verde`. |
| `duelo` | `estado` (`"preparar"` = sale «¡Listo!», para dar permiso al sensor \| `"abajo"` = a bajar el brazo, con el móvil mirando al suelo \| `"atento"` = quieto hasta el «¡YA!»), `conBoton?` (`true` = se dispara tocando la pantalla), `titulo?` | `{ accion:"listo", sensor }` al tocar «¡Listo!» (o al recargar la página) y `{ accion:"duelo", gesto:"abajo" \| "arriba" }` cada vez que lo baja o lo levanta (con botón, `"arriba"` al tocar). Si uno no tiene sensor, la tele tiene que poner `conBoton` a los dos. Ver `duelo-oeste`. |
| `dibujo` | `titulo?`, `colores?` (lista de hex), `fondo?` (`"#ffffff"`), `boton?` (texto, por defecto `"✅ ¡Listo!"`; `false` = sin botón), `enVivo?` (`false`), `unaVez?` (`true`) | `{ accion:"dibujo", trazos }` al pulsar el botón. Si `enVivo`: `{ accion:"trazo", id, color, grosor, puntos }` (trozos nuevos ~12 veces/s), `{ accion:"deshacer" }`, `{ accion:"borrar" }`. Trazo = `{ color, grosor, puntos:[x0,y0,x1,y1…] }` (todo de 0 a 1, lienzo cuadrado). En la tele, `crearLienzo()` de `public/comun/dibujo.js` lo pinta todo con `lienzo.recibir(datos)`; ver `_plantilla-dibujo`. |
| `sala` | (solo la tele, para el jefe 👑 en la sala) `config`, `duraciones` (`[{rondas,texto}]`), `notaDuracion`, `tematicas` (las del Quiz), `minijuegos:[{carpeta,nombre,icono,activo,motivo}]`, `puedeEmpezar`, `pista`, `resumen` | `{ accion:"config", cambios:{…} }` (la tele lo valida con `cambioValido()` de `configuracion.js`) y `{ accion:"empezar" }`. Tiene `actualizar()`. |

## Plantilla de minijuego
`public/minijuegos/<carpeta>/index.js` exporta por defecto un objeto:
```js
export default {
  nombre: 'Nombre bonito',
  autor: 'Quién lo ha hecho',        // solo para nosotros: no sale en pantalla
  instrucciones: 'Frase corta que sale en la tele antes de empezar', // sin hablar de beber
  beber: 'Quien falle, bebe 🍺',     // opcional: solo si el juego tiene SUS reglas de beber (ver «🍺 Beber o 🎉 Normal»)
  jugadores: { min: 2, max: 8 },     // opcional (por defecto 1–8): para cuántos jugadores es
  equipos: 'no',                     // opcional: 'no' (individual, por defecto) | 'si' (individual o equipos) | 'solo' (solo equipos)
  numEquipos: [2, 3, 4],             // opcional: con cuántos equipos funciona (solo si equipos ≠ 'no')
  internet: true,                    // opcional: solo si el juego baja cosas de internet. Sin conexión, la tele no lo saca
  empezar(jugadores, ctx) {},        // puede ser async (p. ej. para cargar Rapier). Reinicia aquí TODO el estado.
  alRecibirInput(idJugador, datos) {},
  actualizar(dt) {},                 // ~60 veces/s, dt en segundos
  haTerminado() { return false; },
  puntos() { return { j1: 100 } },   // puntos ganados en ESTA ronda, por id de jugador (y/o de equipo, ver abajo)
  limpiar() {},                      // quitar listeners, liberar 3D/físicas
  // muy recomendables: alDesconectarseJugador(id), alVolverJugador(id) → que no se quede su personaje
  //   en medio, que no se espere su respuesta y que, al volver, le salga su mando
  // editor: { enlace: '/editor-frases/?juego=mi-juego', texto: '✏️ Editar frases' } → botón en ⚙️ Configurar
};
```
**Juegos de frases con editor:** la lista original va en un `.js` del juego; para que salga en `/editor-frases/`, añádelo a `JUEGOS` en `editor-frases/server.js`, pon `editor` en el minijuego y en un `empezar` async usa `await frasesGuardadas('mi-juego', MIS_FRASES)` (de `public/comun/frases-guardadas.js`).
La tele llama a los métodos con `this` = el propio objeto. No se llama a `actualizar`/`alRecibirInput` hasta que `empezar` ha terminado.

`jugadores` = `[{ id, nombre, color /* hex */, indiceColor, avatar /* dirección de la imagen, p. ej. "/avatares/gato.svg", o su foto */, equipo /* id del equipo o null */ }]` (los conectados al empezar). **Un minijuego tiene que funcionar con cualquier número de jugadores entre su `min` y su `max`**: la tele no lo saca en partidas que no encajan.

`ctx`:
- `ctx.contenedor`: `<div>` a pantalla completa donde el minijuego dibuja lo que quiera (DOM, canvas, Three.js). Se vacía solo al terminar.
- `ctx.jugadores`: lo mismo que `jugadores`.
- `ctx.modo`: `'individual'` o `'equipos'`.
- `ctx.equipos`: `null` en modo individual; si no, `[{ id /* 'e1'… */, nombre, emoji, color /* hex */, jugadores: [ids] }]` (2 a 4 equipos).
- `ctx.beber`: `true` en modo 🍺 Beber, `false` en modo 🎉 Normal (entonces, ni textos ni emojis de beber).
- `ctx.rondaDoble`: `true` si es la última ronda y vale el doble (la tele ya multiplica los puntos; es solo para enseñarlo si quieres).
- `ctx.tematicas` y `ctx.votarTematica`: solo para el Quiz (el minijuego que tiene `tematicas: [...]`): las temáticas marcadas en ⚙️ Configurar y si las votan los jugadores.
- `ctx.colores`: `COLORES`.
- `ctx.mandarPantalla(para, pantalla)`: `para` = id o `"todos"`.
- `ctx.cuentaAtras(segundos, alAcabar)`: enseña un contador en la tele; devuelve `{ parar(), restante() }`.
- `ctx.esperar(ms, fn)`: como `setTimeout`, pero se cancela solo al terminar el minijuego.
- `ctx.mensaje(texto)`: texto en la barra de arriba de la tele.
- `ctx.sonido(nombre, opciones?)`: suena un efecto. `nombre` = uno común (`'entrar'`, `'tic'`, `'go'`, `'puntos'`, `'fanfarria'`) o un archivo tuyo: `new URL('./boom.mp3', import.meta.url).href`. `opciones`: `{ volumen /* 0–1 */, velocidad /* 1 = normal */, siempre /* true = suena aunque hayan quitado los sonidos: solo si hace falta para jugar */ }`. Devuelve `{ parar() }`. Se corta solo al terminar.
- `ctx.musica(ruta, opciones?)`: cambia la música de fondo por otra, en bucle, mientras dura el minijuego (luego vuelve sola la de los menús). La quita el botón 🎵.
- `ctx.musicaDeFondo(si)`: `false` quita la música de fondo (si en tu juego hay que escuchar algo) y `true` la vuelve a poner.
- `ctx.confeti(opciones?)`: explosión de confeti. `opciones`: `{ colores: ['#hex', …], cantidad, x, y }` (x, y de 0 a 1).

**🫧 Fondo con movimiento:** un minijuego de pantalla quieta (preguntas, cartas, votaciones…) no puede quedarse en un fondo liso. Después de poner su HTML, usa `ponerFondo(ctx.contenedor, { colores: ['#arriba', '#abajo'], dibujos: ['jarra', 'corazon'] })` y `aparecer(elemento)` de `public/comun/fondo-juego.js` (los dibujos que hay, en `DIBUJOS` de ese archivo). Colores: los de su icono.

**🖍️ Emojis:** `ponerIconos()` (`public/comun/iconos.js`) vigila la página y cambia cada emoji conocido por su dibujo, en cualquier texto que se ponga con `textContent`. No hay que llamar a nada. El `textContent` sigue siendo el mismo. No cambia lo que se pinta en un canvas ni lo que va en `content:` del CSS: ahí, `imagenIcono('🍺')` da la imagen. Con `data-emojis` en una etiqueta, dentro no se cambia nada (lo usan los acertijos del Quiz).

**🎨 Icono obligatorio:** cada minijuego tiene un `icono.svg` en su carpeta, con el estilo de los demás (míralos de ejemplo):
- cuadrado, `viewBox="0 0 128 128"`;
- fondo de **un color vivo propio** (que no se parezca al de otro juego), con esquinas redondeadas (`rx="30"`);
- dibujo sencillo que se entienda en pequeño, con **bordes gordos** `#152f59` (como el título);
- sin textos ni letras (no se ven bien en pequeño) y sin imágenes de fuera.

Sale en ⚙️ Configurar y en la pantalla de antes de jugar. Si falta, el juego funciona, pero en ⚙️ Configurar sale con ❓ y «⚠️ Falta su icono.svg».

Para que un minijuego salga en el juego, añade una línea en `public/minijuegos/lista.js`. Las carpetas que empiezan por `_` son plantillas: son para copiar y **no están en la lista**.

### 🍺 Beber o 🎉 Normal
Se elige en ⚙️ Configurar (`config.beber`, por defecto `true`). Los puntos son los mismos en los dos modos.
- **Modo Beber: se bebe en TODOS los juegos.** Un minijuego **sin** campo `beber` no tiene que hacer nada: en RESULTADOS la tele dice que bebe quien ha hecho menos puntos en la ronda (jugador o equipo; si empatan, todos los empatados). Uno **con** campo `beber` (un texto que se añade a las instrucciones) dice él mismo quién bebe mientras se juega, y en RESULTADOS no sale nada.
- **Modo Normal: no se habla de beber en ningún sitio.** Los juegos con campo `beber` miran `ctx.beber` y cambian sus textos y emojis. La Ruleta quita además los retos que mandan beber.

### Puntos en modo equipos
- `puntos()` puede devolver puntos por **jugador** (`{ j1: 100 }`), por **equipo** (`{ e1: 100 }`) o las dos cosas.
- Si un equipo tiene puntos directos (`e1`), el equipo gana esos. Si no, gana la **media** de lo que han ganado sus jugadores en la ronda (así un equipo con más gente no tiene ventaja). Por eso un minijuego individual (`equipos: 'no'`) también vale en modo equipos sin cambiar nada.
- Los puntos de cada jugador se siguen guardando, pero el marcador y el podio son de equipos.

## Fases de la tele
`CARGANDO → SALA_ESPERA (⇄ CONFIGURAR) → [EQUIPOS] → INTRO → JUGANDO → RESULTADOS → … → PODIO_FINAL → SALA_ESPERA`.
- **INTRO** (nombre e instrucciones del minijuego) tampoco avanza sola: el jefe 👑 pulsa «▶️ ¡Empezar!» en el móvil (o alguien en la tele) y salen 3, 2, 1.
- **RESULTADOS** no avanza sola: espera a que el jefe 👑 pulse «▶️ Siguiente juego» en el móvil (le sale a los 2,5 s, por si aún está aporreando el botón del juego) o a que alguien lo pulse en la tele. Si el jefe se va, el botón pasa al siguiente.
- **CONFIGURAR** (botón ⚙️ en la sala, código en `public/tele/configuracion.js`): 🍺 Beber / 🎉 Normal, modo individual/equipos, nº de equipos (2–4), cómo se forman (cada uno elige en el móvil / al azar), incluir individuales en modo equipos, duración (rápida 4 juegos / normal 8 / larga 12: `DURACIONES`), última ronda doble, qué minijuegos entran y, en la pestaña ❓ Quiz, qué temáticas entran y si las votan los jugadores (por defecto, al azar). Se guarda en `localStorage` de la tele. Se guardan los minijuegos **desactivados**, así uno nuevo entra solo.
- Solo entran en la partida los minijuegos activados que encajan con los jugadores conectados y el modo. Si hay menos minijuegos que rondas, **se repiten** hasta completarlas (nunca el mismo dos veces seguidas, si hay más de uno). Por eso un minijuego con preguntas las saca con `sacarSinRepetir()` de `public/comun/sin-repetir.js`. Si durante la partida se va alguien y uno deja de encajar, se cambia por otro (o se salta, si no hay).
- **EQUIPOS** (solo en modo equipos): los móviles reciben botones con los equipos (o su equipo si es al azar); la tele deja mezclar al azar y empieza con "¡Listos!" cuando nadie está sin equipo y ningún equipo está vacío. Código de equipos en `public/tele/equipos.js`.
- La sala de espera enseña un **QR** con `http://…/?sala=CÓDIGO`: el móvil se abre con el código puesto y solo pide el nombre. Librería `qrcode-generator` (npm), servida en `/libs/qrcode/` e importada con el import map.

**Jefe 👑:** el primer jugador conectado (orden de entrada; si se va, el siguiente). Sale con 👑 en la lista de la tele. En SALA_ESPERA/CONFIGURAR su móvil recibe el mando `sala` (configurar y empezar) y los demás una `espera` diciendo quién es el jefe. En la tele, solo se hace caso a los `input` del jefe en esas fases. En EQUIPOS tiene además «✅ ¡Listos!» (y «🔀 Mezclar» si es al azar) detrás de los botones de equipo, en RESULTADOS «▶️ Siguiente juego» (en modo pruebas, «🔁 Repetir» y «🏠 Volver a la sala»), y en PODIO_FINAL «🏠 Volver a la sala». Código: sección «JEFE 👑» de `public/tele/main.js`.

Modo pruebas en la sala de espera: elegir un minijuego y jugarlo solo (vale con 1 jugador, no mira si encaja; si es `equipos: 'solo'` o el modo es equipos, hace equipos al azar). `Esc` durante un minijuego o al formar equipos vuelve a la sala.

## Probar
`npm install` y luego `npm start` (o `npm run dev`, que reinicia solo al cambiar `server.js`). Tele: `http://localhost:3000/tele`. Móviles: `http://<IP-del-PC>:3000` (en el mismo WiFi). Para probar sin móviles, abre varias pestañas en `http://localhost:3000`.
