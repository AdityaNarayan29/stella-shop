import { toCatalogItem } from '../map';
import type { CatalogItem, CatalogSourceProduct, CatalogSourceVariant, ProductCard } from '../types';

export function variant(
  id: string,
  calculated: number | null,
  original: number | null = calculated,
  manageInventory = true,
): CatalogSourceVariant {
  return {
    id,
    manage_inventory: manageInventory,
    calculated_price: { calculated_amount: calculated, original_amount: original, currency_code: 'aed' },
  };
}

export function source(overrides: Partial<CatalogSourceProduct> & { id: string }): CatalogSourceProduct {
  return {
    handle: overrides.id,
    title: `Title ${overrides.id}`,
    subtitle: null,
    description: null,
    thumbnail: null,
    metadata: null,
    collection_id: null,
    categories: [],
    variants: [variant(`${overrides.id}-v`, 100, 100, false)],
    ...overrides,
  };
}

/** A catalog item built directly (filter/facet/sort tests don't depend on the mapper). */
export function item(
  card: Partial<ProductCard> & { id: string },
  sortRank = Number.POSITIVE_INFINITY,
): CatalogItem {
  const full: ProductCard = {
    handle: card.id,
    title: `Title ${card.id}`,
    subtitle: null,
    brand: '',
    thumbnail: null,
    price: { amount: 100, currency_code: 'aed' },
    original_price: null,
    on_sale: false,
    discount_percent: null,
    in_stock: true,
    variant_count: 1,
    default_variant_id: null,
    category_handle: null,
    released: '',
    ...card,
  };
  return { card: full, sortRank, searchText: `${full.title} ${full.brand}`.toLowerCase() };
}

export function mapped(src: CatalogSourceProduct, availability: Record<string, number> = {}): CatalogItem {
  const result = toCatalogItem(src, availability);
  if (!result) throw new Error(`expected ${src.id} to map`);
  return result;
}

export const ids = (items: ReadonlyArray<{ card: { id: string } } | { id: string }>): string[] =>
  items.map((entry) => ('card' in entry ? entry.card.id : entry.id));
