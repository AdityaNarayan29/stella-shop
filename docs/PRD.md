# Stella Shop — PRD

Status: SPEC v2, revised after product + engineering critique (2026-11-28) · Owner: architect · Approver: founder

## Problem

Shoppers in the UAE buy electronics, home goods, beauty, fashion and groceries online from a few large
marketplaces. The founder wants a fast, clean, mobile-first single-brand store that can be shown to clients as a
production-grade reference build: a real commerce engine (MedusaJS v2), a branded storefront built only from the
HireStella design system, and a catalog that looks real without using anyone else's data.

Today there is no store, no catalog and no reference implementation of HireStella UI for commerce.

## Users

| Persona | Needs |
|---|---|
| **Shopper (guest)**, UAE resident on a phone | Find a product fast (browse or search), compare variants and prices in AED, check out without creating an account, get a clear confirmation. |
| **Returning customer** | Sign in, check out faster with name and email filled in, see past orders and their status. |
| **Store operator** (founder / client demo) | Manage products, prices, stock and orders in the Medusa Admin dashboard (stock Medusa UI, no customisation). |
| **Developer / reviewer** | Run the whole thing locally with `make setup && make dev`, reset the data at any time, deploy later without changes. |

## MVP scope

In priority order:

1. **Local stack**: Medusa v2 backend + Admin, Postgres and Redis in Docker Compose, Next.js storefront; one-command
   setup that migrates, seeds the catalog and creates an admin user.
2. **Original mock catalog**: 8 top-level categories with 2–3 subcategories each, ~155 products (target 150–170),
   most with variants (size, colour, storage, volume), AED prices with UAE VAT 5% included, stock levels (some
   out-of-stock variants), a sale price list on ~20 products, "featured" and "new-arrivals" collections, generated
   placeholder images. Names, brands and descriptions are invented. The founder's idea allowed scraping seen.ae;
   this spec proposes **not** scraping it and needs the founder's explicit OK before E3 (Mock catalog) starts
   (Open question 1).
3. **Home**: hero, category tiles, featured products, new arrivals, sale strip, each row with a "View all" link.
4. **Category listing**: products in a category and its subcategories, with subcategory links (chips that navigate
   to `/c/<child>`), filters (brand, price range, in stock, on sale), sort (featured, newest, price low→high, price
   high→low, name A→Z) and pagination (24 per page, fixed). All state lives in the URL.
5. **Search and product lists**: free-text search over title, subtitle, description and brand, with the same
   filters, sort and pagination as a category. The same page lists a collection or the sale range without a query
   (`/search?collection=featured`, `/search?on_sale=1`); these are the "View all" targets.
6. **Product detail**: image gallery, brand, title, price (sale price with the original struck through), variant
   option pickers, stock state per variant, quantity, "Add to bag", description and specifications, breadcrumbs,
   related products from the same category.
7. **Bag (cart)**: mini-bag drawer after adding, full bag page, change quantity, remove, subtotal; bag survives a
   reload and a 30-day browser session.
8. **Checkout** (guest and signed-in): contact email → UAE delivery address → delivery method (two flat-rate
   options) → payment (test / pay-on-delivery provider, no card capture) → review → place order.
9. **Order confirmation**: order number, items, address, delivery method, totals.
10. **Customer account**: register, sign in, sign out, account overview, order history (paginated) and order detail.
    Signing in keeps the current bag.
11. **Theme**: light by default, dark available through a toggle, remembered per browser.

## Non-goals (MVP)

- Arabic / RTL. Not built, but nothing may block it: logical CSS properties (`ms-`/`me-`, `ps-`/`pe-`,
  `start`/`end`), `lang`/`dir` on `<html>` from one place, no text baked into images, all copy in one messages
  module per page.
- Real payments (Stripe, Tabby, Tamara, Apple Pay), refunds, returns, exchanges.
- Promotions/discount codes, gift cards, wishlists, reviews and ratings, product comparison.
- Search autocomplete, typo tolerance, a dedicated search engine (Meilisearch/Algolia).
- Saved address book, password reset, email verification, social login. (Password reset needs an email provider;
  see Open questions.)
