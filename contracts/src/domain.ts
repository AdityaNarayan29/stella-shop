/**
 * Storefront view models. The storefront data layer maps Medusa responses into these shapes;
 * components and pages only ever see these types (never @medusajs/* types).
 *
 * Money amounts are MAJOR units (AED 149.50 === 149.5), tax-inclusive, as returned by Medusa v2.
 * Ids are Medusa ids (prod_*, variant_*, pcat_*, cart_*, cali_*, order_*, so_*, cus_*, reg_*).
 * Dates are ISO 8601 strings.
 */

export type CurrencyCode = 'aed';

export interface Money {
  amount: number;
  currency_code: CurrencyCode;
}

export interface Region {
  id: string;
  name: string; // "United Arab Emirates"
  currency_code: CurrencyCode;
  country_codes: string[]; // ["ae"]
  tax_inclusive: true;
}

/** Category tree, max depth 2 (top-level → subcategory). */
export interface CategoryNode {
  id: string;
  handle: string;
  name: string;
  description: string | null;
  /** Generated tile image URL (absolute). */
  image: string | null;
  /** 0-based display order from the seed. */
  rank: number;
  parent_handle: string | null;
  children: CategoryNode[];
}

export interface Breadcrumb {
  label: string;
  href: string;
}

export interface ProductImage {
  id: string;
  url: string; // absolute URL
  alt: string;
}

/** Card used in grids, rows and search results. Also the item type of the catalog API. */
export interface ProductCard {
  id: string;
  handle: string;
  title: string;
  subtitle: string | null;
  brand: string;
  thumbnail: string | null;
  /** Lowest calculated price across variants (sale price if any variant is on sale). */
  price: Money;
  /** Original price of the variant that sets `price`, only when on sale. */
  original_price: Money | null;
  on_sale: boolean;
  /** Rounded integer, e.g. 20 for -20%. Null when not on sale. */
  discount_percent: number | null;
  /** True when at least one variant can be purchased (stock > 0 or not managed). */
  in_stock: boolean;
  variant_count: number;
  /** Set only for single-variant products (enables quick add); otherwise null. */
  default_variant_id: string | null;
  /** Handle of the leaf category the product belongs to. */
  category_handle: string | null;
  /** ISO date YYYY-MM-DD from metadata.released; the "newest" sort key. */
  released: string;
}

export interface ProductOption {
  id: string;
  title: string; // "Storage", "Colour", "Size", "Volume"
  values: string[]; // in seed order
}

