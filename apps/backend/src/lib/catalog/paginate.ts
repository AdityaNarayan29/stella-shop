import type { CatalogItem, CatalogPageSize, ProductCard } from './types';

export interface CatalogPage {
  products: ProductCard[];
  page: number;
  page_size: CatalogPageSize;
  total: number;
  total_pages: number;
}

/** 1-based page; a page beyond the last returns no products with correct totals. */
export function paginate(
  items: readonly CatalogItem[],
  page: number,
  pageSize: CatalogPageSize,
): CatalogPage {
  const total = items.length;
  const start = (page - 1) * pageSize;
  return {
    products: items.slice(start, start + pageSize).map((item) => item.card),
    page,
    page_size: pageSize,
    total,
    total_pages: Math.ceil(total / pageSize),
  };
}
