/**
 * Types for the authored seed data in apps/backend/src/scripts/seed-data/*.ts and the fixed commerce setup.
 * Human-readable spec (categories, fixtures, counts): contracts/seed.md.
 */

export interface SeedCategory {
  handle: string;
  name: string;
  description: string;
  rank: number;
  /** Visual theme for the generated tile and product images. */
  palette: { from: string; to: string; accent: string };
  children: Array<{ handle: string; name: string; description: string; rank: number; motif: SeedImageMotif }>;
}

/** Shape drawn by the SVG generator; one per subcategory. */
export type SeedImageMotif =
  | 'phone'
  | 'tablet'
  | 'cable'
  | 'headphones'
  | 'watch'
  | 'speaker'
  | 'pan'
  | 'vase'
  | 'kettle'
  | 'bottle'
  | 'jar'
  | 'lipstick'
  | 'shirt'
  | 'dress'
  | 'bag'
  | 'blocks'
  | 'bottle-baby'
  | 'dumbbell'
  | 'tent'
  | 'box'
  | 'cup';

export interface SeedVariant {
  /** option title → value; {} for single-variant products */
  options: Record<string, string>;
  sku: string; // unique, e.g. "AUR-X5-256-SND"
  /** AED, major units, VAT inclusive. */
  price: number;
  /** Stock at "Dubai Warehouse". 0 = out of stock. */
  stock: number;
}

export interface SeedProduct {
  /** Stable key for idempotent upserts; equals handle. */
  handle: string;
  title: string;
  subtitle?: string;
  brand: string;
  description: string; // original copy, 2–3 short paragraphs separated by \n\n
  /** Leaf (sub)category handle. */
  category: string;
  /** Option definitions in display order; values in display order. Empty for single-variant. */
  options: Array<{ title: string; values: string[] }>;
  variants: SeedVariant[];
  specs: Array<{ label: string; value: string }>;
  /** Lower = earlier in "featured" sort. */
  sort_rank: number;
  collections?: Array<'featured' | 'new-arrivals'>;
  /** If set, the product's variants get this % off in the "Weekend deals" sale price list. */
  sale_percent?: 10 | 15 | 20 | 25 | 30;
  /** Number of generated images, 2–4. */
  image_count: number;
  /** ISO date used as created_at offset ordering for "newest" (seed sets created_at monotonic by this). */
  released: string;
}

export const SEED_COMMERCE = {
  store: { name: 'Stella Shop', default_currency: 'aed' },
  region: { name: 'United Arab Emirates', currency_code: 'aed', countries: ['ae'], payment_providers: ['pp_system_default'], automatic_taxes: true },
  tax: { country_code: 'ae', default_rate: { name: 'UAE VAT', rate: 5, code: 'VAT' } },
  /** AED prices are tax-inclusive (price preference attribute currency_code=aed, is_tax_inclusive=true). */
  tax_inclusive_currencies: ['aed'],
  sales_channel: { name: 'Stella Storefront' },
  publishable_key: { title: 'Stella Storefront' },
  stock_location: { name: 'Dubai Warehouse', address: { city: 'Dubai', country_code: 'AE', address_1: 'Al Quoz Industrial Area 3' } },
  fulfillment_set: { name: 'UAE delivery', type: 'shipping', service_zone: 'United Arab Emirates', geo_zone: { type: 'country', country_code: 'ae' } },
  shipping_profile: { name: 'Default Shipping Profile', type: 'default' },
  shipping_options: [
    { name: 'Standard delivery', description: '2–4 days', code: 'standard', provider_id: 'manual_manual', price_aed: 20 },
    { name: 'Express delivery', description: 'Next day', code: 'express', provider_id: 'manual_manual', price_aed: 35 },
  ],
  payment_provider_labels: { pp_system_default: 'Pay on delivery (test)' },
  collections: [
    { handle: 'featured', title: 'Featured' },
    { handle: 'new-arrivals', title: 'New arrivals' },
  ],
  sale_price_list: { title: 'Weekend deals', type: 'sale', status: 'active' },
  /** Written after seeding for local dev; storefront falls back to it when MEDUSA_PUBLISHABLE_KEY is unset. */
  dev_publishable_key_file: '.stella/dev-publishable-key',
} as const;
