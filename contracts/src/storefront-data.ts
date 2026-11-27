/**
 * Storefront data layer contract: apps/storefront/src/lib/data/<area>.ts must export exactly these functions
 * with these signatures. UI tasks build against these; data tasks implement them. Server-only.
 *
 * Reads: return `null` for not-found, throw for unexpected failures (caught by error.tsx).
 * Actions ('use server'): never throw for expected failures; return ActionResult.
 *
 * STUBS (E1): Foundation creates EVERY area file below with every function typed and wired into
 * src/lib/data/index.ts (`satisfies StorefrontData`), so typecheck is green on main from day one. Unimplemented
 * reads throw `new NotImplementedError('<name>')`; unimplemented actions return
 * `{ ok: false, error: { code: 'unknown', message: 'Not available yet.' } }`. Exceptions used by the shell:
 * `getCart` stub returns null, `getCustomer` and `getTheme` are real in E1. Later epics only replace function
 * bodies in THEIR area files and never edit index.ts.
 *
 * Fetching (Next 16): catalog reads use `sdk.client.fetch(path, { next: { revalidate: CATALOG_REVALIDATE_SECONDS,
 * tags } })` (the js-sdk's store.* helpers do not pass Next options). Cart, customer, checkout and order reads use
 * `cache: 'no-store'`. Mutations do not tag-revalidate cart data; they call `refresh()` from `next/cache` (or
 * `revalidatePath('/', 'layout')` where a layout reads the changed data, e.g. the header badge after login/logout).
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
  | 'rate_limited' // backend 429 on auth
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
  /** Must equal the backend's JWT_EXPIRES_IN (7d). */
  jwt: { name: '_stella_jwt', maxAgeSeconds: 60 * 60 * 24 * 7 },
  /** Set by placeOrder to the new order id; gates /order/confirmed/[id] for guests (PRD F8). */
  lastOrder: { name: '_stella_last_order', maxAgeSeconds: 60 * 60 },
  /** Not httpOnly: read by the theme toggle. */
  theme: { name: 'stella_theme', maxAgeSeconds: 60 * 60 * 24 * 365 },
} as const;

// ---------------------------------------------------------------------------------------------------------------
// Cache tags for catalog fetch caching (next.tags). Catalog reads: revalidate 60s. Cart/customer/order: no-store.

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

// src/lib/data/catalog.ts  (E2 Catalog core)

/** Calls GET /store/catalog/products; region_id is filled in by the function. Unknown category → null. */
export type ListCatalog = (query: Omit<CatalogQuery, 'region_id'>) => Promise<CatalogResponse | null>;

// src/lib/data/collections.ts  (E2 Catalog core; used by E5 home)

/** Up to `limit` cards from a collection ("featured" | "new-arrivals"), featured sort. */
export type ListCollectionProducts = (handle: string, limit: number) => Promise<ProductCard[]>;
/** Up to `limit` on-sale cards, featured sort. */
export type ListSaleProducts = (limit: number) => Promise<ProductCard[]>;

// src/lib/data/products.ts  (E5 Home, product & bag)

export type GetProduct = (handle: string) => Promise<ProductDetail | null>;
/** Up to `limit` other products from the same leaf category (via the catalog route with exclude_id). */
export type ListRelatedProducts = (product: ProductDetail, limit: number) => Promise<ProductCard[]>;

// src/lib/data/cart.ts  (E5 Home, product & bag)

/**
 * Current cart from the cookie; null if none, not found, or already completed (cookie is then cleared).
 * Fills LineItemView.max_quantity / issue with one products call for the line product ids (see domain.ts).
 */
export type GetCart = () => Promise<CartView | null>;
/**
 * Creates the cart (UAE region, customer attached if signed in) when missing. quantity 1–10.
 * Per-line cap: (quantity already on the line for this variant) + quantity ≤ min(10, available). Otherwise returns
 * { code: 'out_of_stock', message: 'You already have N in your bag; the most you can add is M.' } (M = cap − N;
 * when M = 0: 'You already have the most we can sell of this item.') and adds nothing. A variant with no stock:
 * 'This option is out of stock. Choose another option.'
 */
export type AddToCart = (input: { variantId: string; quantity: number }) => Promise<ActionResult<CartView>>;
/** quantity 1–10 and ≤ line.max_quantity. */
export type UpdateLineItem = (input: { lineId: string; quantity: number }) => Promise<ActionResult<CartView>>;
export type RemoveLineItem = (input: { lineId: string }) => Promise<ActionResult<CartView>>;

// src/lib/data/checkout.ts  (E7 Checkout)
//
// Every checkout action first refuses a cart with has_issues ({ code: 'checkout_incomplete', message: 'Something in
// your bag needs attention. Go back to your bag to fix it.' }). After any change to an earlier step, the action
// re-validates the later ones: if the shipping method's option is no longer offered it is removed; if a payment
// session exists and totals changed, the session is re-initialised for the same provider. The returned CartView's
// next_step tells the page where to route.

