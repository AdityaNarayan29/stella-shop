# Epics

The epic plan for Stella Shop, as revised after critique. Work is tracked here and in GitHub pull requests (ClickUp is not used for this product).

**Stack:** pnpm 11.29.0 monorepo (build allow-list committed). MedusaJS 2.23.1 backend + Admin on Postgres 17 and Redis 7 (event bus, workflow engine and locking; no Caching Module, which is behind a WIP flag). Next.js 16.4 App Router storefront (React 19.3, Server Components and Server Actions, proxy.ts with a nonce CSP) built only from @hire-stella/ui 1.0.0 + Tailwind 4.3, fonts self-hosted with next/font. Shared @stella-shop/contracts built with tsup (ESM+CJS). Env loaded through dotenv-cli in every runner. Biome, TypeScript 5.9.3, Vitest, Jest + medusaIntegrationTestRunner, Playwright 1.65 + axe. Make targets, GitHub Actions CI. Storefront deploys to Vercel via GitHub; the backend ships as a container image (Dockerfile in E8) with S3 file storage in production.

## E1 · Foundation

**Depends on:** none

**Goal:** The whole stack runs locally with `make setup && make dev`. The backend seeds a commerce setup that is proven to complete a checkout. The storefront shell, every data-layer stub, the header slots and shared test helpers are in place, so the feature epics can run in parallel without touching shared files.

**Acceptance**

