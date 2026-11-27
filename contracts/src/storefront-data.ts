/**
 * Storefront data layer contract: apps/storefront/src/lib/data/<area>.ts must export exactly these functions
 * with these signatures. UI tasks build against these; data tasks implement them. Server-only.
 *
 * Reads: return `null` for not-found, throw for unexpected failures (caught by error.tsx).
 * Actions ('use server'): never throw for expected failures; return ActionResult.
 */
import type { CatalogQuery, CatalogResponse } from './catalog';
import type {
  AddressInput,
  CartView,
  CategoryNode,
  CustomerView,
  OrderStatusDisplay,
  OrderSummary,
  OrderView,
  PaymentProviderView,
  ProductCard,
  ProductDetail,
  Region,
  ShippingOptionView,
  Theme,
} from './domain';

// ---------------------------------------------------------------------------------------------------------------
// Results and errors

export type ActionErrorCode =
  | 'validation' // fieldErrors set
  | 'not_found'
  | 'out_of_stock' // quantity exceeds stock / variant unavailable
  | 'cart_missing' // no cart cookie or cart completed
  | 'invalid_credentials'
  | 'email_taken'
  | 'unauthorized' // signed out / token expired
  | 'checkout_incomplete' // a prerequisite step is missing
  | 'payment_failed'
  | 'unknown';

export interface ActionError {
  code: ActionErrorCode;
  /** User-facing sentence that says how to fix it (brand voice). */
  message: string;
  /** Field name (as in the input type) → message. */
  fieldErrors?: Record<string, string>;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionError };

// ---------------------------------------------------------------------------------------------------------------
// Cookies (all httpOnly, SameSite=Lax, Secure in production, path "/")

export const COOKIES = {
  cartId: { name: '_stella_cart_id', maxAgeSeconds: 60 * 60 * 24 * 30 },
  jwt: { name: '_stella_jwt', maxAgeSeconds: 60 * 60 * 24 * 7 },
  /** Not httpOnly: read by the theme toggle. */
  theme: { name: 'stella_theme', maxAgeSeconds: 60 * 60 * 24 * 365 },
} as const;

// ---------------------------------------------------------------------------------------------------------------
// Cache tags for fetch caching / revalidateTag. Catalog reads: revalidate 60s. Cart/customer/order: no-store.

export const CACHE_TAGS = {
  region: 'region',
  categories: 'categories',
  products: 'products',
  collections: 'collections',
  cart: 'cart',
  customer: 'customer',
  orders: 'orders',
} as const;
export const CATALOG_REVALIDATE_SECONDS = 60;

// ---------------------------------------------------------------------------------------------------------------
// src/lib/data/regions.ts  (Foundation)

export type GetRegion = () => Promise<Region>; // the single UAE region; throws if missing (seed not run)

// src/lib/data/categories.ts  (Foundation)

/** Top-level categories ordered by rank, each with children ordered by rank. */
export type ListCategories = () => Promise<CategoryNode[]>;
/** Any category (top-level or child) by handle, with its children. */
export type GetCategory = (handle: string) => Promise<CategoryNode | null>;

// src/lib/data/catalog.ts  (E3 Catalog discovery; listCollectionProducts used by E4 home)

/** Calls GET /store/catalog/products; region_id is filled in by the function. Unknown category → null. */
export type ListCatalog = (query: Omit<CatalogQuery, 'region_id'>) => Promise<CatalogResponse | null>;
/** Up to `limit` cards from a collection ("featured" | "new-arrivals"), featured sort. */
export type ListCollectionProducts = (handle: string, limit: number) => Promise<ProductCard[]>;
/** Up to `limit` on-sale cards, featured sort. */
export type ListSaleProducts = (limit: number) => Promise<ProductCard[]>;

// src/lib/data/products.ts  (E4 Product & bag)

export type GetProduct = (handle: string) => Promise<ProductDetail | null>;
/** Up to `limit` other products from the same leaf category (via the catalog route with exclude_id). */
export type ListRelatedProducts = (product: ProductDetail, limit: number) => Promise<ProductCard[]>;

// src/lib/data/cart.ts  (E4 Product & bag)

/** Current cart from the cookie; null if none, not found, or already completed (cookie is then cleared). */
export type GetCart = () => Promise<CartView | null>;
/** Creates the cart (UAE region, customer attached if signed in) when missing. quantity 1–10. */
export type AddToCart = (input: { variantId: string; quantity: number }) => Promise<ActionResult<CartView>>;
/** quantity 1–10 and ≤ line.max_quantity. */
export type UpdateLineItem = (input: { lineId: string; quantity: number }) => Promise<ActionResult<CartView>>;
export type RemoveLineItem = (input: { lineId: string }) => Promise<ActionResult<CartView>>;

