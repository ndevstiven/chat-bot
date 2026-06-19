SHELL := /bin/bash

COMPOSE_DEV  := docker compose
COMPOSE_PROD := docker compose -f docker-compose.prod.yml

.PHONY: help
help:
	@echo "Avyro dev/prod tasks"
	@echo ""
	@echo "  make hosts          add *.avyro.local entries hint"
	@echo "  make infra          start postgres redis qdrant minio traefik"
	@echo "  make up             build + start full dev stack"
	@echo "  make build          build all images (dev)"
	@echo "  make down           stop dev stack"
	@echo "  make logs           tail logs (svc=<name> optional)"
	@echo "  make ps             list services"
	@echo "  make prisma-migrate run prisma migrate dev inside api container"
	@echo "  make prisma-seed    run prisma seed inside api container"
	@echo "  make psql           open psql shell in postgres"
	@echo "  make redis-cli      open redis-cli"
	@echo "  make prod-build     build prod images (REGISTRY env required)"
	@echo "  make prod-push      push prod images"
	@echo "  make prod-up        deploy prod stack"
	@echo "  make clean          remove volumes (DANGER: data loss)"

.PHONY: hosts
hosts:
	@echo "Add to /etc/hosts:"
	@echo "127.0.0.1 admin.avyro.local api.avyro.local widget.avyro.local traefik.avyro.local"

.PHONY: infra
infra:
	$(COMPOSE_DEV) up -d postgres redis qdrant minio traefik

.PHONY: build
build:
	$(COMPOSE_DEV) build

.PHONY: up
up:
	$(COMPOSE_DEV) up -d --build
	@echo "Waiting for API to be healthy..."
	@until $(COMPOSE_DEV) ps api 2>/dev/null | grep -q "healthy"; do sleep 3; done
	$(COMPOSE_DEV) exec api npx prisma migrate deploy --schema prisma/schema.prisma
	$(COMPOSE_DEV) exec api npx tsx prisma/seed.ts
	@echo "✓ Avyro stack ready"

.PHONY: down
down:
	$(COMPOSE_DEV) down

.PHONY: logs
logs:
	$(COMPOSE_DEV) logs -f $(svc)

.PHONY: ps
ps:
	$(COMPOSE_DEV) ps

.PHONY: prisma-migrate
prisma-migrate:
	$(COMPOSE_DEV) exec api npx prisma migrate dev --schema prisma/schema.prisma

.PHONY: prisma-deploy
prisma-deploy:
	$(COMPOSE_DEV) exec api npx prisma migrate deploy --schema prisma/schema.prisma

.PHONY: prisma-seed
prisma-seed:
	$(COMPOSE_DEV) exec api npm run prisma:seed

.PHONY: psql
psql:
	$(COMPOSE_DEV) exec postgres psql -U $${POSTGRES_USER:-avyro} -d $${POSTGRES_DB:-avyro}

.PHONY: redis-cli
redis-cli:
	$(COMPOSE_DEV) exec redis redis-cli

.PHONY: prod-build
prod-build:
	@test -n "$(REGISTRY)" || (echo "REGISTRY env required" && exit 1)
	docker build -f infra/docker/api.Dockerfile    -t $(REGISTRY)/avyro-api:$${TAG:-latest}    .
	docker build -f infra/docker/web.Dockerfile    -t $(REGISTRY)/avyro-web:$${TAG:-latest}    .
	docker build -f infra/docker/worker.Dockerfile -t $(REGISTRY)/avyro-worker:$${TAG:-latest} .
	docker build -f infra/docker/widget.Dockerfile -t $(REGISTRY)/avyro-widget:$${TAG:-latest} .

.PHONY: prod-push
prod-push:
	@test -n "$(REGISTRY)" || (echo "REGISTRY env required" && exit 1)
	docker push $(REGISTRY)/avyro-api:$${TAG:-latest}
	docker push $(REGISTRY)/avyro-web:$${TAG:-latest}
	docker push $(REGISTRY)/avyro-worker:$${TAG:-latest}
	docker push $(REGISTRY)/avyro-widget:$${TAG:-latest}

.PHONY: prod-up
prod-up:
	$(COMPOSE_PROD) up -d

.PHONY: prod-down
prod-down:
	$(COMPOSE_PROD) down

.PHONY: clean
clean:
	$(COMPOSE_DEV) down -v