export interface ProductVariant {
  id: string;
  title: string; // "256 GB / Sand"
  sku: string | null;
  /** option title → value, e.g. { Storage: "256 GB", Colour: "Sand" } */
  options: Record<string, string>;
  price: Money;
  original_price: Money | null;
  on_sale: boolean;
  discount_percent: number | null;
  in_stock: boolean;
  /**
   * min(10, available stock), or 10 when stock is not managed; 0 if OOS. This is the cap for the whole bag line:
   * quantity already in the bag + quantity added must be ≤ max_quantity (enforced by addToCart).
   * Source: variants.inventory_quantity from GET /store/products (+variants.inventory_quantity).
   */
  max_quantity: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductDetail {
  id: string;
  handle: string;
  title: string;
  subtitle: string | null;
  brand: string;
  description: string; // plain text, paragraphs separated by \n\n
  images: ProductImage[]; // at least one
  thumbnail: string | null;
  options: ProductOption[]; // empty for single-variant products
  variants: ProductVariant[]; // seed order
  /** First in-stock variant by seed order, else the first variant. */
  default_variant_id: string;
  specs: ProductSpec[];
  category: { handle: string; name: string } | null;
  breadcrumbs: Breadcrumb[]; // Home / Parent / Child (/ Product is rendered by the page)
  in_stock: boolean;
  /** Lowest price across variants, for metadata/JSON-LD. */
  price_from: Money;
}

export interface AddressInput {
  first_name: string;
  last_name: string;
  /** E.164, e.g. "+971501234567" (data layer normalises "05XXXXXXXX"). */
  phone: string;
  /** Street address. */
  address_1: string;
  /** Building / villa / apartment. Optional → "" */
  address_2: string;
  /** Area or city, e.g. "Dubai Marina". */
  city: string;
  /** Emirate; one of UAE_EMIRATES. Stored as Medusa `province`. */
  province: Emirate;
  country_code: 'ae';
  postal_code: string; // always "" in the UAE
}

export interface Address extends AddressInput {
  id: string;
}

export const UAE_EMIRATES = [
  'Abu Dhabi',
  'Dubai',
  'Sharjah',
  'Ajman',
  'Umm Al Quwain',
  'Ras Al Khaimah',
  'Fujairah',
] as const;
export type Emirate = (typeof UAE_EMIRATES)[number];

export interface LineItemView {
  id: string;
  product_id: string;
  product_handle: string;
  product_title: string;
  variant_id: string;
  variant_title: string | null; // null for single-variant products
  thumbnail: string | null;
  quantity: number;
  unit_price: Money;
  original_unit_price: Money | null; // when on sale
  total: Money; // line total incl. VAT  ← Medusa line item `total`
  /**
   * min(10, available stock) for this variant, or 10 when not managed. getCart fetches stock with ONE call:
   * GET /store/products?id[]=<line product ids>&fields=variants.id,+variants.inventory_quantity,status
   * (cart line items carry no stock). May be below `quantity` when stock dropped.
   */
  max_quantity: number;
  /**
   * Problem that blocks checkout (PRD F5), null when the line is fine:
   * out_of_stock = available stock 0; exceeds_stock = quantity > available; unavailable = product not published /
   * not in the sales channel any more.
   */
  issue: LineItemIssue | null;
}

export type LineItemIssue = 'out_of_stock' | 'exceeds_stock' | 'unavailable';

export interface ShippingOptionView {
  id: string;
  name: string; // "Standard delivery"
  description: string; // "2–4 days"  ← Store API `type.description`
  /** "standard" | "express"  ← Store API `type.code` */
  code: string;
  price: Money; // ← `calculated_price.calculated_amount` (or `amount` for flat options)
}

export interface PaymentProviderView {
  id: string; // "pp_system_default"
  label: string; // "Pay on delivery (test)"
}

/**
 * Cart/order totals. Exact Medusa source field for each (Medusa's *_subtotal fields are TAX-EXCLUSIVE; never map
 * them here). Mapper test: Halo Buds Pro alone → item_subtotal 279.20 (not 265.90).
 */
export interface Totals {
  /** Sum of lines, VAT incl.  ← cart/order `item_total` (NOT `item_subtotal`). */
  item_subtotal: Money;
  /** ← `shipping_total` (VAT incl.). */
  shipping_total: Money;
  /** ← `discount_total`. Always 0 in MVP (no promotions). */
  discount_total: Money;
  /** VAT included in total (informational)  ← `tax_total`. */
  tax_total: Money;
  /** ← `total`. */
  total: Money;
}

export type CheckoutStep = 'contact' | 'address' | 'delivery' | 'payment' | 'review';
export const CHECKOUT_STEPS: readonly CheckoutStep[] = ['contact', 'address', 'delivery', 'payment', 'review'];

export interface CartView {
  id: string;
  region_id: string;
  email: string | null;
  customer_id: string | null;
  items: LineItemView[]; // newest first
  /** Sum of quantities; drives the header badge. */
  item_count: number;
  totals: Totals;
  shipping_address: Address | null;
  shipping_method: { shipping_option_id: string; name: string; price: Money } | null;
  /** Provider id of the active payment session, if initialised. */
  payment_provider_id: string | null;
  /**
   * First checkout step whose data is missing or no longer valid; 'review' when everything is set.
   * Rules: contact ← no email; address ← no shipping_address; delivery ← no shipping method, or the method's option
   * is not in the current shipping options; payment ← no session for payment_provider_id, or the session amount ≠
   * totals.total (totals changed since it was created); otherwise review.
   */
  next_step: CheckoutStep;
  /** True when any line has an `issue`; checkout is blocked (PRD F5/F6). */
  has_issues: boolean;
}

export type OrderStatus = 'pending' | 'completed' | 'canceled' | 'requires_action' | 'archived' | 'draft';
export type FulfillmentStatus =
  | 'not_fulfilled'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'partially_shipped'
  | 'shipped'
  | 'partially_delivered'
  | 'delivered'
  | 'canceled';

/** Label + StatusTag status shown to customers. Mapping lives in the data layer (see storefront-data.ts). */
export interface OrderStatusDisplay {
  label: string; // "Placed", "Shipped", "Delivered", "Cancelled"
  tag: 'queued' | 'active' | 'complete' | 'paused';
}

export interface OrderSummary {
  id: string;
  display_id: number;
  created_at: string;
  status: OrderStatusDisplay;
  item_count: number;
  total: Money;
}

export interface OrderView extends OrderSummary {
  email: string;
  items: LineItemView[];
  shipping_address: Address;
  shipping_method: { name: string; price: Money };
  payment_label: string;
  totals: Totals;
  customer_id: string | null;
}

export interface CustomerView {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
}

export type Theme = 'light' | 'dark';