// src/lib/data/checkout.ts  (E5 Checkout)

export type SetCheckoutEmail = (input: { email: string }) => Promise<ActionResult<CartView>>;
/** Sets shipping address and billing = shipping. Phone "05XXXXXXXX" is normalised to "+9715XXXXXXXX". */
export type SetCheckoutAddress = (input: AddressInput) => Promise<ActionResult<CartView>>;
export type ListShippingOptions = () => Promise<ShippingOptionView[]>; // for the current cart; [] if no cart
export type SetShippingMethod = (input: { shippingOptionId: string }) => Promise<ActionResult<CartView>>;
export type ListPaymentProviders = () => Promise<PaymentProviderView[]>;
/** Creates the payment collection if needed and initialises a session for the provider. */
export type InitPayment = (input: { providerId: string }) => Promise<ActionResult<CartView>>;
/** Completes the cart. On success clears the cart cookie and returns the order id. */
export type PlaceOrder = () => Promise<ActionResult<{ orderId: string }>>;

// src/lib/data/orders.ts  (E5 confirmation; E6 account)

/** By id, no auth (confirmation page). */
export type GetOrder = (id: string) => Promise<OrderView | null>;
/** Signed-in customer's orders, newest first. page is 1-based, 10 per page. Throws if signed out. */
export type ListCustomerOrders = (input: { page: number }) => Promise<{
  orders: OrderSummary[];
  page: number;
  total: number;
  total_pages: number;
}>;
/** Customer's own order; null if not found or not theirs. */
export type GetCustomerOrder = (id: string) => Promise<OrderView | null>;
/** Pure mapping used by both; exported from src/lib/medusa/mappers/order-status.ts. */
export type MapOrderStatus = (status: string, fulfillment_status: string) => OrderStatusDisplay;

// src/lib/data/customer.ts  (getCustomer: Foundation; actions: E6 Accounts)

/** Null when signed out or the token is invalid/expired (the jwt cookie is then cleared). */
export type GetCustomer = () => Promise<CustomerView | null>;
/** On success sets the jwt cookie and transfers the current cart to the customer. */
export type Login = (input: { email: string; password: string }) => Promise<ActionResult<CustomerView>>;
export type Register = (input: {
  email: string;
  password: string; // min 8 chars
  first_name: string;
  last_name: string;
  phone?: string;
}) => Promise<ActionResult<CustomerView>>;
/** Clears the jwt cookie (and calls DELETE /auth/session if a session was created). Keeps no cart. */
export type Logout = () => Promise<ActionResult<null>>;

// src/lib/data/theme.ts  (Foundation)

export type GetTheme = () => Promise<Theme>; // cookie value, default 'light'
export type SetTheme = (theme: Theme) => Promise<ActionResult<Theme>>;

/** Aggregate for type-checking the implementation: `satisfies StorefrontData` in src/lib/data/index.ts. */
export interface StorefrontData {
  getRegion: GetRegion;
  listCategories: ListCategories;
  getCategory: GetCategory;
  listCatalog: ListCatalog;
  listCollectionProducts: ListCollectionProducts;
  listSaleProducts: ListSaleProducts;
  getProduct: GetProduct;
  listRelatedProducts: ListRelatedProducts;
  getCart: GetCart;
  addToCart: AddToCart;
  updateLineItem: UpdateLineItem;
  removeLineItem: RemoveLineItem;
  setCheckoutEmail: SetCheckoutEmail;
  setCheckoutAddress: SetCheckoutAddress;
  listShippingOptions: ListShippingOptions;
  setShippingMethod: SetShippingMethod;
  listPaymentProviders: ListPaymentProviders;
  initPayment: InitPayment;
  placeOrder: PlaceOrder;
  getOrder: GetOrder;
  listCustomerOrders: ListCustomerOrders;
  getCustomerOrder: GetCustomerOrder;
  getCustomer: GetCustomer;
  login: Login;
  register: Register;
  logout: Logout;
  getTheme: GetTheme;
  setTheme: SetTheme;
}

/** Customer-facing order status mapping (MapOrderStatus must implement exactly this table). */
export const ORDER_STATUS_TABLE = [
  { when: 'status=canceled', label: 'Cancelled', tag: 'paused' },
  { when: 'fulfillment_status=delivered', label: 'Delivered', tag: 'complete' },
  { when: 'fulfillment_status in (shipped, partially_shipped, partially_delivered)', label: 'Shipped', tag: 'active' },
  { when: 'otherwise', label: 'Placed', tag: 'queued' },
] as const;
