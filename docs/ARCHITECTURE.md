# Stella Shop — Architecture

Status: SPEC v1 (2026-11-28). Diagram: none yet (the Xtruct diagram skill was not available in the spec session).

## Stack

Versions checked against npm on 2026-11-28. Pin exact versions in `package.json` files; Renovate/Dependabot later.

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js **24 LTS** (`.nvmrc` = `24`), engines `>=22.22` | Medusa 2.23 requires Node ≥ 22.22; 24 is the current LTS and is installed locally. |
| Package manager | **pnpm 11** workspace (`packageManager: pnpm@11.17.0`) | Content-addressed store for many parallel worktrees; Medusa starters are pnpm monorepos. |
| Commerce backend | **MedusaJS v2.23.1** (`@medusajs/medusa`, `@medusajs/framework`, `@medusajs/cli`) with the built-in **Admin dashboard** at `/app` | Requirement. Gives products, variants, pricing, tax, inventory, carts, checkout, customers, orders and admin out of the box. |
| Database | **PostgreSQL 17** (Docker Compose, host port **5442**) | Medusa's only supported DB. Non-default port avoids clashing with other local projects. |
| Cache / events / workflows / locks | **Redis 7** (Docker Compose, host port **6390**) with Medusa `event-bus-redis`, `workflow-engine-redis`, `caching` + `caching-redis`, `locking` + `locking-redis` | Production-shaped from day one; same config locally and in prod. |
| Storefront | **Next.js 16.4** (App Router, React 19.3, Server Components + Server Actions), port **3100** | Requirement. Server-side data fetching keeps the publishable key and JWT off the client; SEO-friendly. |
| Design system | **@hire-stella/ui 1.x** (latest published 1.0.0) + **Tailwind CSS v4.3** using the package's `tailwind.css` theme; icons from **lucide-react** (a dependency of the UI package) | Requirement. No other component library may be added. |
| Storefront ↔ Medusa | **@medusajs/js-sdk 2.23.1**, server-only, wrapped by a typed data layer (`apps/storefront/src/lib/data`) returning view models from `contracts/` | Lets UI and data work proceed in parallel against frozen types; Medusa types never leak into components. |
| Language | **TypeScript 5.9.3** everywhere, `strict: true` | TS 7 (native) is too new for Medusa's toolchain; 5.9 is the boring choice. |
| Lint + format | **Biome 2.6** (one root `biome.json`) | One fast tool for lint and format across both apps; Next 16 no longer ships `next lint`. |
| Unit tests (storefront, contracts) | **Vitest 5** + Testing Library | Fast, ESM-native. |
| Backend tests | **Jest 30** + `@medusajs/test-utils` (`medusaIntegrationTestRunner`) | The documented Medusa way; spins up the app against a throwaway DB. |
| E2E | **Playwright 1.65** (Chromium; mobile 375 px + desktop 1280 px projects) + `@axe-core/playwright` | Real-browser flows F1–F11 and accessibility checks. |
| Task runner | **Make** (stack-agnostic contract) calling `pnpm -r` / `pnpm --filter` scripts | Handbook requirement; no Turborepo needed for two apps. |
| CI | GitHub Actions `.github/workflows/ci.yml`, job `ci`, Postgres + Redis as services | Handbook requirement. |

### Alternatives considered

- **Medusa Next.js starter storefront** as the base: rejected as a base because it is built on `@medusajs/ui` and
  Tailwind v3 conventions; the requirement is HireStella UI only. Its data-fetching patterns (cookies for cart id and
  JWT, server actions, `revalidateTag`) are the reference we follow, rewritten against our contracts.
- **Medusa Index Module / Meilisearch** for search and price sorting: rejected for MVP. ~150 products fit in memory;
  one custom route (`GET /store/catalog/products`) does filter, sort, facets and pagination. Upgrade path recorded
  below.
- **Saleor / Vendure / Shopify Hydrogen**: Medusa is the founder's requirement.
- **Turborepo**: unnecessary with two apps and Make as the entry point.
- **ESLint + Prettier**: slower and two configs; Biome covers both. Next-specific rules (`@next/next`) are covered by
  conventions and review instead.
- **Scraping seen.ae for catalog data**: rejected (site blocks automation; data is not ours). Original generated
  catalog instead.
- **Remote placeholder images (Unsplash/Picsum)**: rejected; random photos do not match products, need network and
  have attribution rules. Generated SVGs are deterministic and licence-free.

## Repository layout