- Transactional email (order confirmation email). Medusa events are emitted; no subscriber sends mail. A guest's
  only record of an order is the confirmation page, which says so (F8).
- Linking guest orders to an account. A guest who later registers with the same email gets a new account; their
  earlier guest orders do not appear in it.
- Multi-region, multi-currency, cash-on-delivery fee logic, delivery slots, real carrier integrations.
- Customising the Medusa Admin.
- Real product photography or real brands.

## Founder prerequisites

Agents cannot do these; E1 (Foundation) checks them in its first task and reports `blocked` if any is missing.

1. GitHub repo created and `scripts/bootstrap-github.sh` run (remote `origin`, branch protection).
2. Actions secret `NPM_TOKEN` (a token with `read:packages` that can read `@hire-stella/ui`).
3. The repo granted read access to the `Hire-Stella/hirestella-ui` package (package settings → Manage Actions
   access), so CI can install it.
4. Answer Open question 1 (seen.ae) before E3 starts.

## User flows

Conventions used in criteria: prices are shown as `AED 1,899.00` (`Intl.NumberFormat('en-AE', { style: 'currency',
currency: 'AED' })`), all prices include VAT, and fixture products are the ones listed in `contracts/seed.md`.

### F1. Browse from home

Trigger: shopper opens `/`. Steps: sees hero, category tiles, featured row, new-arrivals row, sale row → taps a
category tile or product. Outcome: lands on the category or product page.

Acceptance criteria
- Given the seeded catalog, when `/` loads, then it shows exactly 8 category tiles linking to `/c/<handle>` in the
  order defined in `contracts/seed.md`.
- Given the `featured` collection, when `/` loads, then a "Featured" row shows up to 8 product cards from it.
- Given the `new-arrivals` collection, when `/` loads, then a "New arrivals" row shows up to 8 cards from it.
- Given products in the "Weekend deals" sale price list, when `/` loads, then a "On sale" row shows up to 8 of them,
  each with the sale price and the original price struck through.
- The hero's one primary button "Shop the featured range" links to `/search?collection=featured`. The Featured,
  New arrivals and On sale rows each have a "View all" link to `/search?collection=featured`,
  `/search?collection=new-arrivals` and `/search?on_sale=1`.
- Given a 375 px wide viewport, when `/` loads, then there is no horizontal scroll and tiles are 2 per row.
- When the page is server-rendered with JavaScript disabled, then all rows and links are present (SEO).

### F2. Category listing with filters, sort and pagination

Trigger: shopper opens `/c/<handle>` (from a tile, the header menu or a breadcrumb).

Steps: sees breadcrumbs, title, result count, subcategory chips, filter panel (drawer on mobile, sidebar ≥1024 px),
sort select, product grid, pagination. Changes filters/sort/page; each change updates the URL and the results.
Subcategory chips are links to `/c/<child-handle>` (they change the URL path and breadcrumbs); they are not filters.

E2E for this flow runs on the **full seed** (`SEED_MODE=full`, the default for `make setup`, `make e2e` and CI): the
minimal fixture seed is too small for pagination and facets.

Outcome: a filtered, sorted page of products; the URL can be shared and reloaded.

Acceptance criteria
- Given a top-level category, when it loads, then products from the category **and all its subcategories** are
  listed and the count reads "N products".
- Given a subcategory handle, when it loads, then only that subcategory's products are listed and breadcrumbs read
  `Home / <Parent> / <Child>`.
- Given 24 products per page (fixed in MVP), when there are more than 24 results, then pagination shows the page
  count and `?page=2` shows results 25–48. (Test: `/c/mobiles-tablets`, which has exactly 28 products in the full
  seed, so page 2 shows results 25–28.)
