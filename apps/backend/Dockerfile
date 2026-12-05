# Multi-stage Dockerfile para apps/backend (usar contexto raíz del monorepo)
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache openssl
RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json

RUN pnpm install --filter backend... --frozen-lockfile

FROM deps AS builder
WORKDIR /app
COPY apps/backend ./apps/backend
RUN pnpm --filter backend prisma:generate
RUN pnpm --filter backend build

FROM node:22-alpine AS prod-deps
WORKDIR /app
RUN apk add --no-cache openssl
RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json

RUN pnpm install --filter backend... --prod --frozen-lockfile
COPY --from=builder /app/node_modules/.pnpm /app/node_modules/.pnpm

FROM node:22-alpine AS runner
WORKDIR /app/apps/backend
ENV NODE_ENV=production

RUN apk add --no-cache openssl \
  && npm install -g prisma@5.22.0 --no-audit --no-fund

COPY --from=prod-deps /app/node_modules /app/node_modules
COPY --from=prod-deps /app/apps/backend/node_modules ./node_modules
COPY --from=builder /app/apps/backend/dist ./dist
COPY --from=builder /app/apps/backend/prisma ./prisma
COPY --from=builder /app/apps/backend/package.json ./package.json

RUN mkdir -p ./uploads && chown -R node:node /app

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "prisma migrate deploy && node dist/src/main"]