```
stella-shop/
├── apps/
│   ├── backend/                  # Medusa v2 app (+ Admin), package "@stella-shop/backend"
│   │   ├── medusa-config.ts
│   │   ├── src/
│   │   │   ├── api/store/catalog/products/route.ts   # custom catalog route (contracts/openapi.yaml)
│   │   │   ├── api/store/catalog/products/validators.ts (zod)
│   │   │   ├── api/middlewares.ts
│   │   │   ├── lib/catalog/      # pure filter/sort/facet functions (unit tested)
│   │   │   ├── scripts/seed.ts   # `medusa exec ./src/scripts/seed.ts`
│   │   │   ├── scripts/seed-data/   # authored catalog data (categories, brands, products)
│   │   │   ├── scripts/seed-images/ # deterministic SVG generator
│   │   │   └── ...               # modules/, workflows/, subscribers/ only if a task needs them
│   │   ├── integration-tests/http/
│   │   └── static/               # file-local uploads + generated images (gitignored)
│   └── storefront/               # Next.js app, package "@stella-shop/storefront"
│       ├── src/app/              # routes (contracts/src/routes.ts)
│       ├── src/components/       # shop components composed from @hire-stella/ui
│       ├── src/lib/data/         # data layer (contracts/src/storefront-data.ts)
│       ├── src/lib/medusa/       # sdk client, cookies, error mapping, mappers
│       ├── src/lib/format/       # money, dates, phone
│       └── e2e/                  # Playwright specs
├── contracts/                    # package "@stella-shop/contracts": types, OpenAPI, seed + route spec
├── docker-compose.yml            # postgres:17, redis:7
├── Makefile, biome.json, pnpm-workspace.yaml, .npmrc, .nvmrc, .env.example
└── docs/
```

`pnpm-workspace.yaml` packages: `apps/*`, `contracts`; exclude `apps/backend/.medusa/**`.

## Components

| Component | Responsibility | Owner epic | Depends on |
|---|---|---|---|
| `docker-compose.yml` | Postgres 17 + Redis 7 with healthchecks and named volumes | E1 Foundation | Docker |
| `apps/backend` core config | `medusa-config.ts` (Redis modules, CORS, file-local, auth emailpass), migrations, admin user | E1 | Postgres, Redis |
| Seed: commerce setup | Store (default currency AED), region "United Arab Emirates" (`ae`, AED, `pp_system_default`), tax region `ae` 5%, tax-inclusive AED price preference, sales channel, stock location "Dubai Warehouse", fulfillment set + service zone "UAE", 2 shipping options, publishable key | E1 | Medusa core flows |
| Seed: minimal catalog | 8 categories + subcategories, fixture products from `contracts/seed.md`, collections, sale price list | E1 | above |
| Seed: full catalog + images | ~150 products, brands, variants, stock, SVG image generator | E2 Mock catalog | E1 seed framework |
| `GET /store/catalog/products` | Filter, sort, facets, pagination over products with calculated AED prices | E3 Catalog discovery | Medusa Query (`query.graph`), pricing context |
| Storefront shell | Root layout, theme cookie, header (logo, category menu, search, account, bag badge), footer, not-found, error boundary | E1 | @hire-stella/ui |
| Data layer: regions, categories, customer (read) | `getRegion`, `listCategories`, `getCategory`, `getCustomer` | E1 | js-sdk |
| Listing + search pages | `/c/[handle]`, `/search`, filters, sort, pagination | E3 | catalog route |
| Home + PDP + bag | `/`, `/p/[handle]`, cart data layer, mini-bag drawer, `/cart` | E4 Product & bag | E1 |
| Checkout + confirmation | `/checkout`, `/order/confirmed/[id]`, checkout data layer | E5 Checkout | E4 (cart) |
| Accounts | `/account/*`, auth data layer, middleware, cart transfer | E6 Accounts | E1 |
| Hardening | Security headers, perf, a11y, error states, Dockerfile, deploy docs | E7 | all |

## Data model

Medusa owns the whole database schema (its modules create and migrate their tables). **We add no custom tables or
modules in the MVP.** Our data lives in standard Medusa entities, with these conventions (source of truth:
`contracts/db-schema.md` and `contracts/seed.md`):

- Product `metadata`: `brand` (string, required), `sort_rank` (int, featured order), `specs`
  (`{ label, value }[]`), `seed_key` (string, idempotency).
- Product `handle` is the storefront slug. Category `handle` is the category slug; tree depth max 2.
- Variant prices: one AED price per variant in the default price set (tax-inclusive). Sale prices via a price list
  of type `sale` named "Weekend deals".
- Inventory: one inventory item per variant, levels at "Dubai Warehouse"; `manage_inventory: true`,
  `allow_backorder: false`.
- Collections: `featured`, `new-arrivals`.
- Money amounts are **major units** (AED 149.50 is `149.5`), as in Medusa v2.

