# Conventions

Stack: pnpm monorepo · Medusa v2 backend (`apps/backend`) · Next.js App Router storefront (`apps/storefront`) ·
HireStella UI + Tailwind v4 · shared `contracts/`. Read `docs/ARCHITECTURE.md` first. When this file and the
surrounding code disagree, this file wins; when this file and `contracts/` disagree, stop and report it.

## General

- TypeScript `strict`, no `any` (use `unknown` + narrowing), no non-null `!` except in tests.
- Biome formats and lints everything: 2 spaces, single quotes, semicolons, trailing commas, line width 110. Run
  `make lint` (check) or `pnpm biome check --write` (fix). Do not add ESLint or Prettier.
- File names: `kebab-case.ts` for modules, `PascalCase.tsx` for React components, `*.test.ts(x)` beside the code for
  unit tests, `*.spec.ts` for Playwright and backend integration tests.
- Imports: `@/…` alias inside the storefront (`src/`), `@stella-shop/contracts` for shared types. No relative imports
  that climb more than two levels.
- Exports: named exports only (Next.js `page`/`layout`/`route` defaults are the exception).
- No `console.log`. Backend uses the Medusa logger; storefront logs only in `src/lib/medusa/errors.ts` and error
  boundaries.
- Dependencies: add with `pnpm --filter <pkg> add <dep>@<exact>`; justify every new runtime dependency in the PR.
  Never add another UI/component library, CSS-in-JS, or a state management library.
- Config: read env vars only in `apps/backend/medusa-config.ts`, `apps/storefront/src/lib/env.ts` (zod-validated)
  and test setup. Every new variable goes into `.env.example` and `contracts/env.md` (contract change → architect).

## Storefront (`apps/storefront`)

### Layout

```
src/app/                      # routes only; see contracts/src/routes.ts
  (shop)/layout.tsx           # header + footer shell
  (shop)/page.tsx             # home
  (shop)/c/[handle]/page.tsx
  (shop)/search/page.tsx
  (shop)/p/[handle]/page.tsx
  (shop)/cart/page.tsx
  (checkout)/checkout/page.tsx   # minimal header, no footer
  (shop)/order/confirmed/[id]/page.tsx
  (shop)/account/...
src/proxy.ts                  # CSP nonce + /account guard (Next 16 name; never middleware.ts)
src/components/<area>/        # area = layout | catalog | product | cart | checkout | account | common
src/components/layout/HeaderBag.tsx, HeaderAccount.tsx   # header slots (props fixed in contracts/src/routes.ts)
src/lib/data/<area>.ts        # data layer, exactly the functions in contracts/src/storefront-data.ts
                              # areas: regions, categories, catalog, collections, products, cart, checkout,
                              # orders, customer, theme; index.ts wires them (E1 only)
src/lib/medusa/               # sdk.ts, cookies.ts, errors.ts, mappers/*.ts  (server-only)
src/lib/format/               # money.ts, date.ts, phone.ts (pure, isomorphic)
src/lib/validation.ts         # shared field rules + copy for useForm AND zod (pure, isomorphic)
src/lib/search-params.ts      # parse/serialize listing URL params (pure, never throws)
src/lib/env.ts                # zod-validated env + REPO_ROOT
e2e/                          # Playwright specs; e2e/helpers/ (E1): loginViaApi, adminApi, createCustomerViaApi,
                              # cartViaApi (create cart, add line, set _stella_cart_id), placeOrderViaApi, checkA11y
```

### Ownership of shared files

- `src/lib/data/index.ts`, `src/app/layout.tsx`, `src/app/(shop)/layout.tsx` and the header/footer: E1 only.
  Later epics change only their own area files and slot components (see `contracts/src/routes.ts`).
- E1 creates every data function as a typed stub (see the top of `contracts/src/storefront-data.ts`); an epic
  implementing an area replaces the bodies and never renames or adds exports.

### Server vs client

- Pages and layouts are Server Components. Fetch data in the page through `@/lib/data`, pass plain view models down.
- A component gets `'use client'` only if it needs state, effects, event handlers or browser APIs. Keep client
  components small and leaf-level (e.g. `AddToBagButton`, `VariantPicker`, `FilterPanel`, `ThemeToggle`).
