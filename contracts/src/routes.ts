/**
 * Storefront route / screen map. Every page in apps/storefront/src/app must be listed here, and every link must
 * be built with these helpers. Ports: storefront http://localhost:3100, backend http://localhost:9000.
 */
import type { CatalogSort } from './catalog';
import type { CheckoutStep, CustomerView } from './domain';

/**
 * Listing URL params shared by /c/[handle] and /search. Arrays are repeated keys. Defaults are omitted from URLs.
 * Page size is fixed at CATALOG_DEFAULT_PAGE_SIZE (24); it is not a URL param.
 *
 * parseListingParams (src/lib/search-params.ts) NEVER throws and never yields a value the backend would reject:
 * unknown sort → dropped; page not an integer ≥ 1 → dropped (max 1000); prices not finite numbers ≥ 0 → dropped;
 * price_min > price_max → swapped; brand list deduped and cut to CATALOG_MAX_BRANDS; q trimmed and cut to
 * CATALOG_MAX_QUERY_LENGTH, empty → dropped; collection not in COLLECTION_HANDLES → dropped; in_stock/on_sale only
 * "1"/"true". Unknown brands are passed through (they simply match nothing).
 * Subcategories are NOT a param: subcategory chips are links to routes.category(childHandle).
 */
export interface ListingParams {
  q?: string; // /search only
  category?: string; // /search only: narrows to a top-level category handle
  collection?: CollectionHandle; // /search only: "View all" for home rows
  brand?: string[];
  price_min?: number;
  price_max?: number;
  in_stock?: boolean; // "1"
  on_sale?: boolean; // "1"
  sort?: CatalogSort; // default "featured"
  page?: number; // default 1
}

export const COLLECTION_HANDLES = ['featured', 'new-arrivals'] as const;
export type CollectionHandle = (typeof COLLECTION_HANDLES)[number];

export const routes = {
  home: () => '/',
  category: (handle: string) => `/c/${encodeURIComponent(handle)}`,
  search: (q: string) => `/search?q=${encodeURIComponent(q)}`,
  /** "View all" targets and the hero CTA: a product list without a query. */
  collection: (handle: CollectionHandle) => `/search?collection=${encodeURIComponent(handle)}`,
  onSale: () => '/search?on_sale=1',
  product: (handle: string, variantId?: string) =>
    `/p/${encodeURIComponent(handle)}${variantId ? `?variant=${encodeURIComponent(variantId)}` : ''}`,
  cart: () => '/cart',
  checkout: (step?: CheckoutStep) => (step ? `/checkout?step=${step}` : '/checkout'),
  orderConfirmed: (orderId: string) => `/order/confirmed/${encodeURIComponent(orderId)}`,
  login: (next?: string) => (next ? `/account/login?next=${encodeURIComponent(next)}` : '/account/login'),
  register: (next?: string) => (next ? `/account/register?next=${encodeURIComponent(next)}` : '/account/register'),
  account: () => '/account',
  orders: (page?: number) => (page && page > 1 ? `/account/orders?page=${page}` : '/account/orders'),
  order: (orderId: string) => `/account/orders/${encodeURIComponent(orderId)}`,
  health: () => '/api/health',
} as const;

export type RouteKey = keyof typeof routes;

export interface ScreenSpec {
  path: string;
  file: string; // under apps/storefront/src/app
  flow: string; // PRD flow id
  epic: string;
  auth: 'public' | 'customer' | 'guest-only';
  index: boolean; // robots indexable
  layout: 'shop' | 'checkout';
  primaryAction: string | null; // the single orange button, if any
}

