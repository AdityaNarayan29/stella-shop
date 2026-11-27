import { SEED_COMMERCE } from '../../lib/contracts-runtime';
import type { SeedProduct } from './types';

export interface SalePrice {
  handle: string;
  sku: string;
  percent: number;
  /** AED, major units, VAT inclusive. */
  original: number;
  /** AED, major units: original less percent, to the fils (never rounded to a price ending). */
  amount: number;
}

export interface SeedPriceList {
  title: string;
  type: 'sale';
  status: 'active';
  prices: SalePrice[];
}

/** Sale price to the fils, computed in integer fils so 349 at 20% is exactly 279.2. */
export function salePrice(price: number, percent: number): number {
  const fils = Math.round(price * 100);
  return Math.round((fils * (100 - percent)) / 100) / 100;
}

/** "Weekend deals": one price per variant of every product with sale_percent. */
export function weekendDeals(products: readonly SeedProduct[]): SeedPriceList {
  const { title, type, status } = SEED_COMMERCE.sale_price_list;
  const prices = products.flatMap((p) => {
    const percent = p.sale_percent;
    if (percent === undefined) {
      return [];
    }
    return p.variants.map((v) => ({
      handle: p.handle,
      sku: v.sku,
      percent,
      original: v.price,
      amount: salePrice(v.price, percent),
    }));
  });
  return { title, type, status, prices };
}
