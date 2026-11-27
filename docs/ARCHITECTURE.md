# Stella Shop — Architecture

Status: SPEC v2, revised after critique (2026-11-28). Diagram: none (the Xtruct diagram skill is not available in
this session; carry on without one).

## Stack

Versions checked against npm on 2026-11-28. Pin exact versions in `package.json` files; Renovate/Dependabot later.

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js **24 LTS** (`.nvmrc` = `24`), engines `>=22.22` | Medusa 2.23 requires Node ≥ 22.22; 24 is the current LTS and is installed locally. |
| Package manager | **pnpm 11** workspace (`packageManager: pnpm@11.29.0`, latest 11.x) | Content-addressed store for many parallel worktrees; Medusa starters are pnpm monorepos. pnpm ≥ 10 blocks dependency build scripts by default, so E1 commits the build allow-list in `pnpm-workspace.yaml` (`allowBuilds`, formerly `onlyBuiltDependencies`; confirm the key against pnpm 11.29 docs) covering at least `@swc/core`, `esbuild` and anything `medusa build` needs. E1 verifies `medusa build` (incl. the admin/Vite build) with the default isolated linker; if it fails, `apps/backend` gets `node-linker=hoisted` via `.npmrc` and the reason goes under Decisions. |
| Commerce backend | **MedusaJS v2.23.1** (`@medusajs/medusa`, `@medusajs/framework`, `@medusajs/cli`) with the built-in **Admin dashboard** at `/app` | Requirement. Gives products, variants, pricing, tax, inventory, carts, checkout, customers, orders and admin out of the box. |
| Database | **PostgreSQL 17** (Docker Compose, host port **5442**) | Medusa's only supported DB. Non-default port avoids clashing with other local projects. |
| Events / workflows / locks / rate limit | **Redis 7** (Docker Compose, host port **6390**) with Medusa `event-bus-redis`, `workflow-engine-redis`, `locking` + `locking-redis`; our auth rate limiter uses the same Redis | Production-shaped from day one; same config locally and in prod. **No Caching Module**: in Medusa 2.23.1 it is behind the WIP feature flag `caching` (`MEDUSA_FF_CACHING`, default off). Post-MVP upgrade once it is stable. |
| Storefront | **Next.js 16.4** (App Router, React 19.3, Server Components + Server Actions), port **3100** | Requirement. Server-side data fetching keeps the publishable key and JWT off the client; SEO-friendly. |
| Design system | **@hire-stella/ui 1.x** (latest published 1.0.0) + **Tailwind CSS v4.3** using the package's `tailwind.css` theme; icons from **lucide-react** (a dependency of the UI package); fonts self-hosted with **next/font** | Requirement. No other component library may be added. |
| Shared contracts | `@stella-shop/contracts`, built with **tsup 9.0.0** to ESM + CJS + d.ts | The backend needs its runtime constants after `medusa build` (CommonJS, no workspace TS transpile). |
| Env loading | **dotenv-cli** in every package script (see `contracts/env.md`) | Every runner (pnpm filter, Playwright webServer, Jest, Vitest, `medusa exec`) gets the same config, not only `make`. |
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
- **Medusa Index Module / Meilisearch** for search and price sorting: rejected for MVP. ~170 products fit in memory;
  one custom route (`GET /store/catalog/products`) does filter, sort, facets and pagination. Upgrade path recorded
  below.
- **Medusa Search Module** (`POST /store/search`, since 2.21.1, configured with `configureStoreSearch`): deferred. It
  needs a search engine provider and opt-in index configuration, and it does not give us brand/price facets or our
  price sorts. The in-memory route is simpler at ~170 products. It is the first upgrade when the catalog outgrows
  `CATALOG_SCAN_CAP` or needs typo tolerance.
