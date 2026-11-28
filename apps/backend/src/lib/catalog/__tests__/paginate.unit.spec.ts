import { paginate } from '../paginate';
import { ids, item } from './fixtures';

const items = Array.from({ length: 28 }, (_, i) => item({ id: `p${String(i + 1).padStart(2, '0')}` }));

describe('paginate', () => {
  it('returns the first page', () => {
    const result = paginate(items, 1, 24);
    expect(result.products).toHaveLength(24);
    expect(result.products[0]?.id).toBe('p01');
    expect(result).toMatchObject({ page: 1, page_size: 24, total: 28, total_pages: 2 });
  });

  it('returns the remainder on the last page', () => {
    const result = paginate(items, 2, 24);
    expect(ids(result.products)).toEqual(['p25', 'p26', 'p27', 'p28']);
    expect(result).toMatchObject({ page: 2, page_size: 24, total: 28, total_pages: 2 });
  });

  it('returns no products past the last page with the same totals', () => {
    expect(paginate(items, 3, 24)).toEqual({
      products: [],
      page: 3,
      page_size: 24,
      total: 28,
      total_pages: 2,
    });
  });

  it('has 0 pages for 0 items', () => {
    expect(paginate([], 1, 24)).toEqual({ products: [], page: 1, page_size: 24, total: 0, total_pages: 0 });
  });

  it('returns ProductCards, not internal items', () => {
    const [first] = paginate(items, 1, 12).products;
    expect(first).not.toHaveProperty('searchText');
    expect(first).not.toHaveProperty('sortRank');
  });
});