export type SetCheckoutEmail = (input: { email: string }) => Promise<ActionResult<CartView>>;
/** Sets shipping address and billing = shipping. Phone "05XXXXXXXX" is normalised to "+9715XXXXXXXX". */
export type SetCheckoutAddress = (input: AddressInput) => Promise<ActionResult<CartView>>;
export type ListShippingOptions = () => Promise<ShippingOptionView[]>; // for the current cart; [] if no cart
export type SetShippingMethod = (input: { shippingOptionId: string }) => Promise<ActionResult<CartView>>;
export type ListPaymentProviders = () => Promise<PaymentProviderView[]>;
/** Creates the payment collection if needed and initialises a session for the provider. */
export type InitPayment = (input: { providerId: string }) => Promise<ActionResult<CartView>>;
/**
 * Completes the cart. On success clears the cart cookie, sets COOKIES.lastOrder = order id, returns the order id.
 * Idempotent: Medusa's complete-cart workflow returns the existing order for an already completed cart, so a retry
 * or double submit yields the same orderId. Stock failures map to out_of_stock with the item title in the message.
 */
export type PlaceOrder = () => Promise<ActionResult<{ orderId: string }>>;

// src/lib/data/orders.ts  (E6 Accounts & orders; the confirmation page in E7 reuses getOrder)

/**
 * Confirmation page read. Medusa's GET /store/orders/:id has no auth, so this function enforces access: returns
 * the order only if COOKIES.lastOrder equals `id`, or the signed-in customer owns it; otherwise null (→ 404).
 */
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

// src/lib/data/customer.ts  (getCustomer: Foundation; actions: E6 Accounts & orders)

/** Null when signed out or the token is invalid/expired (the jwt cookie is then cleared). */
export type GetCustomer = () => Promise<CustomerView | null>;
/**
 * On success sets the jwt cookie and transfers the current cart to the customer
 * (POST /store/carts/{id}/customer). Sends x-stella-client-ip + x-stella-proxy-secret for rate limiting.
 */
export type Login = (input: { email: string; password: string }) => Promise<ActionResult<CustomerView>>;
/**
 * 1. POST /auth/customer/emailpass/register → token. If Medusa says the identity already exists, go to recovery.
 * 2. POST /store/customers with that token. 3. POST /auth/customer/emailpass → session token; set cookie.
 * Recovery (identity exists): log in with the given email + password. Wrong password → email_taken. Login OK and
 * the token has an actor (customer exists) → email_taken. Login OK and no actor_id (a previous register failed
 * after step 1) → create the customer with that token, then log in again → success.
 * An email used only for guest orders (customer with has_account=false) registers normally; guest orders are not
 * linked. On success transfers the current cart like Login.
 */
export type Register = (input: {
  email: string;
  password: string; // min 8 chars
  first_name: string;
  last_name: string;
  phone?: string;
}) => Promise<ActionResult<CustomerView>>;
/**
 * Deletes BOTH COOKIES.jwt and COOKIES.cartId (the cart belongs to the customer and holds their email and address;
 * the next person on this browser must start with an empty bag). Also deletes COOKIES.lastOrder.
 */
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

/**
 * Medusa error → ActionError. Implemented once in src/lib/medusa/errors.ts (`toActionError`, E1) with unit tests on
 * recorded error fixtures. First matching row wins; `message` is the user-facing copy unless the row says otherwise.
 * Medusa error bodies are { type, message } (MedusaErrorBody).
 */
export const ERROR_MAPPING = [
  { status: 429, type: '*', match: null, code: 'rate_limited', message: 'Too many attempts. Wait a few minutes and try again.' },
  { status: 401, type: '*', match: 'Invalid email or password', code: 'invalid_credentials', message: 'Email or password is incorrect.' },
  { status: 401, type: '*', match: null, code: 'unauthorized', message: 'Your session has ended. Sign in again.' },
  { status: 400, type: 'invalid_data', match: 'Identity with email already exists', code: 'email_taken', message: 'An account with this email already exists. Sign in instead.' },
  { status: 400, type: 'invalid_data', match: 'already exists', code: 'email_taken', message: 'An account with this email already exists. Sign in instead.' },
  { status: '400|409', type: 'not_allowed|invalid_data', match: 'inventory|stock|Insufficient', code: 'out_of_stock', message: 'This item is out of stock. Go back to your bag to remove it.' },
  { status: 404, type: 'not_found', match: 'Cart', code: 'cart_missing', message: 'Your bag has expired. Add the items again to continue.' },
  { status: 400, type: 'invalid_data', match: 'completed', code: 'cart_missing', message: 'This bag was already ordered. Check your order confirmation.' },
  { status: 404, type: 'not_found', match: null, code: 'not_found', message: 'We could not find that. Go back and try again.' },
  { status: 400, type: 'payment_authorization_error|payment_requires_more_error', match: null, code: 'payment_failed', message: 'Payment could not be set up. Choose the payment option again.' },
  { status: 400, type: 'invalid_data', match: null, code: 'validation', message: 'Check the highlighted fields and try again.' },
  { status: '*', type: '*', match: null, code: 'unknown', message: 'Something went wrong on our side. Try again in a moment.' },
] as const;
