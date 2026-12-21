# 🌍 Subir el juego a un servidor

Guía para poner el juego en un servidor propio (un VPS, un PC que siempre esté encendido, etc.), para jugar sin estar en el mismo WiFi.

## Lo que necesita el juego

| Qué | Detalle |
|---|---|
| **Node.js** | Versión **20 o más nueva** (lo hemos probado con la 26) |
| **Puerto** | 3000 por defecto. Se cambia con la variable de entorno `PORT` |
| **WebSockets** | Imprescindibles (Socket.IO). Si hay un proxy delante, tiene que dejarlos pasar |
| **HTTPS** | Muy recomendable: sin HTTPS los móviles **no** pueden usar sensores, micrófono ni mantener la pantalla encendida |
| **Una sola instancia** | Las salas se guardan en la memoria del proceso: **no** lo arranquéis en varios procesos ni en modo "cluster". Si se reinicia, se cierran las salas abiertas |
| **Base de datos** | No hace falta |

Una vez publicado, la tele se abre en `https://TU-DOMINIO/tele` y los móviles entran en `https://TU-DOMINIO`. La tele enseña sola la dirección correcta.

---

## Opción A: Linux con Node.js + PM2 + Caddy (recomendada)

### 1. Descargar el juego e instalar
```bash
git clone https://github.com/aaronlp24/juego-party.git
cd juego-party
npm ci
```
(Como el repositorio es privado, hace falta estar invitado y tener sesión de GitHub en el servidor, por ejemplo con `gh auth login` o una deploy key.)

### 2. Dejarlo siempre encendido con PM2
PM2 lo arranca solo si se cae o si se reinicia el servidor:
```bash
sudo npm install -g pm2
PORT=3000 pm2 start server.js --name juego-party
pm2 save
pm2 startup     # y ejecutar el comando que te diga
```

### 3. HTTPS con Caddy
Caddy saca el certificado HTTPS solo y deja pasar los WebSockets sin configurar nada más. Hace falta un dominio (o subdominio) que apunte a la IP del servidor.

`/etc/caddy/Caddyfile`:
```
juego.tudominio.com {
    reverse_proxy localhost:3000
}
```
```bash
sudo systemctl reload caddy
```

### Si usáis nginx en vez de Caddy
Hay que dejar pasar los WebSockets a mano:
```nginx
location / {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
}
```

### 4. Actualizar cuando haya cambios nuevos en `main`
```bash
cd juego-party
git pull
npm ci
pm2 restart juego-party
```
⚠️ Al reiniciar se cierran las salas abiertas: mejor no hacerlo en mitad de una partida.

---

## Opción B: Docker

El repositorio ya trae un `Dockerfile` y un `docker-compose.yml`. Desde la carpeta del juego:
```bash
docker compose up -d --build
```
Queda en el puerto 3000 (si está ocupado, pon otro en un archivo `.env` con `PUERTO_JUEGO=3100`) y se vuelve a arrancar solo si se cae o se reinicia el servidor. Y delante, igual que en la opción A, Caddy o nginx para el HTTPS.

---

## Opción C: Raspberry Pi + Tailscale Funnel

Para tenerlo en una Raspberry Pi en casa y que los amigos entren desde sus casas **sin instalar nada** y **sin abrir puertos en el router**. Tailscale Funnel le da a la Pi una dirección pública con HTTPS (`https://NOMBRE-PI.TU-RED.ts.net`) y deja pasar los WebSockets.

Hace falta una Raspberry Pi de 64 bits (Pi 4 o Pi 5) con **Docker** y **Tailscale** instalados.

### 1. Descargar el juego en la Pi (la primera vez)
Como el repositorio es privado, primero hay que iniciar sesión en GitHub en la Pi:
```bash
sudo apt install gh
gh auth login          # GitHub.com → HTTPS → Login with a web browser
gh auth setup-git
mkdir -p ~/stacks && cd ~/stacks
git clone https://github.com/aaronlp24/juego-party.git
```

### 2. Arrancarlo con Docker
En la Pi el puerto 3000 ya lo usa otro servicio, así que el juego va en el **3100**. Se indica una sola vez en un archivo `.env` (no se sube a GitHub):
```bash
cd ~/stacks/juego-party
echo "PUERTO_JUEGO=3100" > .env
docker compose up -d --build
```
La primera vez tarda unos minutos en construir. Para comprobarlo, desde la red de casa abre `http://IP-DE-LA-PI:3100/tele`.

### 3. Publicarlo con Tailscale Funnel
```bash
sudo tailscale funnel --bg 3100
```
- La primera vez te dará un enlace para **activar Funnel** en tu cuenta de Tailscale (hay que activar también los certificados HTTPS). Ábrelo, acepta y vuelve a ejecutar el comando.
- Escribe la dirección pública que te enseña (`https://….ts.net`). Con `tailscale funnel status` la puedes volver a ver.
- Solo se publica el juego: el resto de cosas que tengas en la Pi siguen siendo privadas.
- Se mantiene aunque reinicies la Pi. Para quitarlo: `sudo tailscale funnel --https=443 off`.

### 4. Jugar
1. En el PC o la tele abre `https://….ts.net/tele` (la dirección de Funnel, **no** `localhost` ni la IP de casa: así la tele enseña la dirección buena).
2. Los amigos entran desde el móvil en `https://….ts.net` y escriben el código de sala.

⚠️ La dirección es pública: cualquiera que la tenga puede abrir la web, aunque para entrar en una partida necesita el código de sala.

### 5. Actualizar cuando haya cambios nuevos en `main`
```bash
cd ~/stacks/juego-party
git pull
docker compose up -d --build
```
⚠️ Al reconstruir se reinicia el servidor y se cierran las salas abiertas: mejor no hacerlo en mitad de una partida.

---

## Comprobar que va bien
1. Abre `https://TU-DOMINIO/tele`: tiene que salir el código de sala y debajo tu dirección.
2. Entra desde un móvil **con datos móviles** (sin WiFi) en `https://TU-DOMINIO` y escribe el código.
3. Si el móvil se queda en "conectando", casi siempre es que el proxy no deja pasar los WebSockets.
4. Para ver qué pasa en el servidor: `pm2 logs juego-party` (o `docker logs -f juego-party`).
