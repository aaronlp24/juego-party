# 🎉 Juego Party

Juego party web para **2 a 8 jugadores**: la **tele o el PC** hace de pantalla principal y los **móviles** de los jugadores son los mandos, desde el navegador y sin instalar nada.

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
2. Cada jugador **escanea el QR** de la tele con la cámara del móvil, escribe su **nombre** y elige su **avatar**. (También se puede escribir la dirección que pone en la tele y el código de sala.)
3. Los móviles tienen que estar en el **mismo WiFi** que el PC.
4. Con **⚙️ Configurar partida** elegís:
   - **Modo:** individual o **por equipos** (2, 3 o 4 equipos; cada uno elige en su móvil o al azar).
   - **Rondas** y si la **última ronda vale doble**.
   - **Qué minijuegos entran** (todos o solo algunos).
5. Pulsad **¡Empezar!** Solo salen los minijuegos que encajan con el número de jugadores y el modo.

**Probar sin móviles:** abre varias pestañas en `http://localhost:3000` y cada una hará de jugador.

### 🌍 Jugar por internet (cada uno desde su casa)
El juego está siempre encendido en el servidor de Jan, con HTTPS:

- 📺 **Tele:** https://server.tailf22772.ts.net/tele
- 📱 **Móviles:** https://server.tailf22772.ts.net (o escanead el QR de la tele)

Abre la tele **desde esa dirección** (no desde `localhost`), así el QR y la dirección que enseña son los buenos.

El servidor se actualiza solo con lo último de `main` como mucho un minuto después de que se junte un cambio, pero **nunca en mitad de una partida**: espera a que no haya nadie conectado. Si al acabar de jugar dejáis la tele o algún móvil con el juego abierto, la actualización espera hasta que lo cerréis.

Para montarlo en otro servidor: `docker compose up -d --build` (el puerto se cambia con `PUERTO_JUEGO` en un archivo `.env`).

### Si los móviles no consiguen entrar
- La primera vez que arrancas, **Windows pregunta si deja que Node.js use la red**: marca **"Redes privadas"** y acepta.
- Si dijiste que no, busca en Windows **"Permitir una aplicación a través del Firewall"** y activa **Node.js** en "Privada".
- Comprueba que el WiFi de casa está configurado como **red privada** en Windows (no "pública").
- Algunas redes (de institutos, de bibliotecas…) no dejan que los dispositivos se vean entre sí. En casa no suele haber problema.

---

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
   Un juego individual también vale en modo equipos: cada equipo gana la media de lo que hacen sus jugadores. Si tu juego es de equipos de verdad, mira cómo lo hace la `_plantilla-3d` con `ctx.equipos`. Para dibujar con el dedo, mira la `_plantilla-dibujo`.
5. Arranca el juego, abre la tele y usa el **🧪 Modo pruebas** para jugar solo tu minijuego.
6. Durante el minijuego, la tecla **Esc** te devuelve a la sala.
7. Para darle vidilla: `ctx.sonido('go')` suena un efecto, `ctx.musica(...)` pone música y `ctx.confeti()` lanza confeti. Tienes todos los detalles en CLAUDE.md.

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
  comun/colores.js        ← colores de los jugadores
  comun/dibujo.js         ← pintar los dibujos del móvil en la tele
  comun/avatares.js       ← lista de avatares (para añadir o quitar uno, aquí)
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
- **Sonido:** Howler.js (solo suena la tele; botón 🔊 o tecla **M** para silenciar)
- **Efectos:** canvas-confetti (confeti) y GSAP (animaciones)

## 💡 Comandos útiles
| Comando | Para qué |
|---|---|
| `npm start` | Arrancar el juego |
| `npm run dev` | Arrancar y reiniciar solo si cambias `server.js` |
| `git status` | Ver qué archivos has cambiado |
| `git pull` | Bajarte lo último de los demás |
