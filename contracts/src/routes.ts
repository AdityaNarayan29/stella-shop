/**
 * Storefront route / screen map. Every page in apps/storefront/src/app must be listed here, and every link must
 * be built with these helpers. Ports: storefront http://localhost:3100, backend http://localhost:9000.
 */
import type { CatalogPageSize, CatalogSort } from './catalog';
import type { CheckoutStep } from './domain';

/** Listing URL params shared by /c/[handle] and /search. Arrays are repeated keys. Defaults are omitted from URLs. */
export interface ListingParams {
  q?: string; // /search only
  category?: string; // /search only: narrows to a top-level category handle
  brand?: string[];
  price_min?: number;
  price_max?: number;
  in_stock?: boolean; // "1"
  on_sale?: boolean; // "1"
  sort?: CatalogSort; // default "featured"
  page?: number; // default 1
  page_size?: CatalogPageSize; // default 24
}

export const routes = {
  home: () => '/',
  category: (handle: string) => `/c/${encodeURIComponent(handle)}`,
  search: (q: string) => `/search?q=${encodeURIComponent(q)}`,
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
  { path: '/', file: '(shop)/page.tsx', flow: 'F1', epic: 'E4', auth: 'public', index: true, layout: 'shop', primaryAction: 'Shop the featured range' },
  { path: '/c/[handle]', file: '(shop)/c/[handle]/page.tsx', flow: 'F2', epic: 'E3', auth: 'public', index: true, layout: 'shop', primaryAction: null },
  { path: '/search', file: '(shop)/search/page.tsx', flow: 'F3', epic: 'E3', auth: 'public', index: false, layout: 'shop', primaryAction: null },
  { path: '/p/[handle]', file: '(shop)/p/[handle]/page.tsx', flow: 'F4', epic: 'E4', auth: 'public', index: true, layout: 'shop', primaryAction: 'Add to bag' },
  { path: '/cart', file: '(shop)/cart/page.tsx', flow: 'F5', epic: 'E4', auth: 'public', index: false, layout: 'shop', primaryAction: 'Go to checkout' },
  { path: '/checkout', file: '(checkout)/checkout/page.tsx', flow: 'F6,F7', epic: 'E5', auth: 'public', index: false, layout: 'checkout', primaryAction: 'Continue to <next step> | Place order' },
  { path: '/order/confirmed/[id]', file: '(shop)/order/confirmed/[id]/page.tsx', flow: 'F8', epic: 'E5', auth: 'public', index: false, layout: 'shop', primaryAction: 'Continue shopping' },
  { path: '/account/login', file: '(shop)/account/login/page.tsx', flow: 'F9', epic: 'E6', auth: 'guest-only', index: false, layout: 'shop', primaryAction: 'Sign in' },
  { path: '/account/register', file: '(shop)/account/register/page.tsx', flow: 'F9', epic: 'E6', auth: 'guest-only', index: false, layout: 'shop', primaryAction: 'Create account' },
  { path: '/account', file: '(shop)/account/page.tsx', flow: 'F9', epic: 'E6', auth: 'customer', index: false, layout: 'shop', primaryAction: null },
  { path: '/account/orders', file: '(shop)/account/orders/page.tsx', flow: 'F9', epic: 'E6', auth: 'customer', index: false, layout: 'shop', primaryAction: null },
  { path: '/account/orders/[id]', file: '(shop)/account/orders/[id]/page.tsx', flow: 'F9', epic: 'E6', auth: 'customer', index: false, layout: 'shop', primaryAction: null },
  { path: '/api/health', file: 'api/health/route.ts', flow: '-', epic: 'E1', auth: 'public', index: false, layout: 'shop', primaryAction: null },
];

/**
 * Shell (E1): header = Logo symbol + "Stella Shop" (→ /), "Categories" menu (8 top-level + children; Drawer on
 * mobile), SearchField (→ /search?q=), account IconButton (→ /account or /account/login), bag IconButton with Badge
 * (item_count, hidden at 0) opening the mini-bag Drawer (E4 fills it; E1 renders a link to /cart). Footer =
 * HireStella Footer with columns "Shop" (categories), "Help" (Delivery, Returns — static anchors to /#help),
 * "Account" (Sign in, Orders), theme toggle, legal "© 2026 Stella Shop. Demo store with original mock data."
 * Guest-only pages redirect signed-in customers to /account. Customer pages redirect signed-out visitors to
 * routes.login(currentPath). Guarded by src/proxy.ts (cookie presence) + getCustomer() in the page.
 */
export const HEADER_TEST_IDS = {
  bagCount: 'header-bag-count',
} as const;
