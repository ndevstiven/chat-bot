# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
COPY apps/widget/package.json apps/widget/
COPY packages/shared/package.json packages/shared/
RUN npm ci

FROM deps AS build
COPY apps/widget ./apps/widget
RUN npm run -w @avyro/widget build

FROM nginx:1.27-alpine AS runner
RUN apk add --no-cache curl
COPY --from=build /repo/apps/widget/dist /usr/share/nginx/html
COPY infra/docker/widget/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -fsS http://localhost:80/healthz || exit 1
CMD ["nginx", "-g", "daemon off;"]
