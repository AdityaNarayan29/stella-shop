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
| product | `metadata.released` | ISO date `YYYY-MM-DD`; "newest" sort key (created_at is not used: Medusa workflows cannot set it) |
| product | `metadata.image_version` | hash of image generator version + inputs; images re-uploaded only when it changes |
| product | `shipping_profile_id` | the default shipping profile (required for shipping methods) |
| product | `subtitle` | optional short line shown under the title |
| product | `thumbnail` | first image URL, as returned by the File Module upload |
| product_category | `handle`, `name`, `rank`, `parent_category_id` | tree from `seed.md`, depth ≤ 2, `is_active=true`, `is_internal=false` |
| product_category | `metadata.image` | absolute URL of the generated tile image (File Module upload) |
| product_category | `metadata.image_version` | as for product |
| product_collection | `handle` | `featured`, `new-arrivals` |
| product_variant | `sku` | unique |
| product_variant | `manage_inventory` / `allow_backorder` | `true` / `false` |
| price (variant price set) | `amount`, `currency_code` | one AED price per variant, major units |
| price_preference | `attribute=currency_code`, `value=aed`, `is_tax_inclusive=true` | AED prices include VAT |
| price_preference | `attribute=region_id`, `value=<UAE region id>`, `is_tax_inclusive=true` | created with the region (`is_tax_inclusive: true`); shipping prices resolve with the region context, so this keeps delivery VAT inclusive |
| price_list | `title="Weekend deals"`, `type=sale`, `status=active` | sale prices for `sale_percent` products |
| tax_region | `country_code=ae`, `provider_id=tp_system`, default rate 5% "UAE VAT" | |
| region | `name="United Arab Emirates"`, `currency_code=aed`, countries `[ae]`, payment provider `pp_system_default` | exactly one region |
| shipping_option | names "Standard delivery" (20) / "Express delivery" (35); `type` = `{label, description, code}` = `Standard`/`2–4 days`/`standard` and `Express`/`Next day`/`express`; rules `enabled_in_store=true`, `is_return=false` | provider `manual_manual`, `price_type=flat`, service zone "United Arab Emirates". Store API exposes `type.description` / `type.code` |
| stock_location | "Dubai Warehouse" | linked to the sales channel, the fulfillment set and `manual_manual` |
| address (cart/order) | `province` | one of the 7 emirates (`UAE_EMIRATES`), `country_code=ae`, `postal_code=""` |
| address | `phone` | E.164 `+9715XXXXXXXX` (any +971 9-digit number accepted) |

If a future feature needs its own data, it gets a Medusa module under `apps/backend/src/modules/<name>` with
generated migrations, added to this file through a contract change (architect + founder).
