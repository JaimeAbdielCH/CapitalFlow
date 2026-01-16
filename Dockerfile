# Stage 1: Build
FROM node:20-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
# Cloud Run injects the PORT environment variable (defaults to 8080)
# We set a default just in case it runs locally
ENV PORT=8080
# -s: Single Page Application mode (rewrites 404s to index.html)
# -l: Listen on the specified port
CMD node server.js