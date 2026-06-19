# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS deps
WORKDIR /repo
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/widget/package.json apps/widget/
COPY packages/shared/package.json packages/shared/
COPY packages/tools-sdk/package.json packages/tools-sdk/
RUN npm ci

FROM deps AS build
COPY packages/shared ./packages/shared
COPY packages/tools-sdk ./packages/tools-sdk
COPY apps/worker ./apps/worker
RUN npm run -w @avyro/tools-sdk build
RUN npm run -w @avyro/worker build

FROM node:20-alpine AS prod-deps
WORKDIR /repo
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/widget/package.json apps/widget/
COPY packages/shared/package.json packages/shared/
COPY packages/tools-sdk/package.json packages/tools-sdk/
RUN npm ci --omit=dev --workspaces --include-workspace-root

FROM node:20-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache curl \
 && addgroup -S app && adduser -S app -G app
COPY --from=prod-deps --chown=app:app /repo/node_modules ./node_modules
COPY --from=build --chown=app:app /repo/apps/worker/dist ./apps/worker/dist
COPY --from=build --chown=app:app /repo/apps/worker/package.json ./apps/worker/package.json
COPY --from=build --chown=app:app /repo/packages/shared ./packages/shared
COPY --from=build --chown=app:app /repo/packages/tools-sdk ./packages/tools-sdk
COPY --chown=app:app package.json package-lock.json ./
USER app
WORKDIR /app/apps/worker
EXPOSE 4100
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=4 \
  CMD curl -fsS http://localhost:4100/health || exit 1
CMD ["node", "dist/main.js"]