- **Saleor / Vendure / Shopify Hydrogen**: Medusa is the founder's requirement.
- **Turborepo**: unnecessary with two apps and Make as the entry point.
- **ESLint + Prettier**: slower and two configs; Biome covers both. Next-specific rules (`@next/next`) are covered by
  conventions and review instead.
- **Scraping seen.ae for catalog data**: proposed against (terms and automated-access blocking make scraped data a
  legal and reliability risk for a client-facing build). The founder's idea allowed it, so this needs the founder's
  explicit OK (PRD Open question 1) before E3. Original generated catalog instead.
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
│   │   ├── src/api/middlewares/auth-rate-limit.ts      # Redis rate limit on /auth/customer/emailpass* (E8)
│   │   ├── Dockerfile            # E8 only (pnpm deploy --filter @stella-shop/backend)
│   │   └── static/               # file-local uploads (seed uploads images here in dev; gitignored)
│   └── storefront/               # Next.js app, package "@stella-shop/storefront"
│       ├── src/app/              # routes (contracts/src/routes.ts)
│       ├── src/components/       # shop components composed from @hire-stella/ui
│       ├── src/lib/data/         # data layer (contracts/src/storefront-data.ts)
│       ├── src/lib/medusa/       # sdk client, cookies, error mapping, mappers
│       ├── src/lib/format/       # money, dates, phone
│       └── e2e/                  # Playwright specs
├── contracts/                    # package "@stella-shop/contracts": types, OpenAPI, seed + route spec (built to dist/)
├── docker-compose.yml            # postgres:17, redis:7
├── Makefile, biome.json, pnpm-workspace.yaml, .npmrc, .nvmrc, .env.example
└── docs/
```

`pnpm-workspace.yaml` packages: `apps/*`, `contracts`; exclude `apps/backend/.medusa/**`.

## Components

| Component | Responsibility | Owner epic | Depends on |
|---|---|---|---|
| Workspace + tooling | pnpm workspace + build allow-list, Biome, TS configs, contracts build, Makefile, CI, dotenv-cli wiring | E1 Foundation | — |
| `docker-compose.yml` | Postgres 17 + Redis 7 with healthchecks and named volumes | E1 | Docker |
| `apps/backend` core config | `medusa-config.ts` (Redis event bus, workflow engine, locking; CORS; `file-local` with `backend_url = MEDIA_BASE_URL`; auth emailpass; `http.jwtExpiresIn = JWT_EXPIRES_IN`), migrations, admin user | E1 | Postgres, Redis |
| Seed: commerce setup | Store (AED), region "United Arab Emirates" (`ae`, AED, `pp_system_default`), tax region `ae` 5% `tp_system`, tax-inclusive AED price preference, sales channel, stock location "Dubai Warehouse" (+ its three links), fulfillment set + service zone "UAE", 2 shipping options with type + store rules, publishable key; proven by a Store-API checkout integration test | E1 | Medusa core flows |
| Seed: minimal catalog | 8 categories + subcategories, fixture products from `contracts/seed.md`, collections, sale price list, SVG generator + File Module upload | E1 | above |
| Seed: full catalog | ~160 products, brands, variants, stock; rule tests over `seed-data` | E3 Mock catalog | E1 seed framework |
| `GET /store/catalog/products` | Filter, sort, facets, pagination over products with calculated AED prices | E2 Catalog core | Query, pricing, inventory |
| Catalog UI primitives | `ProductCard`, `PriceTag`, `ProductGrid`, `ProductRow` in `src/components/catalog/`; `listCatalog`, `listCollectionProducts`, `listSaleProducts` | E2 | catalog route |
| Storefront shell | Root layout, theme cookie + toggle, header (with `HeaderAccount` / `HeaderBag` slots), footer, not-found, error boundary, every data-layer stub, `toActionError`, Playwright helpers | E1 | @hire-stella/ui |
| Listing + search pages | `/c/[handle]`, `/search` (incl. collection / on-sale lists), filters, sort, pagination, `search-params.ts` | E4 Category & search | E2, E3 |
| Home + PDP + bag | `/`, `/p/[handle]`, cart data layer, `HeaderBag` + mini-bag drawer, `/cart` | E5 Home, product & bag | E2 |
| Accounts + orders | `/account/*`, auth data layer, `HeaderAccount`, cart transfer, order mapper + `getOrder` / `listCustomerOrders` / `getCustomerOrder`, `OrderDetails` component | E6 Accounts & orders | E1 |
| Checkout + confirmation | `/checkout`, `/order/confirmed/[id]`, checkout data layer | E7 Checkout | E5, E6 |
| Hardening | CSP + security headers, backend auth rate limit, Dockerfile, deploy docs, a11y/perf pass, cross-flow E2E, demo checklist | E8 | all |
| Post-MVP polish | OG images, Lighthouse CI script, seed copy deny-list check | E9 (optional) | E8 |

## Data model

Medusa owns the whole database schema (its modules create and migrate their tables). **We add no custom tables or
modules in the MVP.** Our data lives in standard Medusa entities, with these conventions (source of truth:
`contracts/db-schema.md` and `contracts/seed.md`):

- Product `metadata`: `brand` (string, required), `sort_rank` (int, featured order), `specs`
  (`{ label, value }[]`), `seed_key` (string, idempotency), `released` (ISO date, "newest" sort; Medusa's product
  workflows cannot set `created_at`), `image_version` (image re-upload key).
- Images: generated SVGs uploaded by the seed through the File Module (`uploadFilesWorkflow`); URLs come back from
  the provider (`file-local` → `MEDIA_BASE_URL/...`, S3 in production). Nothing hard-codes an image host.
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

Catalog route algorithm (MVP). Pure steps live in `src/lib/catalog/` and are unit tested; the route only loads
data and calls them.

1. **Sales channel**: `req.publishable_key_context.sales_channel_ids` (set by Medusa's publishable-key middleware for
   `/store/*`). Load the channel's product ids through the product ↔ sales-channel link
   (`query.graph({ entity: 'product_sales_channel', fields: ['product_id'], filters: { sales_channel_id } })`).
2. **Category / collection**: resolve the category handle to its id plus descendant ids
   (`query.graph` on `product_category` with `handle` and `category_children`); unknown → 404. Resolve the
   collection handle to its id; unknown → 404.
3. **Load** (one `query.graph` on `product`, at most `CATALOG_SCAN_CAP`): filters `id in channel ids`,
   `status: 'published'`, plus `categories.id` / `collection_id` when given. Fields: `id, handle, title, subtitle,
   description, thumbnail, metadata, collection_id, categories.handle, variants.id, variants.manage_inventory,
   variants.calculated_price.*`. Pricing needs an explicit context:
   `context: { variants: { calculated_price: QueryContext({ region_id, currency_code: 'aed' }) } }`.
4. **Stock**: `variants.inventory_quantity` is a virtual field that `query.graph` does not fill. Call
   `getVariantAvailability(query, { variant_ids, sales_channel_id })` from `@medusajs/framework/utils` once for all
   loaded variants; `in_stock` = managed ? availability > 0 : true.
5. **In memory** (pure functions, in this order): map to `ProductCard` → `q` (case-insensitive substring on title,
   subtitle, description and `metadata.brand`; not done in SQL because `metadata.brand` is not searchable) → facets
   (brands without the brand filter, price without the price filter, categories with all filters) → brand, price,
   in-stock, on-sale, `exclude_id` filters → sort (`newest` uses `metadata.released`) → paginate.

## Caching and revalidation

- Catalog reads (`listCategories`, `getCategory`, `listCatalog`, `getProduct`, `listCollectionProducts`,
  `listSaleProducts`, `getRegion`) use `sdk.client.fetch(path, { next: { revalidate: 60, tags: [...] } })`: the
  js-sdk's `store.*` helpers do not pass Next's fetch options. Tags only from `CACHE_TAGS`. Admin edits appear within
  60 s through time-based revalidation (PRD F11); there is no Admin → storefront webhook in MVP. If one is added
  later it calls `revalidateTag(tag, 'max')` (Next 16 signature).
- Cart, customer, checkout and order reads are `cache: 'no-store'`. Server Actions that change them call `refresh()`
  from `next/cache` so the current page re-renders with fresh data (read-your-writes), and `revalidatePath('/',
  'layout')` when the header changes (login, logout, add to bag from a page whose layout shows the badge). No
  `revalidateTag('cart')`: no-store reads have nothing to revalidate.
- **Rendering**: the root layout reads cookies (theme, cart count, customer) and the CSP nonce, so every route is
  dynamically rendered. Accepted: catalog data still comes from the fetch cache, so a dynamic render is a few cached
  fetches. E1 records the shell's first-load JS from `next build` output and fails CI if it exceeds 200 kB gzip;
  `next.config` sets `experimental.optimizePackageImports: ['@hire-stella/ui', 'lucide-react']`.
- No Medusa backend caching module (see Stack).

## Auth and permissions

- **Shoppers**: Medusa customer auth via the `emailpass` provider. Login = `POST /auth/customer/emailpass` → JWT.
  Register = `POST /auth/customer/emailpass/register` (token) → `POST /store/customers` with that token → login, with
  the recovery path for a half-finished registration specified on `Register` in `contracts/src/storefront-data.ts`.
  An email used only for guest orders registers normally (Medusa keeps guest and registered customers apart).
- JWT lifetime: `projectConfig.http.jwtExpiresIn = JWT_EXPIRES_IN` (`7d`; Medusa's default is `1d`), equal to the
  `_stella_jwt` cookie's 7-day max age, so the cookie never outlives the token. `getCustomer()` still treats a 401
  as signed out and clears the cookie.
- The storefront stores the JWT in an **httpOnly, Secure (prod), SameSite=Lax** cookie `_stella_jwt` and sends it
  as `Authorization: Bearer` from server code only. The browser never sees Medusa tokens.
- Bag id in httpOnly cookie `_stella_cart_id` (30 days). On login/register the cart is transferred to the customer
  (`POST /store/carts/{id}/customer`). **Logout deletes `_stella_jwt`, `_stella_cart_id` and `_stella_last_order`.**
- `src/proxy.ts` (Next 16.4; `middleware.ts` is the old name and is not used) does two things: sets the CSP nonce
  (Security) and redirects `/account/*` (except `login`, `register`) to `/account/login?next=` when `_stella_jwt` is
  absent. Pages still verify via `getCustomer()`.
- Order detail in account verifies `order.customer_id === customer.id`; otherwise 404.
- **Confirmation page** `/order/confirmed/[id]`: Medusa 2.23.1's `GET /store/orders/:id` has no authentication
  (checked in `api/store/orders/middlewares.js`), and the order holds email, phone and address. The storefront gates
  it: `placeOrder` sets httpOnly `_stella_last_order` = order id for 1 hour; `getOrder` returns the order only when
  that cookie matches or the signed-in customer owns it, otherwise the page 404s. `noindex`.
- **Operators**: Medusa Admin users (`medusa user` CLI in `make setup`). Admin is served by the backend at `/app`.
- **Publishable key**: server-only env `MEDUSA_PUBLISHABLE_KEY`. In development, if unset, the storefront reads the
  key the seed writes to `<repo root>/.stella/dev-publishable-key` (gitignored, not an env file). Production must
  set the env var. The publishable key is **not a secret** (it only scopes the Store API to a sales channel); the
  Store API and `/auth/customer/*` are public on the backend, so protections must live in the backend.

## Theme and design system usage

- Fonts are **self-hosted with `next/font/google`** (Poppins 600/700/800 as `--hs-font-display`, Montserrat
  400/500/600 as `--hs-font-body`, `display: 'swap'`), set as CSS variables on `<html>`. **Do not import
  `@hire-stella/ui/fonts.css`**: it `@import`s fonts.googleapis.com (render-blocking, and needs CSP exceptions).
- `app/layout.tsx` imports `@hire-stella/ui/styles.css`, then `globals.css` which contains
  `@import "tailwindcss"; @import "@hire-stella/ui/tailwind.css";`.
- `<HireStellaTheme theme={themeFromCookie ?? 'light'}>` wraps `<ToastProvider>` in the root layout. Theme cookie
  `stella_theme` (`light` | `dark`). The toggle is a client component that sets the cookie, sets
  `data-hs-theme` on the theme root immediately, and calls `router.refresh()`.
- HireStella components are composed into shop components (`ProductCard`, `PriceTag`, `VariantPicker`,
  `ProductGallery`, `QuantityStepper` = `NumberInput`, `MiniBag` = `Drawer`, `CheckoutStepper` = `Stepper`,
  `FilterPanel` = `Checkbox` + two `NumberInput`s for the price range (HireStella `Slider` is single-thumb) in a
  `Drawer` on mobile). Layout uses Tailwind with `hs-*` tokens.
- `Drawer` takes a physical `side` (`'right' | 'left'`); pick it from `dir` (`ltr` → `right`) through one helper so
  RTL flips it.
- Validation rules and their copy (email, UAE mobile, password, required) live in one pure isomorphic module,
  `src/lib/validation.ts`, unit tested. Client forms wrap them as `useForm` rules; Server Actions use them in zod
  schemas. HireStella's `validators` are not used, because they come from a `'use client'` entry and cannot run in
  Server Actions.
- Navigation controls (header account/bag, pagination) are `next/link` anchors styled with the `hs-iconbtn` classes
  or `hs-*` tokens, because HireStella `IconButton` and `Pagination` render buttons without `href`. Pagination links
  are real `<a href>`s, so listings work without JavaScript and are crawlable.
- Stella-AI-specific components (`CommandSurface`, `AnalysisSequence`, `Diagnosis`, `Specialist*`, `WorkforceMap`,
  `HandoffCard`, `StellaStar`, `Hero` default copy) are **not used** in the shop. See `docs/CONVENTIONS.md`.

## Deployment and environments

| Env | Storefront | Backend | Data |
|---|---|---|---|
| Local (`make dev`) | `next dev` on http://localhost:3100 | `medusa develop` on http://localhost:9000 (Admin `/app`) | Docker Compose Postgres :5442, Redis :6390 |
| CI | `next build` + `next start` for E2E | `medusa build` + start from `.medusa/server` | GitHub Actions services; `make setup` seeds |
| Preview / prod (later) | **Vercel**, deployed only by pushing to GitHub (never `vercel` CLI from a laptop); env vars set in Vercel incl. `NPM_TOKEN` | Container image from `apps/backend/Dockerfile` (E8): builds contracts, `pnpm deploy --filter @stella-shop/backend` so the workspace package is in the image, `medusa build`, runs `.medusa/server`; `predeploy` = `medusa db:migrate`; server + worker via `MEDUSA_WORKER_MODE`; container host TBD | Managed Postgres + Redis; S3 file provider instead of file-local |

**Production seeding** (documented by E8 in `docs/DEPLOY.md`): with the S3 file provider configured, run the same
seed once as a one-off job of the backend image (`medusa exec ./src/scripts/seed.js` with `SEED_MODE=full`); it
uploads images through the File Module, so URLs point at the bucket. Then set the printed publishable key in Vercel
as `MEDUSA_PUBLISHABLE_KEY`.

`make` targets: `setup` (pnpm install, build contracts, compose up, wait healthy, migrate, seed, create admin), `dev` (compose up +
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
- Input validation: zod on the custom backend route; shared rules from `src/lib/validation.ts` in `useForm` and in
  the zod schema of every Server Action.
- CORS: `STORE_CORS` = storefront origin only; `ADMIN_CORS`/`AUTH_CORS` explicit.
- Security headers (E8), set in `src/proxy.ts` per request:
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'nonce-<n>' 'strict-dynamic'; style-src 'self'
    'unsafe-inline'; img-src 'self' data: blob: <every MEDIA_HOSTS origin>; font-src 'self'; connect-src 'self';
    frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`. The nonce is generated in
    `proxy.ts`, passed via the `x-nonce` request header, and Next applies it to its inline scripts; the JSON-LD
    `<script>` gets it explicitly. `style-src 'unsafe-inline'` is needed for SSR `style` attributes. Fonts are
    self-hosted, so no Google origins. Any new origin (e.g. a jsDelivr brand asset) must be added here explicitly;
    the MVP uses none. Development adds `'unsafe-eval'` to `script-src` (React refresh) only when
    `NODE_ENV=development`.
  - `Strict-Transport-Security` (prod), `X-Content-Type-Options: nosniff`, `Referrer-Policy:
    strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation off).
  - E8 adds an E2E check: zero CSP violations in the console on every page of the cross-flow suite.
- Rate limiting (E8) lives in the **backend**, because `/auth/customer/*` is reachable without the storefront: a
  middleware on `/auth/customer/emailpass*` does a fixed-window `INCR`/`EXPIRE` in Redis keyed by route + client IP
  (`AUTH_RATE_LIMIT_MAX` per `AUTH_RATE_LIMIT_WINDOW_SECONDS`, 429 `{ type: 'rate_limited' }`). The client IP is
  `x-stella-client-ip` only when the request also carries `x-stella-proxy-secret = STOREFRONT_PROXY_SECRET` (the
  storefront sets both from the platform-provided client IP, never from a raw `x-forwarded-for`); otherwise the
  socket IP. No in-memory limiter in the storefront (useless on serverless).
- Seeded admin password is a dev default only; production requires a new one.
- No scraping, no third-party data (pending founder confirmation of PRD Open question 1).

## Decisions

- 2026-11-28 · Medusa 2.23.1, Next 16.4, React 19.3, Tailwind 4.3, TypeScript 5.9.3, Node 24, pnpm 11.29.0. (architect)
- 2026-11-28 · Proposed: no scraping of seen.ae; original generated catalog. Needs founder sign-off (PRD Open
  question 1) before E3. (architect)
- 2026-11-28 · One custom route for catalog listing/search instead of a search engine; revisit above 1,000
  products. (architect)
- 2026-11-28 · Storefront data layer returns our own view models; Medusa types stay inside `src/lib`. (architect)
- 2026-11-28 · Generated SVG images uploaded by the seed through the File Module (file-local in dev, S3 in prod);
  no hand-built image URLs. (architect, revised after critique)
- 2026-11-28 · Ports: storefront 3100, backend 9000, Postgres 5442, Redis 6390 (other local projects use 3000–3010,
  5432, 8000). (architect)
- 2026-11-28 · Billing = shipping address; single test payment provider; two flat-rate shipping options. (architect)
- 2026-11-28 · `medusa build` keeps pnpm's default isolated linker. With it the admin Vite build failed:
  `Rolldown failed to resolve import "@medusajs/dashboard" from ".medusa/client/entry.jsx"` (and then
  `"@medusajs/admin-shared" from "virtual:medusa/i18n"`), because both are dependencies of
  `@medusajs/admin-bundler`, not of the backend. `node-linker=hoisted` in `apps/backend/.npmrc` had no effect: pnpm
  11 takes `nodeLinker` only from the workspace root and would hoist the whole workspace. Instead
  `medusa-config.ts` resolves both packages through `@medusajs/medusa` → `@medusajs/admin-bundler` and aliases
  them in `admin.vite`. Revisit when upgrading Medusa. (E1-T2)
- 2026-11-28 · The backend imports contract runtime values through `src/lib/contracts-runtime.ts` (`require()`
  of the CJS build, types via a `resolution-mode: import` type import). A plain `import` from
  `@stella-shop/contracts` fails TS1479 under `module: Node16`, because the contracts `exports` give one top-level
  `types` (ESM `index.d.ts`) for both conditions. (E1-T2)

### Revision v2 (critique of 2026-11-28)

Accepted and applied (summary): E4→E3-style hidden dependencies removed by a new **E2 Catalog core** epic that owns
the catalog route, `ProductCard`/`PriceTag` and `listCatalog`/`collections.ts`; listing E2E runs on the full seed
(E4 depends on the Mock catalog epic, `mobiles-tablets` has exactly 28 products); F10 owned by E1 and F11 by E5;
fonts via next/font and a nonce CSP; logout clears bag and session; register recovery; per-line quantity cap; bag
problem lines; checkout edit/idempotency rules; `_stella_last_order` gate on confirmation; Caching Module removed
(WIP flag in 2.23.1); contracts built with tsup; data-layer stubs and header slots in E1; Playwright
`loginViaApi`/`adminApi` helpers; Medusa v2 seed requirements for shipping; catalog route mechanics; `released`
instead of `created_at`; `JWT_EXPIRES_IN=7d`; Totals source fields; Next 16 caching APIs; link-based navigation
controls; pnpm 11.29.0 + build allow-list; dotenv-cli env loading and `MEDIA_BASE_URL`; Dockerfile moved to E8;
backend Redis rate limiter; founder prerequisites; seen.ae as an open question; testable seed ranges; error
mapping table; Search Module noted; demo checklist file; step-count metric; guest-order limitations stated.

Rejected or changed, with reasons:
- 2026-11-28 · **Split E1 into two epics (E1a backend, E1b storefront)**: not split. Both halves edit the same root
  files (workspace, Makefile, CI, Biome, `.env.example`), and the handbook makes Epic 1 a single Foundation. Instead
  E1's lead runs two parallel task tracks after one scaffold task (backend: compose, config, seed, checkout
  integration test; storefront: shell, stubs, Playwright helpers), and the Dockerfile moved to E8, which shortens
  the critical path the same way.
- 2026-11-28 · **Pagination filler products in the minimal seed**: not taken. Thirty filler products would distort
  the full catalog's per-category rules. Listing E2E runs on the full seed instead and E4 depends on E3, which can
  run in parallel with E2.
- 2026-11-28 · **`/collections/[handle]` and `/deals` routes**: not added. `/search` lists a collection or the sale
  range when given `collection` / `on_sale` without `q`, which reuses the whole listing page (one page, no new
  route). The footer "Help" column is dropped rather than inventing help pages.
- 2026-11-28 · **Make HireStella `IconButton`/`Pagination` linkable in hirestella-ui 1.1 first**: not taken for MVP
  (cross-repo dependency on the critical path). Documented exception instead: navigation controls are `next/link`
  styled with `hs-iconbtn` classes. A 1.1 change can replace them later.
- 2026-11-28 · **Fetch the bag badge client-side so catalog pages can be statically cached**: not taken. The nonce
  CSP already makes every page dynamic; catalog fetches stay cached in the data cache. E1 guards the JS budget.
- 2026-11-28 · **Contracts option (b), types-only imports plus copied constants**: not taken; a tsup build (option a)
  keeps one source of truth without a parity test.
- 2026-11-28 · **Lighthouse script and OG images in MVP**: moved to the optional E9. The PRD Lighthouse targets
  are checked once by hand in E8 and recorded in the demo checklist. The seed deny-list lint is replaced by reviewer
  checks plus the E9 script. The 1,000-product scan-cap warning is dropped; the cap stays as a constant.
