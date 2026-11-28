import { ADMIN_EMAIL, ADMIN_PASSWORD } from './env';
import { backendRequest, type RequestOptions } from './http';

export interface VariantRef {
  /** Fixture product handle from contracts/seed.md. */
  handle: string;
  /** Variant title; optional for single-variant products. */
  variantTitle?: string;
}

export interface AdminVariant {
  id: string;
  title: string;
  prices: Array<{ id: string; currency_code: string; amount: number }>;
  inventory_items?: Array<{ inventory_item_id: string }>;
}

export interface AdminProduct {
  id: string;
  handle: string;
  title: string;
  variants: AdminVariant[];
}

export interface AdminApi {
  token: string;
  get<T>(pathname: string): Promise<T>;
  post<T>(pathname: string, body: unknown): Promise<T>;
  /** Product with variants, prices and inventory links; throws if the handle does not exist. */
  getProduct(handle: string): Promise<AdminProduct>;
  /** Sets stocked_quantity at the stock location; returns the previous value so the caller can restore it. */
  setVariantStock(ref: VariantRef, stockedQuantity: number): Promise<{ previous: number }>;
  /** Sets the variant's AED price (major units); returns the previous amount so the caller can restore it. */
  setVariantPrice(ref: VariantRef, amount: number): Promise<{ previous: number }>;
}

function pickVariant(product: AdminProduct, variantTitle?: string): AdminVariant {
  if (variantTitle === undefined) {
    const [only, ...rest] = product.variants;
    if (!only || rest.length > 0) {
      throw new Error(`${product.handle} has ${product.variants.length} variants; pass variantTitle.`);
    }
    return only;
  }
  const variant = product.variants.find((candidate) => candidate.title === variantTitle);
  if (!variant) throw new Error(`${product.handle} has no variant "${variantTitle}".`);
  return variant;
}

/**
 * Admin API client signed in as MEDUSA_ADMIN_EMAIL / MEDUSA_ADMIN_PASSWORD (created by `make setup`). Specs that
 * change stock or prices run in the mutating project and restore the value in afterEach.
 */
export async function adminApi(): Promise<AdminApi> {
  const { token } = await backendRequest<{ token: string }>('/auth/user/emailpass', {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  const call = <T>(pathname: string, options: RequestOptions = {}) =>
    backendRequest<T>(pathname, { ...options, token });

  const get = <T>(pathname: string) => call<T>(pathname);
  const post = <T>(pathname: string, body: unknown) => call<T>(pathname, { body });

  async function getProduct(handle: string): Promise<AdminProduct> {
    const query = new URLSearchParams({
      handle,
      fields: 'id,handle,title,*variants,*variants.prices,*variants.inventory_items',
    });
    const { products } = await get<{ products: AdminProduct[] }>(`/admin/products?${query}`);
    const product = products.find((candidate) => candidate.handle === handle);
    if (!product) throw new Error(`Admin API: product ${handle} not found.`);
    return product;
  }

  async function setVariantStock(ref: VariantRef, stockedQuantity: number): Promise<{ previous: number }> {
    const variant = pickVariant(await getProduct(ref.handle), ref.variantTitle);
    const inventoryItemId = variant.inventory_items?.[0]?.inventory_item_id;
    if (!inventoryItemId) throw new Error(`${ref.handle} / ${variant.title} has no inventory item.`);
    const { inventory_levels } = await get<{
      inventory_levels: Array<{ location_id: string; stocked_quantity: number }>;
    }>(`/admin/inventory-items/${inventoryItemId}/location-levels`);
    const [level, ...others] = inventory_levels;
    if (!level || others.length > 0) {
      throw new Error(`${ref.handle} / ${variant.title} must have exactly one stock location level.`);
    }
    await post(`/admin/inventory-items/${inventoryItemId}/location-levels/${level.location_id}`, {
      stocked_quantity: stockedQuantity,
    });
    return { previous: level.stocked_quantity };
  }

  async function setVariantPrice(ref: VariantRef, amount: number): Promise<{ previous: number }> {
    const product = await getProduct(ref.handle);
    const variant = pickVariant(product, ref.variantTitle);
    const aed = variant.prices.find((price) => price.currency_code === 'aed');
    if (!aed) throw new Error(`${ref.handle} / ${variant.title} has no AED price.`);
    // Send every existing price so only the AED amount changes (the list replaces the variant's prices).
    const prices = variant.prices.map((price) => ({
      id: price.id,
      currency_code: price.currency_code,
      amount: price.id === aed.id ? amount : price.amount,
    }));
    await post(`/admin/products/${product.id}/variants/${variant.id}`, { prices });
    return { previous: aed.amount };
  }

  return { token, get, post, getProduct, setVariantStock, setVariantPrice };
}
