# Seed data contract

Implemented by `apps/backend/src/scripts/seed.ts` (types: `contracts/src/seed.ts`, commerce setup:
`SEED_COMMERCE`). The seed is idempotent and deterministic. **All names, brands, descriptions and images are
original.** The category tree is our own generic UAE retail structure, written without reference to any specific
store; nothing is copied or scraped. The founder confirms this tree (or supplies a replacement) before E3 starts
(PRD Open question 1).

Two levels:
- **Minimal seed** (Foundation, E1; `SEED_MODE=minimal`): commerce setup + full category tree + both collections +
  sale price list + the **fixture products** below. Used for fast local resets and by backend integration tests'
  seed helpers. Not enough for listing E2E (pagination, facets).
- **Full seed** (E3 Mock catalog; `SEED_MODE=full`, the default): adds products until the counts below are met,
  keeping the fixtures unchanged.

**Which mode runs where:** `make setup`, `make dev`, `make e2e` and CI's E2E job use **full**. Backend integration
tests (`medusaIntegrationTestRunner`) create their own data with the seed helpers (minimal fixtures plus whatever a
test adds). Until E3 merges, `full` behaves like `minimal`; E2E specs that need the full catalog (F2 pagination and
facets) belong to E4, which depends on E3.

## Category tree (handles are frozen; `rank` = order shown)

| rank | Handle | Name | Subcategories (handle → name · image motif) |
|---|---|---|---|
| 0 | `mobiles-tablets` | Mobiles & Tablets | `smartphones` Smartphones · phone; `tablets` Tablets · tablet; `mobile-accessories` Accessories · cable |
| 1 | `electronics` | Electronics & Audio | `audio` Headphones & Speakers · headphones; `wearables` Wearables · watch; `smart-home` Smart Home · speaker |
| 2 | `home-kitchen` | Home & Kitchen | `cookware` Cookware · pan; `home-decor` Home Décor · vase; `small-appliances` Small Appliances · kettle |
| 3 | `beauty-fragrance` | Beauty & Fragrance | `fragrance` Fragrance · bottle; `skincare` Skincare · jar; `makeup` Makeup · lipstick |
| 4 | `fashion` | Fashion | `men` Men · shirt; `women` Women · dress; `bags-accessories` Bags & Accessories · bag |
| 5 | `kids-toys` | Kids & Toys | `toys` Toys & Games · blocks; `baby-care` Baby Care · bottle-baby |
| 6 | `sports-fitness` | Sports & Fitness | `fitness` Fitness · dumbbell; `outdoor` Outdoor & Camping · tent |
| 7 | `grocery` | Grocery & Pantry | `pantry` Pantry · box; `beverages` Coffee & Tea · cup |

Products are attached to **leaf** categories only.

## Brands (fictional; `metadata.brand`)

| Category | Brands |
|---|---|
| Mobiles & Tablets | Aurora, Nimbus Mobile, Falconet, Sanad |
| Electronics & Audio | Halo Audio, Pulsewear, Mirage Home, Sanad |
| Home & Kitchen | Dune & Co, Saffron House, Corniche, Zephyr |
| Beauty & Fragrance | Oud Noir, Lumière Sands, Petal & Pearl, Musk Atelier |
| Fashion | Sahara Thread, Marina Loom, Qamar, Souk Street |
| Kids & Toys | Little Falcon, Oasis Kids, Starling Play |
| Sports & Fitness | Marina Active, Jebel Gear, Kite Beach |
| Grocery & Pantry | Bayt Pantry, Liwa Farms, Karak Co. |

## Fixture products (must exist in both seeds, exactly as below)

Prices are AED, tax-inclusive. "OOS" = stock 0. Stock for others ≥ 15 unless stated.

| Handle | Title | Brand | Leaf category | Options → variants (price, stock) | Collections / sale |
|---|---|---|---|---|---|
| `aurora-x5-smartphone` | Aurora X5 Smartphone | Aurora | smartphones | Storage [128 GB, 256 GB] × Colour [Midnight, Sand]: 128/Midnight 1899 (20), 128/Sand 1899 (20), 256/Midnight 2199 (5), **256/Sand 2199 (OOS)** | featured |
| `halo-buds-pro` | Halo Buds Pro | Halo Audio | audio | single variant 349 (40) | featured · sale 20% → 279.20 |
| `sahara-linen-shirt` | Sahara Linen Shirt | Sahara Thread | men | Size [S, M, L, XL] × Colour [White, Olive]: all 129 (10 each) | new-arrivals |
| `dune-cast-iron-pan` | Dune Cast Iron Pan 28 cm | Dune & Co | cookware | single variant 189 (25) | featured |
| `oud-noir-eau-de-parfum` | Oud Noir Eau de Parfum | Oud Noir | fragrance | Volume [50 ml, 100 ml]: 245 (30), 395 (12) | new-arrivals · sale 15% |
| `little-falcon-building-set` | Little Falcon Building Set | Little Falcon | toys | single variant 159 (18) | — |
| `marina-yoga-mat` | Marina Yoga Mat | Marina Active | fitness | Colour [Sea Blue, Sand, Charcoal]: 99 each (3 / 8 / 8) | new-arrivals |
| `date-pistachio-granola` | Date & Pistachio Granola 500 g | Bayt Pantry | pantry | single variant 32 (100) | — |
| `zephyr-desk-fan` | Zephyr Quiet Desk Fan | Zephyr | small-appliances | Colour [White, Black]: 149 each, **both OOS** | — |
| `karak-co-chai-blend` | Karak Chai Blend 250 g | Karak Co. | beverages | single variant 29 (50) | — · **reserved for the F11 admin-edit spec; no other spec may use it** |

