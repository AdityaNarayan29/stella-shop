# Stella Shop — PRD

Status: SPEC v1 (2026-11-28) · Owner: architect · Approver: founder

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
2. **Original mock catalog**: 8 top-level categories with 2–3 subcategories each, ~150 products (target 144–160),
   most with variants (size, colour, storage, volume), AED prices with UAE VAT 5% included, stock levels (some
   out-of-stock variants), a sale price list on ~20 products, "featured" and "new-arrivals" collections, generated
   placeholder images. Names, brands and descriptions are invented. **No data is scraped from seen.ae or anywhere
   else** (see Decisions).
3. **Home**: hero, category tiles, featured products, new arrivals, sale strip.
4. **Category listing**: products in a category and its subcategories, with filters (subcategory, brand, price
   range, in stock, on sale), sort (featured, newest, price low→high, price high→low, name A→Z) and pagination. All
   state lives in the URL.
5. **Search**: free-text search over title, subtitle, description and brand, with the same filters, sort and
   pagination as a category.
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
- Transactional email (order confirmation email). Medusa events are emitted; no subscriber sends mail.
- Multi-region, multi-currency, cash-on-delivery fee logic, delivery slots, real carrier integrations.
- Customising the Medusa Admin.
- Real product photography or real brands.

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
- Given a 375 px wide viewport, when `/` loads, then there is no horizontal scroll and tiles are 2 per row.
- When the page is server-rendered with JavaScript disabled, then all rows and links are present (SEO).

### F2. Category listing with filters, sort and pagination

Trigger: shopper opens `/c/<handle>` (from a tile, the header menu or a breadcrumb).

Steps: sees breadcrumbs, title, result count, subcategory chips, filter panel (drawer on mobile, sidebar ≥1024 px),
sort select, product grid, pagination. Changes filters/sort/page; each change updates the URL and the results.

Outcome: a filtered, sorted page of products; the URL can be shared and reloaded.

Acceptance criteria
- Given a top-level category, when it loads, then products from the category **and all its subcategories** are
  listed and the count reads "N products".
- Given a subcategory handle, when it loads, then only that subcategory's products are listed and breadcrumbs read
  `Home / <Parent> / <Child>`.
- Given 24 products per page (default), when there are more than 24 results, then `Pagination` shows the page count
  and `?page=2` shows results 25–48.
- Given `?sort=price_asc`, then products are ordered by their lowest variant price ascending; `price_desc` the
  reverse; `newest` by creation date descending; `name_asc` by title; default `featured` by seed rank.
- Given `?brand=a&brand=b`, then only those brands are listed and both brand checkboxes are checked.
- Given `?price_min=100&price_max=500`, then only products whose lowest variant price is within [100, 500] are
  listed.
- Given `?in_stock=1`, then products with no purchasable variant are hidden. Given `?on_sale=1`, only discounted
  products are shown.
- When any filter changes, then `page` resets to 1.
- Given filters that match nothing, then an `EmptyState` says "No products match these filters." with a
  "Clear filters" action that removes all filter params but keeps `sort`.
- Given an unknown handle, then the page returns HTTP 404 with the not-found page.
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
- Given an empty or whitespace-only `q`, then the page shows a prompt to type a search instead of all products.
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
- Quantity can be 1–10 and never more than the variant's available stock (when stock is managed).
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

### F6. Checkout (guest)

Trigger: "Go to checkout" from the bag. Route `/checkout?step=contact|address|delivery|payment|review`.

Steps: a `Stepper` with five steps; each step validates before moving on; completed steps show a summary with an
"Edit" action. An order summary (lines + totals) is shown beside the form (≥1024 px) or collapsible above it (mobile).

Acceptance criteria
- Given an empty bag, when `/checkout` opens, then it redirects to `/cart`.
- Contact: email is required and validated ("Enter a full email address, like name@example.com.").
- Address: first name, last name, mobile (`+971` followed by 9 digits; accepts `05XXXXXXXX` and normalises it),
  emirate (select of the 7 emirates), area/city, street address, building/villa and apartment (optional). Country is
  fixed to United Arab Emirates. Billing address = delivery address (no separate billing form in MVP).