- Pagination controls are real links (`<a href="?page=N">`), so they work without JavaScript and are crawlable.
- Given `?sort=price_asc`, then products are ordered by their lowest variant price ascending; `price_desc` the
  reverse; `newest` by release date (`metadata.released`) descending; `name_asc` by title; default `featured` by
  seed rank.
- Given `?brand=a&brand=b`, then only those brands are listed and both brand checkboxes are checked.
- Given `?price_min=100&price_max=500`, then only products whose lowest variant price is within [100, 500] are
  listed.
- Given `?in_stock=1`, then products with no purchasable variant are hidden. Given `?on_sale=1`, only discounted
  products are shown.
- When any filter changes, then `page` resets to 1.
- Given filters that match nothing, then an `EmptyState` says "No products match these filters." with a
  "Clear filters" action that removes all filter params but keeps `sort`.
- Given an unknown handle, then the page returns HTTP 404 with the not-found page.
- Given hand-edited or stale params (`sort=foo`, `page=abc`, `page=0`, more than 20 `brand` values, an unknown
  brand, a negative price), then invalid values are dropped and the page renders normally (never an error page).
  Given `price_min > price_max`, then the two bounds are swapped.
- Given a `page` beyond the last page, then an `EmptyState` reads "This page is past the end of the results." with
  a "Go to page 1" link.
- Brand facet counts reflect all active filters except brand; the price facet shows the min and max of the current
  result set before price filtering.

### F3. Search

Trigger: shopper types in the header search field and presses Enter (or taps the search icon on mobile).

Acceptance criteria
- Given the query "pan", when submitted, then the URL becomes `/search?q=pan` and results include
  `dune-cast-iron-pan`.
- Given a query matching a brand name, then that brand's products are included.
- Search supports the same `sort`, `page`, `brand`, `price_min`, `price_max`, `in_stock`, `on_sale` params as F2,
  plus a category facet that narrows by top-level category (`?category=<handle>`).
- Given an empty or whitespace-only `q` and no `collection`, `on_sale` or `category` param, then the page shows a
  prompt to type a search instead of all products.
- Given `?collection=featured` (or `new-arrivals`) without `q`, then the page lists that collection with the title
  "Featured" (or "New arrivals"); given `?on_sale=1` without `q`, the title is "On sale". Filters, sort and pagination
  work as in F2. Given an unknown collection, then the param is dropped.
- Given no results, then an `EmptyState` reads "No products found for “<q>”." and links to the 8 categories.
- Queries are trimmed and limited to 100 characters.

### F4. Product detail

Trigger: shopper opens `/p/<handle>`.

Steps: sees gallery, brand, title, price, option pickers, stock state, quantity, Add to bag, description, specs,
related products. Picks options; price, image and stock update for the chosen variant.

Acceptance criteria
- Given `aurora-x5-smartphone`, when it loads, then it shows option pickers "Storage" and "Colour" and the price of
  the default variant (the first in-stock variant by seed order).
- When the shopper picks options that map to a variant, then the price, original price (if on sale) and stock state
  update without a page reload, and the URL gets `?variant=<variant_id>` (shareable; loading that URL preselects it).
- Given an option combination whose variant is out of stock (`256 GB` + `Sand`), then the button is disabled and
  reads "Out of stock", and that option value is still selectable but marked unavailable.
- Given `zephyr-desk-fan` (all variants out of stock), then the page shows "Out of stock" and no enabled Add to bag.
- Quantity can be 1–10 and never more than the variant's available stock (when stock is managed). The cap is
  **per bag line**: quantity already in the bag + quantity added ≤ min(10, available stock). When an add would go
  over, nothing is added and the PDP shows an `Alert tone="signal"`: "You already have N in your bag; the most you
  can add is M." (M may be 0: "You already have the most we can sell of this item."). Test: `aurora-x5-smartphone`
  256 GB / Midnight (stock 5), add 3, then add 3 again → second add refused with N=3, M=2.
- When the shopper taps "Add to bag", then the line is added, the header bag count increases by the quantity, the
  mini-bag drawer opens showing the line, and a toast is not also shown.
