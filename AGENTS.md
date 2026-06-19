# Repository Guidelines

## Project Structure & Module Organization

Avyro is an npm workspace TypeScript monorepo. Application code lives in `apps/`: `api` is the NestJS REST API with Prisma, `web` is the Next.js admin dashboard, `worker` processes BullMQ AI jobs, and `widget` is the Vite/Preact embeddable chat. Shared libraries live in `packages/shared` and `packages/tools-sdk`. Docker assets are under `infra/docker`, database references are in `database/`, and product notes are in `docs/`. The Prisma schema in `apps/api/prisma/schema.prisma` is the database source of truth; `database/schema.sql` is legacy.

## Build, Test, and Development Commands

Use Node 20+ and copy `.env.example` to `.env`.

- `npm run dev` - starts all workspace dev scripts that exist.
- `npm run build` - builds all buildable workspaces.
- `npm run typecheck` - runs `tsc --noEmit` across workspaces.
- `npm run test` - runs workspace tests; currently API uses `node --test`.
- `make up` - builds and starts the full Docker dev stack.
- `make logs svc=api` - tails a Docker service log.
- `make prisma-migrate` / `make prisma-seed` - run Prisma migration and seed commands in the API container.

For focused work, run commands inside a workspace, such as `cd apps/web && npm run dev`.

## Coding Style & Naming Conventions

Use TypeScript throughout. Follow existing formatting: two-space indentation in JSON, semicolons in TS, named exports for shared package APIs, and kebab-case filenames such as `create-contact.dto.ts`. Keep NestJS features grouped under `apps/api/src/modules/<feature>/`. In API and worker code, always scope tenant-owned data by `tenant_id`.

## Testing Guidelines

Tests should use Node’s built-in test runner unless a workspace documents another tool. Place tests near covered code as `*.test.ts`. Prioritize service logic, DTO validation, authorization/tenant boundaries, queue behavior, and Prisma-facing paths. Before opening a PR, run `npm run typecheck`, `npm run build`, and relevant tests.

## Commit & Pull Request Guidelines

Commits follow Conventional Commits with scopes, for example `feat(api): add widget endpoints` or `fix(web): wrap login suspense`. Keep scopes aligned with workspaces or domains: `api`, `web`, `widget`, `worker`, `tools-sdk`, `prisma`, `infra`, or `docs`.

PRs should include a summary, tests run, environment or migration notes, and screenshots for dashboard/widget UI changes. Link related issues or docs when applicable, and call out any new secrets or `.env` changes.

## Security & Configuration Tips

Never commit `.env` or secrets. Key settings include `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `OPENAI_API_KEY`, `QDRANT_URL`, `INTERNAL_API_SECRET`, and `NEXT_PUBLIC_API_URL`. Use `127.0.0.1` for local service URLs if `localhost` causes IPv6 conflicts.