## API

Two layers, both specified in `contracts/`:

1. **Backend HTTP** (consumed only by the storefront server and the Admin):
   - Standard **Medusa Store API** (`/store/*`, `/auth/customer/emailpass*`), every store request with header
     `x-publishable-api-key`. The exact endpoints the storefront uses are listed in `contracts/openapi.yaml`
     (`x-medusa-store-endpoints`).
   - One **custom route** `GET /store/catalog/products` (full spec in `contracts/openapi.yaml`, types in
     `contracts/src/catalog.ts`). Query validated with zod via `validateAndTransformQuery` in `middlewares.ts`.
     Errors use Medusa's `MedusaError` → `{ type, message }` JSON.
2. **Storefront data layer** (`apps/storefront/src/lib/data/*`): server-only async functions and Server Actions
   with the exact signatures in `contracts/src/storefront-data.ts`, returning view models from
   `contracts/src/domain.ts`. Components and pages import only from `@/lib/data`, never from `@medusajs/*`.
   Server Actions return `ActionResult<T>` and never throw for expected failures.

Catalog route algorithm (MVP): resolve category handle → ids (incl. descendants) → `query.graph` products
(`status: published`, in the storefront sales channel, optional `q` filter, category filter) with
`variants.calculated_price` for the region and `variants.inventory_quantity` → map to `ProductCard` → compute
facets → apply brand/price/stock/sale filters → sort → paginate. Pure functions live in `src/lib/catalog/` and are
unit tested. Hard cap of 1,000 products scanned per request; if exceeded, log a warning (upgrade trigger for the
Index Module or Meilisearch).

## Caching and revalidation

- Catalog reads (`listCategories`, `getCategory`, `listCatalog`, `getProduct`, `listCollectionProducts`,
  `getRegion`) use `fetch` caching with `next: { revalidate: 60, tags: [...] }` (tags in
  `contracts/src/storefront-data.ts` → `CACHE_TAGS`). Admin edits appear within 60 s (PRD F11).
- Cart, customer, checkout and order reads are `cache: 'no-store'`. Cart mutations call `revalidateTag('cart')`
  (and `revalidatePath` where needed).
- Medusa backend caching module (Redis) is enabled with defaults.

## Auth and permissions

- **Shoppers**: Medusa customer auth via the `emailpass` provider. Register = `POST /auth/customer/emailpass/register`
  (token) → `POST /store/customers` with that token → login. Login = `POST /auth/customer/emailpass` → JWT.
- The storefront stores the JWT in an **httpOnly, Secure (prod), SameSite=Lax** cookie `_stella_jwt` (7 days) and
  sends it as `Authorization: Bearer` from server code only. The browser never sees Medusa tokens.
- Bag id in httpOnly cookie `_stella_cart_id` (30 days). On login/register the cart is transferred to the customer
  (`POST /store/carts/{id}/customer`).
