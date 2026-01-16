# Stage 1: Build
FROM node:20-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Stage 2: Run
FROM node:20-alpine as runner

WORKDIR /app

# Install 'serve', a lightweight static file server
RUN npm install -g serve

# Copy only the built artifacts from the builder stage
COPY --from=builder /app/dist ./dist

# Cloud Run injects the PORT environment variable (defaults to 8080)
# We set a default just in case it runs locally
ENV PORT=8080
ENV NODE_ENV=production
# -s: Single Page Application mode (rewrites 404s to index.html)
# -l: Listen on the specified port
CMD serve -s dist -l $PORT