- HireStella components whose props are functions (`onClick`, `onChange`, `Tabs.onChange`) must be rendered from a
  client component.
- Mutations are Server Actions in `src/lib/data/*.ts` (files start with `'use server'` for actions; read functions
  live in the same area file but in a separate `*-queries.ts` with `import 'server-only'` if mixing is awkward).
  They return `ActionResult<T>`; client components call them with `useTransition` / `useActionState` and render
  `error.message` / `fieldErrors`. Submit buttons are disabled with a `Loader` while pending (no double submits).
- After a mutation, call `refresh()` from `next/cache` (and `revalidatePath('/', 'layout')` when the header changes).
  Never `revalidateTag('cart')`; single-argument `revalidateTag` is deprecated in Next 16.
- Never call Medusa from the browser. Never import `@medusajs/*` outside `src/lib/medusa` and `src/lib/data`.

### HireStella UI rules (adapted for commerce)

- Use `@hire-stella/ui` for every control: `Button`, `IconButton` (always `label`), `Input`/`Select`/`Textarea`,
  `SearchField`, `Checkbox`, `RadioGroup` (`variant="cards"` for delivery/payment), `Chip`/`ChipGroup` (active filter
  chips), `NumberInput` (quantity; price min/max), `Card`, `Badge`, `Breadcrumbs`,
  `Stepper`, `Drawer` (mini-bag, mobile filters, mobile menu), `Menu`, `Accordion`, `DescriptionList`, `Alert`,
  `EmptyState`, `Skeleton`, `Loader`, `useToast`, `Footer`, `Logo`, `Text`, `Eyebrow`, `Divider`, `useForm` +
  rules from `@/lib/validation`, `FormSection`, `FormActions`, `StatusTag`.
- **Documented exception: navigation is links.** HireStella 1.0.0 `IconButton` and `Pagination` render `<button>`s
  with no `href`. Anything that navigates (header account and bag, pagination, subcategory chips, "View all") is a
  `next/link` anchor styled with `hs-iconbtn hs-iconbtn--ghost hs-iconbtn--md` or `hs-*` token utilities, with an
  accessible name. Never put a button inside a link. Pagination is our `PaginationLinks` component (E1, in
  `src/components/common/`) that mirrors HireStella `Pagination`'s look with `<a href>`s.
- Do not use HireStella `validators` (they come from a `'use client'` entry and cannot run in Server Actions) or
  `Slider` (single-thumb) for the price range.
- `Drawer` side comes from `drawerSide(dir)` in `src/components/common/` (`ltr` → `'right'`), never a literal.
- Build shop-specific components (product card, gallery, price tag, variant picker) by **composing** those and
  Tailwind utilities with `hs-*` tokens (`bg-hs-surface`, `text-hs-text-muted`, `rounded-hs-card`,
  `font-display`). Never hard-code hex colours, font families, or off-scale spacing (4 px scale only).
- **One primary button per view** (orange): PDP "Add to bag", bag "Go to checkout", each checkout step's continue
  button, "Place order", auth forms. Everything else is `secondary` or `tertiary`.
- Sale badges use `Badge tone="outline"` ("-20%"), not orange. Prices use body text colour; the original price is
  `text-hs-text-muted line-through`.
- No red exists: problems use `Alert tone="signal"` or field `error` (icon + sentence saying how to fix it).
  Success uses `tone="success"`.
- Do not use Stella-AI components (`CommandSurface`, `AnalysisSequence`, `Diagnosis`, `SpecialistCard`,
  `WorkforceMap`, `HandoffCard`, `Conversation`, `StellaStar`) or the `Hero` pattern's default copy. The home hero
  is a custom section built from `Text`, `Button` and a generated image.
- Logo: `<Logo variant="symbol" surface="auto" />` plus the text "Stella Shop" in `Text`; never retype or rebuild the
  HireStella wordmark.
- Copy: buttons describe the next action ("Add to bag", "Go to checkout", "Continue to delivery", "Place order",
  "Sign in", "Create account", "Clear filters"). Never "Submit", "Click here", "Learn more", "Get started". Error
  messages say how to fix the problem. Sentence case everywhere.
