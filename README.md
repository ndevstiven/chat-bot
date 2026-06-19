# Avyro SaaS

Plataforma SaaS de soporte al cliente con agentes de IA. Canal inicial: **widget de chat embebible**. WhatsApp Business API queda diferido a v2.

## Stack

- **apps/api** — NestJS + Prisma + PostgreSQL (REST + JWT + RBAC multi-tenant).
- **apps/web** — Next.js 15 (App Router) + shadcn/ui. Dashboard administrativo.
- **apps/worker** — Node + BullMQ + ioredis. Procesa jobs de IA (router, RAG, tools, quality).
- **apps/widget** — Vite + Preact. Chat embebible vía iframe + loader.js.
- **packages/shared** — Tipos compartidos.

Infraestructura local: PostgreSQL 16, Redis 7, Qdrant 1.12, MinIO (S3-compatible).

## Estructura

```txt
apps/
  api/       NestJS + Prisma
  web/       Next.js admin
  worker/    BullMQ AI worker
  widget/    Vite/Preact chat widget
packages/
  shared/    Tipos compartidos
infra/
  docker/
    api.Dockerfile
    web.Dockerfile
    worker.Dockerfile
    widget.Dockerfile
    widget/nginx.conf
    traefik/   (solo prod)
database/
  schema.sql   (legacy, migrar a prisma migrations)
docs/          Documentos de diseno
docker-compose.yml          dev local
docker-compose.prod.yml     prod con TLS + Traefik
```

## Levantar stack local

Requisitos: Docker Desktop, Node 20+.

```bash
cp .env.example .env
make up
```

Servicios disponibles en host (usar **127.0.0.1**, no `localhost`, si tienes otros procesos node en IPv6):

| Servicio | URL |
|---|---|
| API | http://127.0.0.1:4000/api/v1 |
| Dashboard admin | http://127.0.0.1:3000 |
| Widget | http://127.0.0.1:4200 |
| Loader del widget | http://127.0.0.1:4200/loader.js |
| MinIO console | http://127.0.0.1:9001 |
| Qdrant REST | http://127.0.0.1:6333 |

## Contenedores del stack

El entorno Docker local levanta contenedores de aplicacion, infraestructura de datos y soporte de red. Todos comparten la red `avyro-net`.

| Contenedor | Funcion |
|---|---|
| `postgres` | Base de datos principal del sistema. Guarda usuarios, tenants, contactos, conversaciones, configuracion y datos de negocio. Prisma usa este servicio mediante `DATABASE_URL`. |
| `redis` | Cache y broker de colas. Se usa principalmente con BullMQ para enviar trabajos asincronos al `worker`. |
| `qdrant` | Base de datos vectorial. Guarda embeddings para busqueda semantica y flujos RAG, filtrados por `tenant_id`. |
| `minio` | Almacenamiento de archivos compatible con S3. Guarda documentos, adjuntos y otros recursos que no deben vivir directamente en PostgreSQL. |
| `api` | Backend principal en NestJS. Expone la REST API, maneja autenticacion, RBAC, tenants, conversaciones, contactos e integra PostgreSQL, Redis, Qdrant y MinIO. |
| `worker` | Procesador de trabajos en segundo plano. Consume colas de Redis y ejecuta tareas de IA, router, RAG, tools, embeddings y llamadas internas al API. No es una API publica. |
| `web` | Dashboard administrativo en Next.js. Es la interfaz para operar y configurar Avyro; consume el servicio `api`. |
| `widget` | Chat embebible construido con Vite/Preact y servido por Nginx. Expone el widget y `loader.js` para integrarlo en sitios externos. |
| `traefik` | Reverse proxy. Enruta dominios locales como `admin.avyro.local`, `api.avyro.local` y `widget.avyro.local` hacia los servicios correspondientes. Tambien expone dashboard de Traefik. |
| `docker-api-rewrite` | Proxy auxiliar para desarrollo. Reescribe llamadas de la API de Docker usadas por Traefik para compatibilidad con Docker Desktop 29. No forma parte funcional del producto. |

En resumen: `postgres`, `redis`, `qdrant` y `minio` son infraestructura de datos; `api`, `worker`, `web` y `widget` son la aplicacion Avyro; `traefik` y `docker-api-rewrite` son soporte de red/desarrollo.

### Si los puertos 3000/4000 estan ocupados

Cambia `WEB_PORT` y `API_PORT` en `.env`. O mata los procesos host:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
lsof -nP -iTCP:4000 -sTCP:LISTEN
```

## Tareas comunes

```bash
make hosts             # muestra entradas /etc/hosts para Traefik prod
make infra             # solo infra (postgres, redis, qdrant, minio)
make build             # build de todas las imagenes
make up                # build + up
make down              # parar stack
make logs svc=api      # tail de un servicio
make prisma-migrate    # prisma migrate dev dentro del contenedor api
make prisma-seed       # seed de prisma
make psql              # shell psql
make redis-cli         # shell redis
```

## Despliegue produccion

Imagenes a registry:

```bash
REGISTRY=ghcr.io/your-org TAG=v0.1.0 make prod-build
REGISTRY=ghcr.io/your-org TAG=v0.1.0 make prod-push
```

Compose en VM con Traefik + TLS auto via Let's Encrypt:

```bash
REGISTRY=ghcr.io/your-org TAG=v0.1.0 make prod-up
```

Variables criticas en `.env`: `API_HOST`, `ADMIN_HOST`, `WIDGET_HOST`, `ACME_EMAIL`, secrets de DB/Redis/JWT/OpenAI.

## Notas

- **Traefik en dev**: Docker Desktop 29 + Traefik 3.x tienen un mismatch de version de API (Docker rechaza `/v1.24/`). En dev se usan puertos host directos. Traefik solo se activa en produccion.
- **Multi-tenant** desde dia 1 (`tenant_id` en todo).
- **LLM provider**: OpenAI (default `gpt-4o-mini` router, `gpt-4.1-mini` support). Configurable por env.
- **Vector DB**: Qdrant con filtro por payload `tenant_id`.
