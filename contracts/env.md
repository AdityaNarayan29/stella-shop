# Environment variables contract

Foundation copies this into the root `.env.example` (single file, both apps read it; `make` exports it). Agents
never read or write real `.env` files. Defaults below are for local development only.

## Shared / tooling

| Variable | Default | Used by | Notes |
|---|---|---|---|
| `NPM_TOKEN` | *(none, required to install)* | pnpm via `.npmrc` | GitHub token with `read:packages` for `@hire-stella/ui`. Also a CI secret and a Vercel env var. |
| `HIRESTELLA_UI_PATH` | *(unset)* | `make link-ui` | Optional local fallback, e.g. `~/Projects/hirestella-ui` (must contain a built `dist/`). |

## Infrastructure (Docker Compose)

| Variable | Default |
|---|---|
| `POSTGRES_USER` | `stella` |
| `POSTGRES_PASSWORD` | `stella` |
| `POSTGRES_DB` | `stella_shop` |
| `POSTGRES_PORT` | `5442` |
| `REDIS_PORT` | `6390` |

## Backend (`apps/backend`, read only in `medusa-config.ts`)

| Variable | Default | Notes |
|---|---|---|
| `DATABASE_URL` | `postgres://stella:stella@localhost:5442/stella_shop` | |
| `REDIS_URL` | `redis://localhost:6390` | event bus, workflow engine |
| `CACHE_REDIS_URL` | `redis://localhost:6390` | caching-redis provider |
| `LOCKING_REDIS_URL` | `redis://localhost:6390` | locking-redis provider |
| `JWT_SECRET` | `dev-jwt-secret-change-me` | required non-default in production |
| `COOKIE_SECRET` | `dev-cookie-secret-change-me` | required non-default in production |
| `STORE_CORS` | `http://localhost:3100` | |
| `ADMIN_CORS` | `http://localhost:9000` | |
| `AUTH_CORS` | `http://localhost:3100,http://localhost:9000` | |
| `MEDUSA_BACKEND_URL` | `http://localhost:9000` | absolute URLs for images and the admin build |
| `MEDUSA_WORKER_MODE` | `shared` | `server` / `worker` in production |
| `DISABLE_MEDUSA_ADMIN` | `false` | |
| `PORT` | `9000` | |
| `MEDUSA_ADMIN_EMAIL` | `admin@stella.shop.test` | created by `make setup` |
| `MEDUSA_ADMIN_PASSWORD` | `stella-admin-dev` | dev only |
| `SEED_MODE` | `full` | `minimal` = fixtures only (CI integration tests may use it) |

## Storefront (`apps/storefront`, read only in `src/lib/env.ts`, all server-only)

| Variable | Default | Notes |
|---|---|---|
| `MEDUSA_BACKEND_URL` | `http://localhost:9000` | server-to-server calls |
| `MEDUSA_PUBLISHABLE_KEY` | *(empty)* | empty in dev → read `.stella/dev-publishable-key`; required in production |
| `STOREFRONT_URL` | `http://localhost:3100` | canonical URLs, sitemap, OG |
| `PORT` | `3100` | `next dev -p` / `next start -p` |
| `MEDIA_HOSTS` | `localhost:9000` | comma list for `next/image` `remotePatterns` |

## E2E

| Variable | Default |
|---|---|
| `E2E_BASE_URL` | `http://localhost:3100` |
| `E2E_BACKEND_URL` | `http://localhost:9000` |
