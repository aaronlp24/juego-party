# Imagen del servidor del juego. Funciona en PC (x86) y en Raspberry Pi (ARM64).
# Cómo usarla: docker compose up -d --build
FROM node:22-alpine
WORKDIR /app

# Primero solo las dependencias: si no cambian, Docker reutiliza esta capa y construye más rápido
COPY package*.json ./
RUN npm ci --omit=dev

# --chown: que el usuario "node" pueda leer los archivos aunque vengan con permisos raros
COPY --chown=node:node . .

# Carpeta donde los editores guardan preguntas y frases (en docker-compose.yml es un volumen,
# así no se borra al actualizar). Tiene que ser del usuario "node" para poder escribir.
RUN mkdir -p /app/datos && chown node:node /app/datos

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Sin permisos de administrador dentro del contenedor
USER node
CMD ["node", "server.js"]