- Given a product on sale, then the sale price and the original price (struck through) and a "-N%" badge show.
- The page has one H1 (product title), JSON-LD `Product` markup with price in AED and availability, and
  `generateMetadata` title "<Title> | Stella Shop".
- Related products: up to 8 other products from the same leaf category.
- Given an unknown handle, then HTTP 404.

### F5. Bag

Trigger: shopper adds an item, taps the bag icon, or opens `/cart`.

Acceptance criteria
- Given an empty bag, then `/cart` shows an `EmptyState` "Your bag is empty." with a "Browse categories" action.
- Given lines in the bag, then each line shows thumbnail, title, variant title, unit price, quantity control and
  line total; the summary shows subtotal (VAT incl.), "Delivery calculated at checkout" and a "Go to checkout"
  primary button.
- When quantity changes, then totals update; quantity 0 is not allowed (use Remove).
- When a line is removed, then it disappears and totals update.
- Given the bag cookie, when the browser reloads or returns within 30 days, then the bag is restored.
- Given a bag that was completed into an order, then the next visit starts a fresh bag.
- The header bag badge shows the total quantity across lines (hidden at 0).
- Given a line whose variant has gone out of stock, whose quantity now exceeds stock, or whose product is no longer
  published, then the line shows an `Alert tone="signal"` ("This item is out of stock. Remove it to continue." /
  "Only N left. Lower the quantity to continue." / "This item is no longer available. Remove it to continue."), and
  "Go to checkout" is disabled with a sentence saying why. Test: set `marina-yoga-mat` Sea Blue's stock to 0
  through the Admin API, reload `/cart`.
- Prices shown are always the current prices: Medusa refreshes line prices on every cart change and on load, so an
  Admin price change shows on the next bag view.

### F6. Checkout (guest)

Trigger: "Go to checkout" from the bag. Route `/checkout?step=contact|address|delivery|payment|review`.
Checkout is never entered with a bag that has a problem line (F5); the server re-checks on every step.

Steps: a `Stepper` with five steps; each step validates before moving on; completed steps show a summary with an
"Edit" action. An order summary (lines + totals) is shown beside the form (≥1024 px) or collapsible above it (mobile).

Acceptance criteria
- Given an empty bag, when `/checkout` opens, then it redirects to `/cart`.
- Contact: email is required and validated ("Enter a full email address, like name@example.com."). A guest sees a
  "Sign in for faster checkout" link to `/account/login?next=/checkout`.
- Address: first name, last name, mobile (`+971` followed by 9 digits; accepts `05XXXXXXXX` and normalises it),
  emirate (select of the 7 emirates), area/city, street address, building/villa and apartment (optional). Country is
  fixed to United Arab Emirates. Billing address = delivery address (no separate billing form in MVP).