- [ ] First task checks the PRD 'Founder prerequisites' (origin remote, NPM_TOKEN Actions secret, package read access for Hire-Stella/hirestella-ui) and reports blocked, listing what is missing, if any are absent
- [ ] pnpm workspace (apps/*, contracts) with packageManager pnpm@11.29.0, the build allow-list in pnpm-workspace.yaml, root .npmrc for @hire-stella, .nvmrc 24, Biome, strict TS configs
- [ ] `medusa build` (including the admin build) passes with the default linker; if it does not, node-linker=hoisted is set for apps/backend and the reason is recorded
- [ ] contracts built with tsup to dist (ESM+CJS+d.ts); make setup and CI build it first; the backend imports runtime constants (SEED_COMMERCE, CATALOG_SORTS) from the built package
- [ ] Every package script loads env via dotenv-cli (.env then .env.example); .env.example mirrors contracts/env.md exactly; REPO_ROOT helper resolves .stella/
- [ ] docker-compose.yml: Postgres 17 on 5442 and Redis 7 on 6390 with healthchecks; medusa-config.ts with event-bus-redis, workflow-engine-redis and locking-redis (no caching module), file-local with backend_url=MEDIA_BASE_URL, http.jwtExpiresIn=JWT_EXPIRES_IN, CORS from env
- [ ] Every Makefile target implemented: setup (install, build contracts, compose up, migrate, seed, create admin), dev, lint, typecheck, test, e2e, build, ci, plus seed, reset-db, link-ui; .github/workflows/ci.yml from template (job `ci`), green with the NPM_TOKEN secret
- [ ] Idempotent seed (SEED_MODE minimal|full) creates the commerce setup exactly as in contracts/seed.md: shipping option type and store rules, product shipping_profile_id, stock-location links to the sales channel, fulfillment set and manual_manual, tax provider tp_system, publishable key written to <repo>/.stella/dev-publishable-key
- [ ] Seed creates the category tree, both collections, the Weekend deals price list and all 10 fixture products, with metadata.released and SVG images uploaded via uploadFilesWorkflow (re-uploaded only when image_version changes); running it twice leaves record counts unchanged (integration test)
- [ ] Backend integration test completes a cart end to end through the Store API: create cart, add item, set email and address, list shipping options (returns 2 with type.code), add method, payment collection and session, complete
- [ ] Storefront shell: root layout with next/font (Poppins/Montserrat → --hs-font-display/--hs-font-body; no fonts.css), HireStellaTheme from the stella_theme cookie, header (logo + name, categories menu, search field, HeaderAccount and HeaderBag slot files with the props fixed in routes.ts, all navigation as next/link), footer with Shop and Account columns and no Help column, not-found, error boundary, PaginationLinks and drawerSide helpers
- [ ] src/lib/data: every function in StorefrontData created as a typed stub in its area file and wired into index.ts (`satisfies StorefrontData`); getRegion, listCategories, getCategory, getCustomer, getTheme and setTheme are real; getCart stub returns null
- [ ] src/lib/medusa: sdk, cookies, and toActionError implementing ERROR_MAPPING, with unit tests on recorded error fixtures; src/lib/validation.ts and format/money with unit tests
- [ ] Playwright harness (mobile, desktop and a serial `mutating` project that runs after them, against the full seed) with e2e/helpers: createCustomerViaApi, loginViaApi, cartViaApi, placeOrderViaApi, adminApi and checkA11y, each with a smoke test
- [ ] F10 Playwright spec: first visit renders light with no dark flash; the toggle switches immediately, persists across reloads and is server-rendered from the cookie
- [ ] CI records the shell's first-load JS from `next build` and fails above 200 kB gzip; next.config sets optimizePackageImports for @hire-stella/ui and lucide-react
- [ ] /api/health and the backend /health respond; one passing unit, integration and E2E smoke test each

## E2 · Catalog core

**Depends on:** E1

**Goal:** Build the one custom backend route that lists, filters, sorts and paginates products, plus the shared product card and price components and the catalog and collection data functions that both the listing pages and the home/product pages use.

**Acceptance**

- [ ] GET /store/catalog/products matches contracts/openapi.yaml and catalog.ts; the query is validated with zod in middlewares.ts using CATALOG_SORTS and CATALOG_PAGE_SIZES from contracts
- [ ] Mechanics as in ARCHITECTURE: sales channel from req.publishable_key_context through the product-sales-channel link, calculated_price via a QueryContext(region_id, aed), stock via getVariantAvailability, and q, brand, price, stock, sale and exclude_id applied in memory by pure functions in src/lib/catalog (unit tested)
- [ ] Sorts: featured (sort_rank, released desc, id), newest (metadata.released desc, id), price asc/desc, name; facets: brands without the brand filter, price without the price filter, categories with all filters
- [ ] Integration tests on seeded fixtures: category with descendants, collection, unknown category/collection → 404, on_sale (Halo Buds Pro at 279.20 with original 349), in_stock hides zephyr-desk-fan, exclude_id, q matches brand, products outside the sales channel excluded
- [ ] listCatalog (catalog.ts) and listCollectionProducts/listSaleProducts (collections.ts) implemented with sdk.client.fetch and next.revalidate 60 plus CACHE_TAGS; mapper unit tests
- [ ] ProductCard, PriceTag (sale price, struck-through original, -N% outline badge), ProductGrid and ProductRow in src/components/catalog with Testing Library tests, including a quick-add-free card for multi-variant products

## E3 · Mock catalog

**Depends on:** E1

**Goal:** Fill the store with an original, believable UAE catalog of 150–170 products across 8 categories, keeping every fixture unchanged.

**Acceptance**

- [ ] Starts only after the founder answers PRD Open question 1 (seen.ae / category tree)
- [ ] seed-data/*.ts, one file per top-level category, typed with SeedProduct; mobiles-tablets has exactly 28 products and every other category 18–20 (total 150–170), at least 5 per leaf
- [ ] Jest tests over seed-data assert every full-seed rule in contracts/seed.md: ≥60% with variants, allowed option titles, price ranges, the per-category price-ending table, 18–22 on sale, 10–14 featured, 10–14 new-arrivals, 8–12% of variants with stock 0, ≥3 fully OOS products, 2–4 images, 3–6 specs, unique released dates in range
- [ ] Fixtures from contracts/seed.md are unchanged (test compares them field by field)
- [ ] All names, brands and descriptions are original; reviewer checks there are no real brands or store names
- [ ] Image generator produces deterministic SVGs per the seed.md design rules (snapshot test on 3 products); `make reset-db` with SEED_MODE=full completes in under 3 minutes locally

## E4 · Category and search

**Depends on:** E2, E3

**Goal:** Shoppers can browse any category and search the catalog with filters, sort and pagination that all live in a shareable URL. The same page serves the 'View all' lists for collections and sale.

**Acceptance**

- [ ] /c/[handle] meets every PRD F2 criterion on the full seed, including `/c/mobiles-tablets?page=2` showing results 25–28, brand facet counts, the price facet, in_stock and on_sale, Clear filters keeps sort, and unknown handle → 404
- [ ] Subcategory chips are links to /c/<child> with breadcrumbs Home / Parent / Child; pagination uses PaginationLinks (<a href>) and works with JavaScript disabled
- [ ] FilterPanel: brand checkboxes, price min/max NumberInputs, in-stock and on-sale toggles; a sidebar at ≥1024 px and a Drawer on mobile (side from drawerSide); any filter change resets page
- [ ] parseListingParams never throws: drops an invalid sort/page/price/brand list, swaps price_min > price_max, trims q and caps it at 100, drops unknown collections (unit tests for each case); a page past the end shows the 'Go to page 1' empty state
- [ ] /search meets PRD F3: q search incl. brand match, category facet, prompt on empty q, no-results empty state linking the 8 categories; `?collection=featured|new-arrivals` and `?on_sale=1` without q list products titled Featured / New arrivals / On sale
- [ ] Playwright specs for F2 and F3 on mobile and desktop with axe checks; generateMetadata with canonical URLs for categories; search noindex

## E5 · Home, product and bag

**Depends on:** E2

**Goal:** Shoppers land on a home page, open products, pick variants and manage a bag that survives reloads and catches stock problems before checkout.

**Acceptance**

- [ ] Home meets PRD F1: hero with one primary button 'Shop the featured range' → routes.collection('featured'); 8 category tiles in seed order; Featured, New arrivals and On sale rows each with a 'View all' link; 2 tiles per row at 375 px; works without JavaScript
- [ ] /p/[handle] meets PRD F4: option pickers, ?variant= preselect and update, OOS combinations marked unavailable, all-OOS product, sale display, one H1, JSON-LD Product with nonce, related products via listRelatedProducts, unknown → 404
- [ ] addToCart enforces the per-line cap (existing + added ≤ min(10, stock)) with the contract copy; Playwright: aurora-x5-smartphone 256 GB/Midnight, add 3 then 3 → second add refused with 'You already have 3 in your bag; the most you can add is 2.'
- [ ] getCart fills max_quantity and issue with one products call; /cart meets PRD F5 incl. empty state, quantity change, remove, 30-day cookie restore, and problem lines (Alert + 'Go to checkout' disabled) tested by setting marina-yoga-mat Sea Blue's stock to 0 via adminApi in the mutating project
- [ ] HeaderBag slot shows the badge (hidden at 0) and opens the mini-bag Drawer after an add with no toast; actions call refresh()/revalidatePath per conventions
- [ ] F11 Playwright spec in the mutating project: change karak-co-chai-blend's price via adminApi, poll its PDP for up to 75 s until the new price shows, then restore it
- [ ] Cart mapper tests from recorded fixtures: Totals.item_subtotal comes from item_total (Halo Buds Pro → 279.20, not 265.90)

## E6 · Accounts and orders

**Depends on:** E1

**Goal:** Customers can register, sign in and out safely, keep their bag on sign-in, and see their order history and order details. This epic owns the order read layer that checkout's confirmation page reuses.

**Acceptance**

- [ ] Register, login and logout per contracts: register recovery for a half-finished registration (identity without customer) succeeds on retry; a different password gives 'already exists'; integration-style tests against the backend for both cases
- [ ] Registering with an email used only for a guest order succeeds (test: placeOrderViaApi as a guest, then register with the same email)
- [ ] Logout deletes _stella_jwt, _stella_cart_id and _stella_last_order and returns to /; Playwright asserts that the cookies are gone and that the header shows signed out
- [ ] Login and register transfer the current cart to the customer: Playwright creates the bag with cartViaApi, signs in through the UI, and asserts via the Store API that the cart now has the customer_id
- [ ] proxy.ts redirects signed-out /account/* (not login/register) to /account/login?next=; guest-only pages redirect signed-in customers; an expired or invalid token is treated as signed out and its cookie cleared
- [ ] Order mapper + MapOrderStatus (ORDER_STATUS_TABLE, unit tested), getOrder with the _stella_last_order or owner gate, listCustomerOrders and getCustomerOrder, and a shared OrderDetails component
- [ ] /account overview, /account/orders (10 per page, PaginationLinks, empty state) and /account/orders/[id] (another customer's order → 404) meet PRD F9, using orders created with placeOrderViaApi; HeaderAccount slot switches between Sign in and Account
- [ ] Playwright specs for F9 on mobile and desktop with axe checks; account pages are noindex

## E7 · Checkout and confirmation

**Depends on:** E5, E6

**Goal:** Guests and signed-in customers can check out in five validated steps and land on a private confirmation page, with consistent totals when they go back and edit, and clear recovery when stock runs out.

**Acceptance**

- [ ] /checkout meets PRD F6: empty bag → /cart, a bag with problem lines → /cart, contact (with a 'Sign in for faster checkout' link with next=/checkout), UAE address with 05… normalisation and 7 emirates, two delivery options from type.description, the 'Pay on delivery (test)' session, review with totals
- [ ] next_step routing and step guards: reloading restores saved data; editing an earlier step re-validates later ones (an invalid shipping method is removed, the payment session is re-initialised when totals change), and totals and summaries stay consistent (Playwright: change the address after the payment step)
- [ ] Place order is disabled while pending; double clicking creates one order; retrying after completion lands on the same confirmation
- [ ] Out-of-stock on place order: the mutating-project spec sets halo-buds-pro stock to 0 via adminApi after the payment step and asserts the Alert copy and that the shopper stays on review
- [ ] /order/confirmed/[id] meets PRD F8, including the 'Save this page' note; it is visible only with a matching _stella_last_order cookie or to the owning customer (Playwright: a fresh browser context gets a 404), and it is noindex
- [ ] F7: a signed-in customer (via loginViaApi) sees the email prefilled and read-only and the name and phone prefilled; the placed order appears in /account/orders
- [ ] The F6 spec counts at most 10 taps or clicks from / to a placed order (typing excluded); Playwright specs for F6–F8 on mobile and desktop with axe checks

## E8 · Hardening

**Depends on:** E4, E5, E6, E7

**Goal:** Make the MVP safe, accessible, fast enough and deployable, and prove the whole journey across flows for the founder demo.

**Acceptance**

- [ ] proxy.ts sets the nonce CSP exactly as in ARCHITECTURE (script-src nonce + strict-dynamic, style-src 'unsafe-inline', img-src from MEDIA_HOSTS, self-hosted fonts, frame-ancestors none) plus HSTS (prod), nosniff, Referrer-Policy and Permissions-Policy; the cross-flow E2E suite asserts zero CSP console violations
- [ ] Backend Redis rate limiter on /auth/customer/emailpass* (AUTH_RATE_LIMIT_* env vars, 429 rate_limited, client IP trusted only with STOREFRONT_PROXY_SECRET), with unit and integration tests; the storefront shows the rate_limited copy
- [ ] Cross-flow Playwright suite: guest browse → bag → checkout → confirmation; register → order → history; sign out → badge hidden and /cart empty; axe zero serious/critical on every page at 375 px and 1280 px
- [ ] apps/backend/Dockerfile builds contracts, uses `pnpm deploy --filter @stella-shop/backend`, runs `medusa build` and starts .medusa/server; the image builds in CI; docs/DEPLOY.md covers Vercel env, the backend image, the S3 file provider, predeploy migrations and the production seeding procedure
- [ ] Security review written up in docs/SECURITY.md (cookies, the confirmation gate, a public Store API with a non-secret publishable key, CORS, secrets, rate limits) with any findings fixed
- [ ] Lighthouse (mobile, production build) run once by hand on /, a category page and a product page; scores recorded against the PRD targets (Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95), with regressions fixed
- [ ] app/sitemap.ts and app/robots.ts; docs/demo-checklist.md written with concrete items (pages, links, images, console) and run by the QA lead on main, all passing

## E9 · Post-MVP polish (optional)

**Depends on:** E8

**Goal:** Extras that help sharing and quality but are not needed for the client demo.

**Acceptance**

- [ ] Open Graph images for category and product pages (generated, no text baked in beyond the title layer allowed by the brand rules)
- [ ] Lighthouse CI script (`make lighthouse`) that asserts the PRD targets on a production build
- [ ] Seed copy deny-list check (real brand and store names) run in CI over seed-data

## Open questions

- 1. seen.ae (needed before E3 starts): you said we could scrape seen.ae. We propose not to, because of the site's terms and automated-access blocking, and nobody on the team could view the site. We would generate an original catalog using the 8-category tree in contracts/seed.md instead. Confirm, or send the category list you want.
- 2. Founder prerequisites before E1 can finish: create the GitHub repo and run scripts/bootstrap-github.sh, add the NPM_TOKEN Actions secret, and grant the repo read access to the Hire-Stella/hirestella-ui package.
- 3. Branding: HireStella symbol + 'Stella Shop' text (MVP default), the full HireStella lockup, or a new Stella Shop wordmark?
- 4. Add a free-delivery threshold, e.g. free over AED 200? (MVP: no.)
- 5. Which real payment provider comes first after MVP (Stripe, Tabby, Network International)?
- 6. Transactional email provider (Resend, SES, Postmark) for order confirmations and password reset?
- 7. Production hosting for the backend (Azure Container Apps, Railway, Medusa Cloud) and the S3-compatible file store for images.
- 8. Should the seed include a fixed demo customer account for client demos? (MVP: no.)
- 9. Domain name, and is the store public or demo-only? This affects robots.txt and indexing.

