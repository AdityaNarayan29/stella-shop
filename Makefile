# Stack-agnostic contract. CI and every agent call these targets, never the stack's tools directly.
# Recipes only call pnpm scripts (package.json) and Docker Compose.
#
# Parallel worktrees: isolate infrastructure with e.g.
#   COMPOSE_PROJECT_NAME=stella-wt2 POSTGRES_PORT=5443 REDIS_PORT=6391 \
#   DATABASE_URL=postgres://stella:stella@localhost:5443/stella_shop \
#   REDIS_URL=redis://localhost:6391 LOCKING_REDIS_URL=redis://localhost:6391 make setup
SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c

# pnpm 11 ignores ${NPM_TOKEN} in a project .npmrc unless that file is trusted as an auth file. Ours only holds
# the variable placeholder for @hire-stella on npm.pkg.github.com, so trust it. NPM_TOKEN comes from the shell.
export PNPM_CONFIG_NPMRC_AUTH_FILE := $(CURDIR)/.npmrc

COMPOSE_PROJECT_NAME ?= stella-shop
export COMPOSE_PROJECT_NAME

COMPOSE := docker compose
CONTRACTS := pnpm --filter @stella-shop/contracts
BACKEND := pnpm --filter @stella-shop/backend
STOREFRONT := pnpm --filter @stella-shop/storefront

.PHONY: setup dev lint typecheck test e2e build ci seed reset-db link-ui contracts infra-up create-admin

setup:
	pnpm install --frozen-lockfile
	$(MAKE) --no-print-directory contracts
	$(MAKE) --no-print-directory infra-up
	$(BACKEND) migrate
	SEED_MODE=full $(BACKEND) seed
	$(MAKE) --no-print-directory create-admin

dev: contracts infra-up
	pnpm --parallel $(addprefix --filter ,@stella-shop/backend @stella-shop/storefront) dev

lint:
	pnpm lint

typecheck: contracts
	pnpm typecheck

test: contracts
	pnpm test:env
	$(CONTRACTS) run --if-present test
	$(BACKEND) test:unit
	$(MAKE) --no-print-directory infra-up
	$(BACKEND) test:integration
	$(STOREFRONT) test

e2e: build
	AUTH_RATE_LIMIT_MAX=1000 $(STOREFRONT) e2e

build: contracts
	$(BACKEND) build
	$(STOREFRONT) build

ci: lint typecheck test build e2e

seed: contracts infra-up
	$(BACKEND) seed

reset-db: contracts infra-up
	$(COMPOSE) exec -T postgres sh -c \
	  'dropdb -U "$$POSTGRES_USER" --if-exists --force "$$POSTGRES_DB" && createdb -U "$$POSTGRES_USER" "$$POSTGRES_DB"'
	$(BACKEND) migrate
	$(BACKEND) seed

link-ui:
	@ui="$${HIRESTELLA_UI_PATH:-}"; ui="$${ui/#\~/$$HOME}"; \
	if [ -z "$$ui" ]; then echo "Set HIRESTELLA_UI_PATH to a local hirestella-ui checkout." >&2; exit 1; fi; \
	if [ ! -d "$$ui/dist" ]; then echo "$$ui/dist is missing. Build hirestella-ui first." >&2; exit 1; fi; \
	cd apps/storefront && pnpm link "$$ui"; \
	echo "Linked $$ui. Do not commit the resulting package.json or lockfile changes."

# Helpers used by the targets above.
contracts:
	$(CONTRACTS) build

infra-up:
	$(COMPOSE) up -d --wait

# Creates the admin from MEDUSA_ADMIN_EMAIL / MEDUSA_ADMIN_PASSWORD; skipped when that user already exists.
create-admin:
	@set +e; out="$$($(BACKEND) create-admin 2>&1)"; status=$$?; set -e; \
	if [ $$status -eq 0 ]; then echo "Admin user created."; \
	elif grep -qiE 'already exists|duplicate' <<<"$$out"; then echo "Admin user already exists, skipped."; \
	else echo "$$out" >&2; exit $$status; fi