- Icons: `lucide-react`, `strokeWidth={1.5}`, decorative icons `aria-hidden`.
- Images: `next/image` with explicit `sizes`; product images are SVG from the file store, so pass `unoptimized`
  when `src` ends in `.svg`. Always meaningful `alt` (product title + variant/colour) or `alt=""` if decorative.
- Fonts come from `next/font` in the root layout (`--hs-font-display`, `--hs-font-body`). Never import
  `@hire-stella/ui/fonts.css` or any remote font/script/style: the CSP allows none.
- Inline `<script>` (JSON-LD) must carry the nonce from `headers().get('x-nonce')`.
- RTL-ready: use logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`), never
  `ml-*`/`mr-*`/`left-*`/`right-*`/`text-left`. Arrows that imply direction get `rtl:rotate-180`.
- Every page works at 375 px. Mobile-first Tailwind (`sm:` 640, `md:` 768, `lg:` 1024, `xl:` 1280).

### Data, money, URLs

- Money: always `formatMoney(money)` from `@/lib/format/money` (`Intl.NumberFormat('en-AE', { style: 'currency',
  currency })`). Amounts are major units (number). Never do float maths for display totals; totals come from Medusa.
- Listing URL params are parsed/serialized only through `@/lib/search-params` (`parseListingParams`,
  `toListingQuery`). Filters reset `page`.
- Links use `href` builders from `contracts/src/routes.ts` (`routes.product(handle)`), never string-concatenated.
- Catalog reads: `sdk.client.fetch(path, { next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags } })` with tags
  only from `CACHE_TAGS`. Cart/customer/checkout/order reads: `cache: 'no-store'`.
- Medusa errors become `ActionError`s only through `toActionError()`, which implements `ERROR_MAPPING` in
  `contracts/src/storefront-data.ts`. Never write error copy for Medusa failures elsewhere.
- Contracts: import from `@stella-shop/contracts` (the built package). After pulling contract changes run
  `pnpm --filter @stella-shop/contracts build` (`make setup` does it).

### Errors and loading

- Each route segment that fetches has `loading.tsx` with `Skeleton`s shaped like the content.
- `not-found.tsx` at root and `notFound()` for unknown handles/ids. `error.tsx` at the shop group shows an
  `EmptyState` with "Try again" (calls `reset`).
- Data functions map Medusa errors through `toActionError()`; read functions return `null` for not-found and throw
  for anything else (caught by `error.tsx`).

### SEO

- `generateMetadata` on every page: `"<Page> | Stella Shop"`; category and product pages set canonical URLs and
  Open Graph. Product page renders JSON-LD `Product`. Checkout, cart, account and confirmation are `noindex`.
- `app/sitemap.ts` (home, categories, products) and `app/robots.ts` (Hardening).

### Adding a page

1. Confirm the route exists in `contracts/src/routes.ts` (if not: contract change, stop).
2. Create `src/app/(group)/<path>/page.tsx` (+ `loading.tsx`), fetch via `@/lib/data`, render components.
3. Add `generateMetadata`.
4. Add a Playwright spec in `e2e/<flow>.spec.ts` covering the PRD acceptance criteria; add an axe check.

### Adding a data function

1. Signature must match `contracts/src/storefront-data.ts` exactly.
2. Implement in `src/lib/data/<area>.ts` using `sdk` from `@/lib/medusa/sdk`; map responses with a mapper in
   `src/lib/medusa/mappers/` (unit tested with recorded Medusa JSON fixtures in `src/lib/medusa/__fixtures__/`).
3. Unit test the mapper and the error mapping; behaviour is covered end to end by Playwright.

## Backend (`apps/backend`)

- Follow Medusa v2 docs for file-based routing: `src/api/<path>/route.ts` exporting `GET`/`POST` handlers typed with
  `MedusaRequest`/`MedusaResponse`. Store routes go under `src/api/store/`.
- Validate query/body with zod schemas in `validators.ts` and register them in `src/api/middlewares.ts`
  (`validateAndTransformQuery` / `validateAndTransformBody`). Handlers read `req.validatedQuery` / `req.validatedBody`.
- Read data with Query (`req.scope.resolve(ContainerRegistrationKeys.QUERY)` → `query.graph`). Mutate data only via
  Medusa workflows (`@medusajs/medusa/core-flows`) or custom workflows in `src/workflows/`; never call module
  services' write methods from a route.
- Throw `new MedusaError(MedusaError.Types.NOT_FOUND | INVALID_DATA, message)` for expected errors.
- Keep business logic in pure functions in `src/lib/<area>/` with Jest unit tests (`*.unit.spec.ts`); routes stay
  thin. HTTP behaviour is tested with `medusaIntegrationTestRunner` in `integration-tests/http/*.spec.ts`, which
  seeds its own minimal data via the seed helpers.
- Response shapes for custom routes must match `contracts/openapi.yaml` and `contracts/src/catalog.ts`; integration
  tests assert them.

### Seed

- `src/scripts/seed.ts` is **idempotent**: re-running it updates existing records matched by handle /
  `metadata.seed_key` / name instead of duplicating. `make seed` runs it; `make reset-db` drops and reseeds.
- Seed data is authored in TypeScript under `src/scripts/seed-data/` (one file per top-level category), typed with
  `SeedProduct` from `contracts/src/seed.ts`. Deterministic: no `Math.random()`, use the seeded PRNG helper.
- Images are generated in memory by `src/scripts/seed-images/` and uploaded with `uploadFilesWorkflow` (File
  Module). Store only the URLs the upload returns; never build image URLs by hand. Re-upload only when
  `metadata.image_version` changes.
- Shipping options, stock location links, shipping profile and tax provider follow `contracts/seed.md` → Commerce
  setup exactly; the Store-API checkout integration test (E1) must stay green.
- Fixture products and handles in `contracts/seed.md` must always exist with the documented options, prices and
  stock; E2E depends on them.
- All product text is original. Never copy names, descriptions or images from any real store.

### Migrations

- No custom modules in MVP. If a later task adds a module/data model: `medusa db:generate <module>` then
  `medusa db:migrate`; commit generated migration files; never edit a merged migration.

## Testing

- **Unit** (Vitest in storefront/contracts, Jest in backend): pure functions, mappers, validators, small client
  components (Testing Library, query by role/label). No network.
- **Backend integration**: Jest + `medusaIntegrationTestRunner` against Postgres from Compose/CI services.
- **E2E**: Playwright in `apps/storefront/e2e`, projects `mobile` (375×812) and `desktop` (1280×800). Use
  role/label locators (`getByRole('button', { name: 'Add to bag' })`); `data-testid` only where no accessible name
  exists, named `kebab-case`. Each spec is independent: create a new customer with a unique email
  (`e2e+<uuid>@stella.test`) and its own bag; never depend on order between specs. Use fixture products from
  `contracts/seed.md`. Run `checkA11y` (axe) once per page in each flow.
- E2E runs against the **full seed**. Set up state through the shared helpers in `e2e/helpers/` (E1), not through
  another epic's UI: `createCustomerViaApi` + `loginViaApi(context, customer)` for a signed-in browser,
  `cartViaApi` for a bag, `placeOrderViaApi` for an order, `adminApi` (Admin API with `MEDUSA_ADMIN_*`) to change
  stock or prices. A spec that changes a fixture's stock or price restores it in `afterEach`, and only touches the
  variant it owns (stock specs: `marina-yoga-mat` Sea Blue for the bag, `halo-buds-pro` for checkout; price spec:
  `karak-co-chai-blend` only). Specs that mutate shared fixtures run in a serial Playwright
  project `mutating` that lists `mobile` and `desktop` as `dependencies`, so it runs after them.
- Tests must fail without the change they cover. No `.skip`, `.only` or `test.fixme` on main. No fixed `sleep`s —
  wait for UI state.

## Git and PRs

Follow `CLAUDE.md`. Commit types: `feat`, `fix`, `test`, `refactor`, `chore`, `docs`, `ci`. Keep PRs under 800
changed lines excluding `pnpm-lock.yaml` and generated files. Lockfile changes only via `pnpm install`.