- `src/proxy.ts` (Next 16's renamed `middleware.ts`; use whichever file name the installed Next version documents)
  redirects `/account/*` (except
  `login`, `register`) to `/account/login?next=` when `_stella_jwt` is absent; pages still verify via `getCustomer()`
  and treat an invalid token as signed out (clear cookie).
- Order detail in account verifies `order.customer_id === customer.id`; otherwise 404.
- Confirmation page `/order/confirmed/[id]` reads the order by id (Medusa store API allows this; ids are
  unguessable `order_*` ULIDs) and is `noindex`.
- **Operators**: Medusa Admin users (`medusa user` CLI in `make setup`). Admin is served by the backend at `/app`.
- **Publishable key**: server-only env `MEDUSA_PUBLISHABLE_KEY`. In development, if unset, the storefront reads the
  key the seed writes to `.stella/dev-publishable-key` (gitignored, not an env file). Production must set the env
  var.

## Theme and design system usage

- `app/layout.tsx` imports, in order: `@hire-stella/ui/fonts.css`, `@hire-stella/ui/styles.css`, then `globals.css`
  which contains `@import "tailwindcss"; @import "@hire-stella/ui/tailwind.css";`.
- `<HireStellaTheme theme={themeFromCookie ?? 'light'}>` wraps `<ToastProvider>` in the root layout. Theme cookie
  `stella_theme` (`light` | `dark`). The toggle is a client component that sets the cookie, sets
  `data-hs-theme` on the theme root immediately, and calls `router.refresh()`.
- HireStella components are composed into shop components (`ProductCard`, `PriceTag`, `VariantPicker`,
  `ProductGallery`, `QuantityStepper` = `NumberInput`, `MiniBag` = `Drawer`, `CheckoutStepper` = `Stepper`,
  `FilterPanel` = `Checkbox`/`Slider`/`ChipGroup` in `Drawer` on mobile). Layout uses Tailwind with `hs-*` tokens.
- Stella-AI-specific components (`CommandSurface`, `AnalysisSequence`, `Diagnosis`, `Specialist*`, `WorkforceMap`,
  `HandoffCard`, `StellaStar`, `Hero` default copy) are **not used** in the shop. See `docs/CONVENTIONS.md`.

## Deployment and environments

| Env | Storefront | Backend | Data |
|---|---|---|---|
| Local (`make dev`) | `next dev` on http://localhost:3100 | `medusa develop` on http://localhost:9000 (Admin `/app`) | Docker Compose Postgres :5442, Redis :6390 |
| CI | `next build` + `next start` for E2E | `medusa build` + start from `.medusa/server` | GitHub Actions services; `make setup` seeds |
| Preview / prod (later) | **Vercel**, deployed only by pushing to GitHub (never `vercel` CLI from a laptop); env vars set in Vercel incl. `NPM_TOKEN` | Container image from `apps/backend/Dockerfile` (`medusa build`, run `.medusa/server`; `predeploy` = `medusa db:migrate`; server + worker via `MEDUSA_WORKER_MODE`) on a container host TBD | Managed Postgres + Redis; S3-compatible file provider instead of file-local |

`make` targets: `setup` (pnpm install, compose up, wait healthy, migrate, seed, create admin), `dev` (compose up +
both apps in parallel), `lint`, `typecheck`, `test` (backend unit + integration, storefront unit, contracts),
`e2e` (build + start both apps against the seeded DB, run Playwright), `build`, `ci`, plus helpers `reset-db`
(drop, migrate, seed), `seed`, `link-ui` (local HireStella UI fallback).

Private package install: root `.npmrc` contains
`@hire-stella:registry=https://npm.pkg.github.com` and `//npm.pkg.github.com/:_authToken=${NPM_TOKEN}`. `NPM_TOKEN`
is a GitHub token with `read:packages`, set in the shell, CI secrets and Vercel. Fallback without a token:
`HIRESTELLA_UI_PATH=~/Projects/hirestella-ui make link-ui` links the local, already built package (`dist/`) via
`pnpm link`; the resulting changes must not be committed.

## Environment variables

Full list with defaults: `contracts/env.md` (Foundation copies it into `.env.example`).

## Observability

- Backend: Medusa's logger (`container.resolve('logger')`), JSON logs in production; `GET /health`.
- Storefront: structured `console.error` only in the data layer's error mapper and error boundaries (no debug
  output elsewhere); `app/api/health/route.ts` returns `{ ok: true }` and whether the backend `/health` responds.
- Errors: a single `toActionError()` maps Medusa errors to `ActionError` codes; unknown errors log once with a
  request id and show a generic message.
- Metrics/APM: out of MVP scope (Vercel Analytics later).

## Security considerations

- No secrets in the client bundle: Medusa URL, publishable key and JWT are server-only (`import 'server-only'` in
  `src/lib/medusa/*` and `src/lib/data/*`).
- Cookies httpOnly, SameSite=Lax, Secure in production; Server Actions get Next's built-in origin check.
- Input validation: zod on the custom backend route; `useForm` validators + server-side re-validation (zod) in
  every Server Action.
- CORS: `STORE_CORS` = storefront origin only; `ADMIN_CORS`/`AUTH_CORS` explicit.
- Security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, frame-ancestors none) in Hardening.
- Rate limiting on login/register: Hardening (simple in-memory per IP in the storefront action, documented limit).
- Seeded admin password is a dev default only; production requires a new one.
- No scraping, no third-party data.

## Decisions

- 2026-11-28 · Medusa 2.23.1, Next 16.4, React 19.3, Tailwind 4.3, TypeScript 5.9.3, Node 24, pnpm 11. (architect)
- 2026-11-28 · No scraping of seen.ae; original generated catalog. (architect, from founder idea + legal sense)
- 2026-11-28 · One custom route for catalog listing/search instead of a search engine; revisit above 1,000
  products. (architect)
- 2026-11-28 · Storefront data layer returns our own view models; Medusa types stay inside `src/lib`. (architect)
- 2026-11-28 · Generated SVG images served from backend `/static`; production swaps file provider to S3. (architect)
- 2026-11-28 · Ports: storefront 3100, backend 9000, Postgres 5442, Redis 6390 (other local projects use 3000–3010,
  5432, 8000). (architect)
- 2026-11-28 · Billing = shipping address; single test payment provider; two flat-rate shipping options. (architect)
