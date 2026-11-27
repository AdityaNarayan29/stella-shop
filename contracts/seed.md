# Seed data contract

Implemented by `apps/backend/src/scripts/seed.ts` (types: `contracts/src/seed.ts`, commerce setup:
`SEED_COMMERCE`). The seed is idempotent and deterministic. **All names, brands, descriptions and images are
original.** The category tree is our own generic UAE retail structure (loosely inspired by how UAE stores such as
seen.ae group products; nothing is copied or scraped).

Two levels:
- **Minimal seed** (Foundation, E1): commerce setup + full category tree + both collections + sale price list + the
  **fixture products** below. Enough for every E2E test.
- **Full seed** (E2 Mock catalog): adds products until each top-level category has 18–20 products
  (total 144–160), keeping the fixtures unchanged.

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

`aurora-x5-smartphone` 256/Midnight has stock 5 so E2E can check the quantity cap (max_quantity = 5).

## Full-seed rules (E2)

- 18–20 products per top-level category, spread across its subcategories (min 5 per leaf).
- ≥ 60% of products have variants; option titles from: Colour, Size, Storage, Volume, Weight, Pack.
- Price ranges by category (AED): phones 499–5,499; tablets 799–3,999; accessories 29–249; audio 99–1,499;
  wearables 199–1,999; smart home 79–899; cookware 49–699; décor 39–599; appliances 99–1,299; fragrance 89–899;
  skincare 35–349; makeup 25–199; fashion 39–699; kids 29–499; sports 25–1,999; grocery 9–129. Prices end in `9`,
  `.50` or `.95` style endings consistently per category.
- ~20 products in the "Weekend deals" sale list (10–30%), ~12 in `featured`, ~12 in `new-arrivals` (fixtures count
  toward these).
- ~10% of variants OOS; ≥ 3 products fully OOS (including `zephyr-desk-fan`).
- Each product: 2–4 generated images, 3–6 specs, 2–3 paragraph original description, `released` dates spread over
  2026-01-01 … 2026-11-15.
- Descriptions must not mention real brands, trademarks or competitor stores.

## Generated images

`seed-images` writes deterministic SVGs (800×800 product, 1200×600 category tile) to
`apps/backend/static/catalog/`:
- Background: linear gradient from the top-level category `palette`, angle derived from a hash of the handle.
- Foreground: the leaf category's motif shape, tinted by the variant colour when the product has a Colour option
  (image n shows the n-th colour), otherwise by the palette accent; images 2–4 vary scale/rotation/crop.
- No text inside images (RTL/i18n safe). Valid SVG with `role="img"`; `alt` comes from the product title.

## Commerce setup

See `SEED_COMMERCE` in `contracts/src/seed.ts`. Also:
- Admin user from `MEDUSA_ADMIN_EMAIL` / `MEDUSA_ADMIN_PASSWORD` (`make setup`, skipped if it exists).
- The seed writes the publishable key token to `.stella/dev-publishable-key` (repo root, gitignored).
- The seed never creates customers or orders.