- Delivery: shows the two seeded options with prices ("Standard delivery, 2–4 days — AED 20.00"; "Express delivery,
  next day — AED 35.00"); the choice updates the totals.
- Payment: shows the single test provider labelled "Pay on delivery (test)"; selecting it initialises the payment
  session.
- Review: shows contact, address, delivery, lines and totals (subtotal, delivery, VAT included amount, total), and a
  "Place order" primary button.
- When "Place order" succeeds, then the bag cookie is cleared and the shopper lands on `/order/confirmed/<order_id>`.
- When placing fails (e.g. stock ran out), then an `Alert tone="signal"` explains the problem and how to fix it, and
  the shopper stays on review.
- Reloading on any step restores the data already saved to the cart; a step whose prerequisites are missing
  redirects to the first incomplete step.

### F7. Checkout (signed-in)

Acceptance criteria
- Given a signed-in customer, when contact opens, then the email is prefilled from the account and read-only, and
  first/last name and phone are prefilled on the address step.
- The placed order appears in the customer's order history.

### F8. Order confirmation

Acceptance criteria
- Given a just-placed order, then `/order/confirmed/<id>` shows "Thank you, your order is placed.", order number
  (`#<display_id>`), email, delivery address, delivery method, lines and totals.
- Given an unknown id, then HTTP 404.
- The page is `noindex`.

### F9. Customer account

Acceptance criteria
- Register (`/account/register`): first name, last name, email, password (min 8 characters), optional mobile. On
  success the customer is signed in and redirected to `/account` (or `?next=`).
- Given an email that already has an account, then registration shows "An account with this email already exists.
  Sign in instead." with a link.
- Sign in (`/account/login`): email + password; wrong credentials show "Email or password is incorrect." and the
  password field is cleared.
- When a guest with a non-empty bag signs in or registers, then the bag is kept and now belongs to the customer.
- Given a signed-out visitor, when they open any `/account/*` page other than login/register, then they are
  redirected to `/account/login?next=<path>`.
- Overview (`/account`): greeting with first name, email, the 3 most recent orders and a link to all orders.
- Orders (`/account/orders`): newest first, 10 per page, each with number, date, status, item count and total.
  Empty state: "You have no orders yet." with "Browse categories".
- Order detail (`/account/orders/<id>`): same details as F8; another customer's order returns 404.
- Sign out clears the session and returns to `/`.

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

### Cross-cutting acceptance criteria

- Every page works at 375 px without horizontal scroll and meets WCAG 2.2 AA (axe: zero serious/critical).
- Lighthouse (mobile, production build, local): Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95 on `/`, a category
  page and a product page.
- Every icon-only control has a label; every input has a label; errors use icon + sentence, never colour alone.
- Exactly one primary (orange) button per view.

## Success metrics

- `make setup && make dev` from a clean clone works on macOS with only Docker, Node 24 and pnpm installed, plus
  `NPM_TOKEN` (or the local HireStella UI link).
- The Playwright suite covers F1–F11 and passes in CI.
- A guest can go from `/` to a placed order in under 60 seconds on a phone.
- Founder demo: no visible placeholder copy, no broken images, no console errors.

## Decisions taken in this spec (simplest reasonable option)

- **seen.ae is inspiration only.** The idea mentions scraping seen.ae; we do not scrape it (it blocks automated
  access and the data is not ours). Category structure is our own UAE-generic tree; all product data is generated.
- **Images**: generated, deterministic SVG product images (no network, no licence questions), written by the seed
  into the backend's static file store. Real photography is a later swap via the Admin.
- **Prices** are tax-inclusive AED with 5% UAE VAT; amounts are major units (Medusa v2 convention).
- **Shipping**: two flat-rate options (Standard AED 20, Express AED 35), no free-shipping threshold.
- **Payment**: Medusa's built-in system provider (`pp_system_default`), labelled "Pay on delivery (test)".
- **Billing address** always equals delivery address.
- **Brand** is stored as product metadata (`metadata.brand`), not a separate module.
- **Filtering/sorting by price** is done by one custom backend route over the in-memory result set (catalog is
  small); a search engine is a later upgrade.
- **Logo**: the header shows the HireStella symbol (`Logo variant="symbol"`) next to the plain text site name
  "Stella Shop". This is pending founder confirmation (see Open questions).

## Open questions

1. Branding: should the store use the HireStella symbol + "Stella Shop" text, the full HireStella lockup, or a new
   Stella Shop wordmark? (MVP: symbol + text name.)
2. Should we add a free-delivery threshold (e.g. free over AED 200)? (MVP: no.)
3. Which real payment provider is first after MVP (Stripe, Tabby, Network International)? Affects checkout step 4.
4. Transactional email provider (Resend, SES, Postmark) for order confirmation and password reset?
5. Production hosting for the backend (Azure Container Apps like other projects, Railway, Medusa Cloud) and an S3-
   compatible file store for images in production.
6. Is a fixed demo customer account wanted in the seed for client demos? (MVP: no; E2E creates its own.)
7. Domain name and whether the store is public or demo-only (affects `robots.txt` and indexing).