`aurora-x5-smartphone` 256/Midnight has stock 5 so E2E can check the quantity cap (max_quantity = 5).

Every fixture has `released` set so that `newest` order is stable: fixtures use dates in 2026-06; full-seed products
spread around them.

## Full-seed rules (E3)

Every rule below is a range or exact rule so a Jest test over `seed-data/*.ts` can assert it.

- `mobiles-tablets` has **exactly 28** products (so `/c/mobiles-tablets?page=2` shows results 25–28 in E2E); every
  other top-level category has 18–20. Total 150–170. At least 5 products per leaf.
- ≥ 60% of products have variants; option titles from: Colour, Size, Storage, Volume, Weight, Pack.
- Price ranges by category (AED): phones 499–5,499; tablets 799–3,999; accessories 29–249; audio 99–1,499;
  wearables 199–1,999; smart home 79–899; cookware 49–699; décor 39–599; appliances 99–1,299; fragrance 89–899;
  skincare 35–349; makeup 25–199; fashion 39–699; kids 29–499; sports 25–1,999; grocery 9–129.
- Price endings (base prices before sale; fixtures exempt; sale prices are computed and never rounded), one rule
  per top-level category, asserted by a unit test:
  | Category | Rule | Example |
  |---|---|---|
  | `mobiles-tablets`, `electronics`, `home-kitchen`, `fashion`, `kids-toys`, `sports-fitness` | whole AED ending in 9 | 1,899 · 129 |
  | `beauty-fragrance` | whole AED ending in 5 | 245 · 395 |
  | `grocery` | AED ending in .50 | 12.50 · 24.50 |
- 18–22 products in the "Weekend deals" sale list (10–30%), 10–14 in `featured`, 10–14 in `new-arrivals` (fixtures
  count toward these).
- 8–12% of all variants have stock 0; at least 3 products are fully out of stock (including `zephyr-desk-fan`).
- Each product: 2–4 generated images, 3–6 specs, 2–3 paragraph original description, `released` dates (stored as
  `metadata.released`) spread over 2026-01-01 … 2026-11-15, no two products on the same date.
- Descriptions must not mention real brands, trademarks or competitor stores.

## Generated images

`seed-images` generates deterministic SVGs (800×800 product, 1200×600 category tile) in memory. The seed uploads
them with Medusa's `uploadFilesWorkflow` (File Module), so `file-local` in development and S3 in production both
work with the same seed, and stores the returned URLs on the product (`images`, `thumbnail`) and category
(`metadata.image`). Idempotency: each product/category stores `metadata.image_version` (hash of the generator
version + inputs); images are uploaded again only when it changes. Never write image URLs by hand.

Image design:
- Background: linear gradient from the top-level category `palette`, angle derived from a hash of the handle.
- Foreground: the leaf category's motif shape, tinted by the variant colour when the product has a Colour option
  (image n shows the n-th colour), otherwise by the palette accent; images 2–4 vary scale/rotation/crop.
- No text inside images (RTL/i18n safe). Valid SVG with `role="img"`; `alt` comes from the product title.

## Commerce setup

See `SEED_COMMERCE` in `contracts/src/seed.ts`. Medusa v2 needs every one of these, or checkout breaks:
- Shipping options have `type: { label, description, code }` (`Standard`/`2–4 days`/`standard`,
  `Express`/`Next day`/`express`), `price_type: 'flat'`, a price of 20 / 35 AED, and rules
  `enabled_in_store = "true"` and `is_return = "false"`. Without these rules `GET /store/shipping-options` returns
  nothing.
- Every product has `shipping_profile_id` = the default shipping profile, or adding a shipping method fails.
- The stock location is linked to the sales channel (`linkSalesChannelsToStockLocationWorkflow`), and with
  `link.create` to the fulfillment set (`Modules.STOCK_LOCATION` ↔ `Modules.FULFILLMENT` `fulfillment_set_id`) and to
  the `manual_manual` fulfillment provider (`fulfillment_provider_id`).
- The tax region `ae` has `provider_id: 'tp_system'`.
- The publishable key is linked to the sales channel; the region has `pp_system_default`.
- E1 proves all of this with a backend integration test that completes a cart through the Store API (create cart →
  add item → set email and address → list shipping options → add shipping method → payment collection + session →
  complete).

Also:
- Admin user from `MEDUSA_ADMIN_EMAIL` / `MEDUSA_ADMIN_PASSWORD` (`make setup`, skipped if it exists).
- The seed writes the publishable key token to `.stella/dev-publishable-key` (repo root, gitignored).
- The seed never creates customers or orders.
