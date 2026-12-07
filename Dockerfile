FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY index.html tsconfig*.json vite.config.ts playwright.config.ts ./
COPY src/ ./src/
COPY public/ ./public/
COPY e2e/ ./e2e/
RUN npm run build

FROM ghcr.io/nginx/nginx-unprivileged:stable-alpine
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
