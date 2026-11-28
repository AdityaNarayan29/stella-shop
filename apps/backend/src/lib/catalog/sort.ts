import type { CatalogItem, CatalogSort } from './types';

type Compare = (a: CatalogItem, b: CatalogItem) => number;

const titleCollator = new Intl.Collator('en', { sensitivity: 'base' });

function byCodeUnits(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

const idAsc: Compare = (a, b) => byCodeUnits(a.card.id, b.card.id);
/** ISO YYYY-MM-DD strings order lexically; a missing date ('') sorts last. */
const releasedDesc: Compare = (a, b) => byCodeUnits(b.card.released, a.card.released);
const titleAsc: Compare = (a, b) => titleCollator.compare(a.card.title, b.card.title);
/** Handles +Infinity (no sort_rank) without producing NaN. */
const sortRankAsc: Compare = (a, b) => {
  if (a.sortRank === b.sortRank) return 0;
  return a.sortRank < b.sortRank ? -1 : 1;
};
const priceAsc: Compare = (a, b) => a.card.price.amount - b.card.price.amount;
const priceDesc: Compare = (a, b) => b.card.price.amount - a.card.price.amount;

function chain(...compares: Compare[]): Compare {
  return (a, b) => {
    for (const compare of compares) {
      const result = compare(a, b);
      if (result !== 0) return result;
    }
    return 0;
  };
}

const COMPARATORS: Record<CatalogSort, Compare> = {
  featured: chain(sortRankAsc, releasedDesc, idAsc),
  newest: chain(releasedDesc, idAsc),
  price_asc: chain(priceAsc, titleAsc, idAsc),
  price_desc: chain(priceDesc, titleAsc, idAsc),
  name_asc: chain(titleAsc, idAsc),
};

/** Returns a new, stably sorted array; the input is not mutated. */
export function sortItems(items: readonly CatalogItem[], sort: CatalogSort): CatalogItem[] {
  return [...items].sort(COMPARATORS[sort]);
}
