# Database schema contract

Postgres 17, database `stella_shop` (tests: `medusa_test_*` created by `@medusajs/test-utils`).

**Medusa v2.23 owns the entire schema.** Its modules (product, pricing, inventory, stock-location, sales-channel,
api-key, region, tax, cart, payment, fulfillment, order, customer, auth, user, store, currency, file, …) create
and migrate their own tables with `medusa db:migrate`. The MVP adds **no custom modules, tables, columns or links**.

Our data conventions on top of Medusa entities:

| Entity | Field | Contract |
|---|---|---|
| product | `handle` | Storefront slug, kebab-case, unique, frozen for fixtures |
| product | `status` | `published` for all seeded products |
| product | `metadata.brand` | string, required, one of the brands in `seed.md` |
| product | `metadata.sort_rank` | integer, lower = earlier in "featured" sort |
| product | `metadata.specs` | `Array<{ label: string; value: string }>` |
| product | `metadata.seed_key` | equals handle; used for idempotent seeding |
| product | `subtitle` | optional short line shown under the title |
| product | `thumbnail` | first image URL |
| product_category | `handle`, `name`, `rank`, `parent_category_id` | tree from `seed.md`, depth ≤ 2, `is_active=true`, `is_internal=false` |
| product_category | `metadata.image` | absolute URL of the generated tile image |
| product_collection | `handle` | `featured`, `new-arrivals` |
| product_variant | `sku` | unique |
| product_variant | `manage_inventory` / `allow_backorder` | `true` / `false` |
| price (variant price set) | `amount`, `currency_code` | one AED price per variant, major units |
| price_preference | `attribute=currency_code`, `value=aed`, `is_tax_inclusive=true` | AED prices include VAT |
| price_list | `title="Weekend deals"`, `type=sale`, `status=active` | sale prices for `sale_percent` products |
| tax_region | `country_code=ae`, default rate 5% "UAE VAT" | |
| region | `name="United Arab Emirates"`, `currency_code=aed`, countries `[ae]`, payment provider `pp_system_default` | exactly one region |
| shipping_option | names "Standard delivery" (20) / "Express delivery" (35), `data.code` = `standard`/`express`, `metadata.description` = "2–4 days" / "Next day" | provider `manual_manual`, flat price type |
| address (cart/order) | `province` | one of the 7 emirates (`UAE_EMIRATES`), `country_code=ae`, `postal_code=""` |
| address | `phone` | E.164 `+9715XXXXXXXX` (any +971 9-digit number accepted) |

If a future feature needs its own data, it gets a Medusa module under `apps/backend/src/modules/<name>` with
generated migrations, added to this file through a contract change (architect + founder).