- Delivery: shows the two seeded options with prices ("Standard delivery, 2–4 days — AED 20.00"; "Express delivery,
  next day — AED 35.00"); the choice updates the totals.
- Payment: shows the single test provider labelled "Pay on delivery (test)"; selecting it initialises the payment
  session.
- Review: shows contact, address, delivery, lines and totals (subtotal, delivery, VAT included amount, total), and a
  "Place order" primary button.
- When "Place order" succeeds, then the bag cookie is cleared, a short-lived confirmation cookie is set (see F8) and
  the shopper lands on `/order/confirmed/<order_id>`.
- While placing, "Place order" is disabled and shows a loader; a double click places one order. If the cart was
  already completed (retry after a network error), the shopper is sent to that order's confirmation page.
- When placing fails because stock ran out, then an `Alert tone="signal"` says which item and how to fix it ("Halo
  Buds Pro is out of stock. Go back to your bag to remove it."), and the shopper stays on review. Test: set
  `halo-buds-pro` stock to 0 through the Admin API after the payment step, then press "Place order".
- Reloading on any step restores the data already saved to the cart; a step whose prerequisites are missing
  redirects to the first incomplete step (`CartView.next_step`).
- Editing an earlier step after later ones are done (e.g. a new address after the delivery method was chosen): on
  save, the data layer re-checks the later steps. If the delivery method is no longer valid it is removed, and the
  payment session is re-initialised whenever totals changed. The shopper is then routed to `next_step` (the first
  step whose data became invalid, otherwise back to review). Totals and every summary always match the cart.
- From the home page to a placed order is **at most 10 taps or clicks** for a guest (product card, add to bag, go to
  checkout, continue ×4 with one delivery choice and one payment choice, place order), not counting typing into
  fields. The F6 spec counts them.

### F7. Checkout (signed-in)

Acceptance criteria
- Given a signed-in customer, when contact opens, then the email is prefilled from the account and read-only, and
  first/last name and phone are prefilled on the address step.
- The placed order appears in the customer's order history (`/account/orders`).
- Tests get a signed-in browser with the shared `loginViaApi(context, customer)` Playwright helper (E1), which logs
  in through the Store API and sets `_stella_jwt` on the browser context; they do not drive the login UI.

### F8. Order confirmation

Acceptance criteria
- Given a just-placed order, then `/order/confirmed/<id>` shows "Thank you, your order is placed.", order number
  (`#<display_id>`), email, delivery address, delivery method, lines and totals, and the note "Save this page. This
  demo store does not send emails."
- The page is shown only to the browser that placed the order (httpOnly cookie `_stella_last_order` = order id, 1
  hour) or to the signed-in customer who owns the order. Anyone else, and any unknown id, gets HTTP 404. (Medusa's
  `GET /store/orders/:id` needs no auth, so the storefront enforces this.)
- The page is `noindex`.

### F9. Customer account

Acceptance criteria
- Register (`/account/register`): first name, last name, email, password (min 8 characters), optional mobile. On
  success the customer is signed in and redirected to `/account` (or `?next=`).
- Given an email that already has an account, then registration shows "An account with this email already exists.
  Sign in instead." with a link.
- Given an email that was used for a guest order but has no account, then registration succeeds and creates a new
  account (Medusa keeps guest and registered customers apart). The earlier guest orders are not linked (Non-goals).
- Given a registration that failed halfway (the login identity was created but the customer record was not), when
  the shopper registers again with the same email and password, then it succeeds: the data layer signs in with the
  existing identity and, if the token has no customer attached, creates the customer with it. With a different
  password it shows the "already exists" message.
- Sign in (`/account/login`): email + password; wrong credentials show "Email or password is incorrect." and the
  password field is cleared.
- When a guest with a non-empty bag signs in or registers, then the bag is kept and now belongs to the customer.
- Given a signed-out visitor, when they open any `/account/*` page other than login/register, then they are
  redirected to `/account/login?next=<path>`.
- Overview (`/account`): greeting with first name, email, the 3 most recent orders and a link to all orders.
- Orders (`/account/orders`): newest first, 10 per page, each with number, date, status, item count and total.
  Empty state: "You have no orders yet." with "Browse categories".
- Order detail (`/account/orders/<id>`): same details as F8; another customer's order returns 404.
- Sign out deletes both `_stella_jwt` and `_stella_cart_id` and returns to `/`. Afterwards the bag badge is hidden
  and `/cart` shows the empty state, so the next person on the browser never sees the customer's bag, email or
  address.
- Sign in and register are rate limited per client IP in the backend (10 attempts per 10 minutes per route); over
  the limit, the form shows "Too many attempts. Wait a few minutes and try again."

### F10. Theme

Acceptance criteria
- Given a first visit, then the light theme renders (no flash of dark).
- When the shopper toggles the theme, then it switches immediately and persists across reloads (cookie
  `stella_theme`), and the server renders the chosen theme on the next request.

### F11. Operator (Admin)

Acceptance criteria
- Given `make setup`, then an admin user exists (credentials from `.env.example` defaults) and can sign in at
  `http://localhost:9000/app`, see the seeded products and orders, and edit a product price; the storefront shows
  the new price within 60 seconds.
- Covered by an API-driven Playwright spec (E5): it changes the price of the reserved fixture
  `karak-co-chai-blend` through the Admin API, polls its PDP for up to 75 seconds until the new price shows, then
  restores the price. No other spec may use that product.

### Cross-cutting acceptance criteria

- Every page works at 375 px without horizontal scroll and meets WCAG 2.2 AA (axe: zero serious/critical).
- Lighthouse (mobile, production build, local): Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95 on `/`, a category
  page and a product page.
- Every icon-only control has a label; every input has a label; errors use icon + sentence, never colour alone.
- Exactly one primary (orange) button per view.
- No Content-Security-Policy violations in the browser console on any page (E8 checks this).

## Success metrics

- `make setup && make dev` from a clean clone works on macOS with only Docker, Node 24 and pnpm installed, plus
  `NPM_TOKEN` (or the local HireStella UI link).
- The Playwright suite covers F1–F11 and passes in CI (owners: F10 → E1; F2, F3 → E4; F1, F4, F5, F11 → E5;
  F9 → E6; F6, F7, F8 → E7; cross-flow and logout UI checks → E8).
- A guest reaches a placed order from `/` in at most 10 taps (F6).
- Founder demo: every item in `docs/demo-checklist.md` passes (written and run by the QA lead in E8: concrete
  pages, links, images and console checks).

## Decisions taken in this spec (simplest reasonable option)

- **seen.ae: proposed no scraping, pending founder sign-off (Open question 1).** The idea says "you can scrape data
  from seen.ae". We propose not to: the site's terms and automated-access blocking make scraped product data a legal
  and reliability risk for a client-facing build, and nobody on the team could view the site to verify its
  structure. The 8-category tree is our own generic UAE retail structure; all product data is generated. If the
  founder prefers, they can supply a category list by hand and E3 uses it.
- **Images**: generated, deterministic SVG product images (no network, no licence questions). The seed uploads them
  through Medusa's File Module, so the same seed works with `file-local` in development and S3 in production. Real
  photography is a later swap via the Admin.
- **Prices** are tax-inclusive AED with 5% UAE VAT; amounts are major units (Medusa v2 convention).
- **Shipping**: two flat-rate options (Standard AED 20, Express AED 35), no free-shipping threshold.
- **Payment**: Medusa's built-in system provider (`pp_system_default`), labelled "Pay on delivery (test)".
- **Billing address** always equals delivery address.
- **Brand** is stored as product metadata (`metadata.brand`), not a separate module.
- **Filtering/sorting by price** is done by one custom backend route over the in-memory result set (catalog is
  small); a search engine is a later upgrade.
- **Logo**: the header shows the HireStella symbol (`Logo variant="symbol"`) next to the plain text site name
  "Stella Shop". This is pending founder confirmation (Open question 2).

## Open questions

1. **seen.ae (needs an answer before E3).** We will not scrape seen.ae and will generate an original catalog with
   the 8-category tree in `contracts/seed.md`. Confirm, or supply the category list you want by hand.
2. Branding: should the store use the HireStella symbol + "Stella Shop" text, the full HireStella lockup, or a new
   Stella Shop wordmark? (MVP: symbol + text name.)
3. Should we add a free-delivery threshold (e.g. free over AED 200)? (MVP: no.)
4. Which real payment provider is first after MVP (Stripe, Tabby, Network International)? Affects checkout step 4.
5. Transactional email provider (Resend, SES, Postmark) for order confirmation and password reset?
6. Production hosting for the backend (Azure Container Apps like other projects, Railway, Medusa Cloud) and an S3-
   compatible file store for images in production.
7. Is a fixed demo customer account wanted in the seed for client demos? (MVP: no; E2E creates its own.)
8. Domain name and whether the store is public or demo-only (affects `robots.txt` and indexing).