export const SCREENS: ScreenSpec[] = [
  { path: '/', file: '(shop)/page.tsx', flow: 'F1', epic: 'E5', auth: 'public', index: true, layout: 'shop', primaryAction: 'Shop the featured range' },
  { path: '/c/[handle]', file: '(shop)/c/[handle]/page.tsx', flow: 'F2', epic: 'E4', auth: 'public', index: true, layout: 'shop', primaryAction: null },
  { path: '/search', file: '(shop)/search/page.tsx', flow: 'F3', epic: 'E4', auth: 'public', index: false, layout: 'shop', primaryAction: null },
  { path: '/p/[handle]', file: '(shop)/p/[handle]/page.tsx', flow: 'F4', epic: 'E5', auth: 'public', index: true, layout: 'shop', primaryAction: 'Add to bag' },
  { path: '/cart', file: '(shop)/cart/page.tsx', flow: 'F5', epic: 'E5', auth: 'public', index: false, layout: 'shop', primaryAction: 'Go to checkout' },
  { path: '/checkout', file: '(checkout)/checkout/page.tsx', flow: 'F6,F7', epic: 'E7', auth: 'public', index: false, layout: 'checkout', primaryAction: 'Continue to <next step> | Place order' },
  { path: '/order/confirmed/[id]', file: '(shop)/order/confirmed/[id]/page.tsx', flow: 'F8', epic: 'E7', auth: 'public', index: false, layout: 'shop', primaryAction: 'Continue shopping' },
  { path: '/account/login', file: '(shop)/account/login/page.tsx', flow: 'F9', epic: 'E6', auth: 'guest-only', index: false, layout: 'shop', primaryAction: 'Sign in' },
  { path: '/account/register', file: '(shop)/account/register/page.tsx', flow: 'F9', epic: 'E6', auth: 'guest-only', index: false, layout: 'shop', primaryAction: 'Create account' },
  { path: '/account', file: '(shop)/account/page.tsx', flow: 'F9', epic: 'E6', auth: 'customer', index: false, layout: 'shop', primaryAction: null },
  { path: '/account/orders', file: '(shop)/account/orders/page.tsx', flow: 'F9', epic: 'E6', auth: 'customer', index: false, layout: 'shop', primaryAction: null },
  { path: '/account/orders/[id]', file: '(shop)/account/orders/[id]/page.tsx', flow: 'F9', epic: 'E6', auth: 'customer', index: false, layout: 'shop', primaryAction: null },
  { path: '/api/health', file: 'api/health/route.ts', flow: '-', epic: 'E1', auth: 'public', index: false, layout: 'shop', primaryAction: null },
];

/**
 * Shell (E1): header = Logo symbol + "Stella Shop" (→ /), "Categories" menu (8 top-level + children; Drawer on
 * mobile), SearchField (→ /search?q=), then two SLOT components with fixed props so later epics never edit the
 * header itself:
 *   - src/components/layout/HeaderAccount.tsx  `HeaderAccount({ customer }: { customer: CustomerView | null })`
 *     E1: a link to routes.account() (signed in) or routes.login() (signed out). E6 owns this file afterwards.
 *   - src/components/layout/HeaderBag.tsx      `HeaderBag({ itemCount }: { itemCount: number })`
 *     E1: a link to routes.cart() with a Badge (data-testid HEADER_TEST_IDS.bagCount, hidden at 0). E5 owns this
 *     file afterwards and adds the mini-bag Drawer.
 * Navigation controls (account, bag, pagination) are next/link anchors styled with hs-* tokens / the `hs-iconbtn hs-iconbtn--ghost hs-iconbtn--md`
 * classes, never an IconButton inside a Link (IconButton is a <button> with no href in @hire-stella/ui 1.0.0).
 * Footer = HireStella Footer with columns "Shop" (categories), "Account" (Sign in, Orders), theme toggle, legal
 * "© 2026 Stella Shop. Demo store with original mock data." (No "Help" column: there are no help pages in MVP.)
 * Guest-only pages redirect signed-in customers to /account. Customer pages redirect signed-out visitors to
 * routes.login(currentPath). Guarded by src/proxy.ts (cookie presence) + getCustomer() in the page.
 */
export const HEADER_TEST_IDS = {
  bagCount: 'header-bag-count',
} as const;

/** Props of the header slots (see Shell above). */
export interface HeaderAccountProps {
  customer: CustomerView | null;
}
export interface HeaderBagProps {
  itemCount: number;
}
