# Contracts

DB schema, API spec, shared types and route map. Written by the architect, frozen after Foundation.
Tasks build against these; changes need the architect and the founder.

| File | What it fixes | Main consumers |
|---|---|---|
| `src/domain.ts` | Storefront view models (`ProductCard`, `ProductDetail`, `CartView`, `OrderView`, …), `UAE_EMIRATES`, checkout steps | storefront UI + data layer |
| `src/catalog.ts` | `GET /store/catalog/products` query/response types, sorts, page sizes | backend route, storefront data layer |
| `src/storefront-data.ts` | Exact signatures of every `src/lib/data/*` function and Server Action, `ActionResult`, error codes, cookie names, cache tags, order status mapping | storefront |
| `src/routes.ts` | Route map + href builders, listing URL params, screen list with owner epics, header/footer shell spec | storefront |
| `src/seed.ts` | Seed data types + fixed commerce setup (`SEED_COMMERCE`) | backend seed |
| `openapi.yaml` | Custom backend route spec + the Medusa Store API endpoints the storefront uses | backend, storefront |
| `seed.md` | Category tree, brands, fixture products (E2E relies on them), full-seed rules, image generation | backend seed, E2E |
| `db-schema.md` | Medusa-owned schema + our metadata/field conventions | backend |
| `env.md` | Every environment variable with dev defaults | everyone |

This folder is the workspace package `@stella-shop/contracts` (TypeScript source, no build step). Import from
`@stella-shop/contracts`.
