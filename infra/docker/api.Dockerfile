# syntax=docker/dockerfile:1.7

# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /repo
RUN apk add --no-cache openssl libc6-compat
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/widget/package.json apps/widget/
COPY packages/shared/package.json packages/shared/
COPY packages/tools-sdk/package.json packages/tools-sdk/
RUN npm ci

# ---- build ----
FROM deps AS build
COPY packages/shared ./packages/shared
COPY packages/tools-sdk ./packages/tools-sdk
COPY apps/api ./apps/api
RUN npm run -w @avyro/tools-sdk build
RUN npx --prefix apps/api prisma generate --schema apps/api/prisma/schema.prisma
RUN npm run -w @avyro/api build

# ---- prod deps (smaller install) ----
FROM node:20-alpine AS prod-deps
WORKDIR /repo
RUN apk add --no-cache openssl libc6-compat
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/widget/package.json apps/widget/
COPY packages/shared/package.json packages/shared/
COPY packages/tools-sdk/package.json packages/tools-sdk/
RUN npm ci --omit=dev --workspaces --include-workspace-root
# prisma client needs generation against prod deps
COPY apps/api/prisma ./apps/api/prisma
RUN npx --prefix apps/api prisma generate --schema apps/api/prisma/schema.prisma

# ---- runner ----
FROM node:20-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache openssl curl libc6-compat \
 && addgroup -S app && adduser -S app -G app
COPY --from=prod-deps --chown=app:app /repo/node_modules ./node_modules
COPY --from=build --chown=app:app /repo/apps/api/dist ./apps/api/dist
COPY --from=build --chown=app:app /repo/apps/api/prisma ./apps/api/prisma
COPY --from=build --chown=app:app /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build --chown=app:app /repo/packages/shared ./packages/shared
COPY --from=build --chown=app:app /repo/packages/tools-sdk ./packages/tools-sdk
COPY --chown=app:app package.json package-lock.json ./
USER app
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=45s --retries=5 \
  CMD curl -fsS http://localhost:4000/api/v1/health || exit 1
CMD ["sh", "-c", "ATTEMPTS=0; until npx prisma migrate deploy --schema prisma/schema.prisma 2>&1; do ATTEMPTS=$((ATTEMPTS+1)); if [ $ATTEMPTS -ge 3 ]; then echo ''; echo '=== ERROR: No se puede conectar a la base de datos. ==='; echo '=== Corre: docker compose down -v && docker compose up -d ==='; echo ''; exit 1; fi; echo \"[api] DB no lista (intento $ATTEMPTS/3), reintentando en 5s...\"; sleep 5; done && npx tsx prisma/seed.ts; exec node dist/main.js"]
