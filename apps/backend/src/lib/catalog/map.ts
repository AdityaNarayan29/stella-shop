import type { Availability, CatalogItem, CatalogSourceProduct, CatalogSourceVariant } from './types';

interface PricedVariant {
  calculated: number;
  original: number | null;
}

function toPriced(variant: CatalogSourceVariant): PricedVariant | null {
  const price = variant.calculated_price;
  if (!price || price.calculated_amount == null) return null;
  return { calculated: price.calculated_amount, original: price.original_amount };
}

function metaString(metadata: Record<string, unknown> | null, key: string): string {
  const value = metadata?.[key];
  return typeof value === 'string' ? value : '';
}

/** Finite numeric metadata.sort_rank (number or numeric string), otherwise +Infinity (sorts last). */
function metaSortRank(metadata: Record<string, unknown> | null): number {
  const value = metadata?.sort_rank;
  let rank = Number.NaN;
  if (typeof value === 'number') rank = value;
  else if (typeof value === 'string' && value.trim() !== '') rank = Number(value);
  return Number.isFinite(rank) ? rank : Number.POSITIVE_INFINITY;
}

/** Maps a loaded product to a catalog item, or null when no variant has a calculated price (excluded). */
export function toCatalogItem(src: CatalogSourceProduct, availability: Availability): CatalogItem | null {
  let cheapest: PricedVariant | null = null;
  for (const variant of src.variants) {
    const candidate = toPriced(variant);
    // Strict `<` keeps the first variant by array order on ties.
    if (candidate && (!cheapest || candidate.calculated < cheapest.calculated)) cheapest = candidate;
  }
  if (!cheapest) return null;

  const { calculated, original } = cheapest;
  const saleOriginal = original != null && calculated < original ? original : null;
  const brand = metaString(src.metadata, 'brand');

  return {
    card: {
      id: src.id,
      handle: src.handle,
      title: src.title,
      subtitle: src.subtitle,
      brand,
      thumbnail: src.thumbnail,
      price: { amount: calculated, currency_code: 'aed' },
      original_price: saleOriginal != null ? { amount: saleOriginal, currency_code: 'aed' } : null,
      on_sale: saleOriginal != null,
      discount_percent: saleOriginal != null ? Math.round((1 - calculated / saleOriginal) * 100) : null,
      in_stock: src.variants.some((v) => !v.manage_inventory || (availability[v.id] ?? 0) > 0),
      variant_count: src.variants.length,
      default_variant_id: src.variants.length === 1 ? (src.variants[0]?.id ?? null) : null,
      category_handle: src.categories[0]?.handle ?? null,
      released: metaString(src.metadata, 'released'),
    },
    sortRank: metaSortRank(src.metadata),
    searchText: [src.title, src.subtitle ?? '', src.description ?? '', brand].join('\n').toLowerCase(),
  };
}
