import type { BrowserContext } from '@playwright/test';
import { contractCookie } from './customer';
import { storeRequest } from './http';

export interface CartItemInput {
  /** Fixture product handle from contracts/seed.md. */
  handle: string;
  /** Variant title, e.g. "256 GB / Midnight" or "Sea Blue". Optional for single-variant products. */
  variantTitle?: string;
  quantity: number;
}

export interface ApiCartLine {
  id: string;
  variantId: string;
  handle: string;
  variantTitle: string;
  quantity: number;
}

export interface ApiCart {
  cartId: string;
  regionId: string;
  lines: ApiCartLine[];
}

interface StoreVariant {
  id: string;
  title: string;
}

let regionIdPromise: Promise<string> | undefined;

/** Id of the single UAE region (country ae). */
export function aeRegionId(): Promise<string> {
  regionIdPromise ??= storeRequest<{ regions: Array<{ id: string; countries?: Array<{ iso_2: string }> }> }>(
    '/store/regions?fields=id,*countries',
  ).then(({ regions }) => {
    const region = regions.find((candidate) =>
      candidate.countries?.some((country) => country.iso_2 === 'ae'),
    );
    if (!region) throw new Error('No region with country ae. Run `make setup` to seed the store.');
    return region.id;
  });
  return regionIdPromise;
}

/** Resolves a fixture variant through the Store API. */
export async function findVariant(handle: string, variantTitle?: string): Promise<StoreVariant> {
  const query = new URLSearchParams({ handle, fields: 'id,handle,*variants' });
  const { products } = await storeRequest<{ products: Array<{ handle: string; variants: StoreVariant[] }> }>(
    `/store/products?${query}`,
  );
  const product = products.find((candidate) => candidate.handle === handle);
  if (!product) throw new Error(`Product ${handle} not found. Use a fixture from contracts/seed.md.`);
  if (variantTitle === undefined) {
    const [only, ...rest] = product.variants;
    if (!only || rest.length > 0) {
      throw new Error(`${handle} has ${product.variants.length} variants; pass variantTitle.`);
    }
    return only;
  }
  const variant = product.variants.find((candidate) => candidate.title === variantTitle);
  if (!variant) {
    const titles = product.variants.map((candidate) => candidate.title).join(', ');
    throw new Error(`${handle} has no variant "${variantTitle}" (variants: ${titles}).`);
  }
  return variant;
}

/**
 * Creates a cart in the ae region and adds the items. With `context`, also stores the cart id in the
 * _stella_cart_id cookie so the browser sees the bag. With `token`, the cart belongs to that customer.
 */
export async function cartViaApi(input: {
  items: CartItemInput[];
  context?: BrowserContext;
  token?: string;
  email?: string;
}): Promise<ApiCart> {
  const regionId = await aeRegionId();
  const { cart } = await storeRequest<{ cart: { id: string } }>('/store/carts', {
    body: input.email ? { region_id: regionId, email: input.email } : { region_id: regionId },
    token: input.token,
  });

  const lines: ApiCartLine[] = [];
  for (const item of input.items) {
    const variant = await findVariant(item.handle, item.variantTitle);
    const { cart: updated } = await storeRequest<{
      cart: { items: Array<{ id: string; variant_id: string; quantity: number }> };
    }>(`/store/carts/${cart.id}/line-items`, {
      body: { variant_id: variant.id, quantity: item.quantity },
      token: input.token,
    });
    const line = updated.items.find((candidate) => candidate.variant_id === variant.id);
    if (!line) throw new Error(`Line for ${item.handle} missing after adding it to cart ${cart.id}.`);
    const existing = lines.find((candidate) => candidate.id === line.id);
    if (existing) existing.quantity = line.quantity;
    else {
      lines.push({
        id: line.id,
        variantId: variant.id,
        handle: item.handle,
        variantTitle: variant.title,
        quantity: line.quantity,
      });
    }
  }

  if (input.context) await input.context.addCookies([contractCookie('cartId', cart.id)]);
  return { cartId: cart.id, regionId, lines };
}
