FROM node:22-bookworm-slim

WORKDIR /app

# Install production dependencies using the lockfile
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the backend source
COPY . .

# Prepare writable directories for uploads and local logs
RUN mkdir -p uploads logs \
    && chown -R node:node /app

ENV NODE_ENV=production

# Run without root privileges
USER node

EXPOSE 8081

CMD ["node", "server.js"]