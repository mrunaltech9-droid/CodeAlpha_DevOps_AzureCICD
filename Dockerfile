# Multi-stage production Dockerfile for CloudPulse Ops Portal
FROM node:20-alpine AS test
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
COPY tests ./tests
RUN npm test

FROM node:20-alpine AS production
WORKDIR /app

# Create non-root system user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY package.json ./
COPY src ./src
COPY public ./public

ENV NODE_ENV=production \
    PORT=3000 \
    APP_ENV=production \
    APP_VERSION=1.0.0

USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]
