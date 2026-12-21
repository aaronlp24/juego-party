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

`Dockerfile` de ejemplo:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
```
```bash
docker build -t juego-party .
docker run -d --restart unless-stopped -p 3000:3000 --name juego-party juego-party
```
Y delante, igual que en la opción A, Caddy o nginx para el HTTPS.

---

## Comprobar que va bien
1. Abre `https://TU-DOMINIO/tele`: tiene que salir el código de sala y debajo tu dirección.
2. Entra desde un móvil **con datos móviles** (sin WiFi) en `https://TU-DOMINIO` y escribe el código.
3. Si el móvil se queda en "conectando", casi siempre es que el proxy no deja pasar los WebSockets.
4. Para ver qué pasa en el servidor: `pm2 logs juego-party` (o `docker logs juego-party`).
