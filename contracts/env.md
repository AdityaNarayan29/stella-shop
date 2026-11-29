# Environment variables contract

Foundation copies this into the root `.env.example`. Agents never read or write real `.env` files. Defaults below
are for local development only.

## How env is loaded (every runner, not just `make`)

- One root `.env.example` (committed) and an optional root `.env` (the founder's, gitignored).
- Every package script that runs an app or tests loads both through **dotenv-cli**, real env first:
  `dotenv -e ../../.env -e ../../.env.example -- <command>`. dotenv never overrides variables that are already
  set, so real environment variables (CI, Vercel, Docker) win, then `.env`, then the defaults in `.env.example`.
  This covers `pnpm --filter … dev`, Playwright's `webServer`, Jest, Vitest and `medusa exec`.
- Vercel and the Docker image get real env vars only; they never read the example file in production
  (`NODE_ENV=production` scripts do not pass `.env.example`).
- Paths such as `.stella/dev-publishable-key` are resolved from a repo-root constant (`REPO_ROOT`, found by walking
  up to `pnpm-workspace.yaml`), never from `process.cwd()`.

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
| `LOCKING_REDIS_URL` | `redis://localhost:6390` | locking-redis provider |
| `JWT_SECRET` | `dev-jwt-secret-change-me` | required non-default in production |
| `JWT_EXPIRES_IN` | `7d` | `projectConfig.http.jwtExpiresIn` (Medusa's default is `1d`). Must equal `COOKIES.jwt.maxAgeSeconds` (7 days); change both together |
| `COOKIE_SECRET` | `dev-cookie-secret-change-me` | required non-default in production |
| `STORE_CORS` | `http://localhost:3100` | |
| `ADMIN_CORS` | `http://localhost:9000` | |
| `AUTH_CORS` | `http://localhost:3100,http://localhost:9000` | |
| `MEDUSA_BACKEND_URL` | `http://localhost:9000` | the backend's own public URL (admin build) |
| `MEDIA_BASE_URL` | `http://localhost:9000/static` | public base URL the `file-local` provider writes into uploaded file URLs (`backend_url` option). Production uses the S3 provider's public URL instead |
| `AUTH_RATE_LIMIT_MAX` | `10` | attempts per window per client IP on `/auth/customer/emailpass*` (Redis). `make e2e` and CI E2E set `1000` |
| `AUTH_RATE_LIMIT_WINDOW_SECONDS` | `600` | |
| `STOREFRONT_PROXY_SECRET` | `dev-proxy-secret-change-me` | shared with the storefront; only requests carrying it may set `x-stella-client-ip` for rate limiting |
| `MEDUSA_WORKER_MODE` | `shared` | `server` / `worker` in production |
| `DISABLE_MEDUSA_ADMIN` | `false` | |
| `PORT` | `9000` | |
| `MEDUSA_ADMIN_EMAIL` | `admin@stella.shop.test` | created by `make setup` |
| `MEDUSA_ADMIN_PASSWORD` | `stella-admin-dev` | dev only |
| `SEED_MODE` | `full` | `minimal` = fixtures only (fast local reset). `make setup`, `make e2e` and CI use `full` |
| `STRIPE_API_KEY` | _(empty)_ | Stripe secret key (`sk_test_…`). Set: registers the card provider `pp_stripe_stripe` and the seed adds it to the UAE region. Empty: pay on delivery only |
| `STRIPE_WEBHOOK_SECRET` | _(empty)_ | Stripe webhook signing secret (`whsec_…`) for `/hooks/payment/stripe_stripe`; optional for card payments without redirects |

## Storefront (`apps/storefront`, read only in `src/lib/env.ts`, all server-only)

| Variable | Default | Notes |
|---|---|---|
| `MEDUSA_BACKEND_URL` | `http://localhost:9000` | server-to-server calls only (may be a private URL in production) |
| `MEDUSA_PUBLISHABLE_KEY` | *(empty)* | empty in dev → read `.stella/dev-publishable-key`; required in production |
| `STOREFRONT_URL` | `http://localhost:3100` | canonical URLs, sitemap, OG |
| `PORT` | `3100` | `next dev -p` / `next start -p` |
| `MEDIA_HOSTS` | `localhost:9000` | comma list of public image hosts: `next/image` `remotePatterns` and CSP `img-src` |
| `STRIPE_PUBLISHABLE_KEY` | _(empty)_ | Stripe publishable key (`pk_test_…`), passed to the card form on review. Empty: the card option is hidden |
| `STOREFRONT_PROXY_SECRET` | `dev-proxy-secret-change-me` | sent with the client IP (`x-stella-client-ip`) on auth calls |

## E2E

| Variable | Default |
|---|---|
| `E2E_BASE_URL` | `http://localhost:3100` |
| `E2E_BACKEND_URL` | `http://localhost:9000` |
| `MEDUSA_ADMIN_EMAIL` / `MEDUSA_ADMIN_PASSWORD` | as above; used by the E2E `adminApi` helper (stock and price changes) |
