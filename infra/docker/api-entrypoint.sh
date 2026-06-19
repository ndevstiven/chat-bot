#!/bin/sh
set -e

echo "[entrypoint] Running prisma migrate deploy..."
npx prisma migrate deploy --schema prisma/schema.prisma

echo "[entrypoint] Running seed..."
npx tsx prisma/seed.ts

echo "[entrypoint] Starting API..."
exec node dist/main.js
