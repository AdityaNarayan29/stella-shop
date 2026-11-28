import { sortItems } from '../sort';
import { ids, item } from './fixtures';

const money = (amount: number) => ({ amount, currency_code: 'aed' as const });

// Fixed set with deliberate ties on every key.
const items = [
  item({ id: 'p05', title: 'banana', price: money(200), released: '2025-01-01' }),
  item({ id: 'p01', title: 'Cherry', price: money(100), released: '2025-06-01' }, 2),
  item({ id: 'p03', title: 'apple', price: money(200), released: '2025-06-01' }, 1),
  item({ id: 'p02', title: 'Apple', price: money(100), released: '2025-06-01' }, 2),
  item({ id: 'p04', title: 'Banana', price: money(300), released: '' }, 2),
  item({ id: 'p06', title: 'date', price: money(200), released: '2025-06-01' }),
];

describe('sortItems', () => {
  it('featured: sort_rank asc, then released desc, then id; no sort_rank last', () => {
    expect(ids(sortItems(items, 'featured'))).toEqual(['p03', 'p01', 'p02', 'p04', 'p06', 'p05']);
  });

  it('newest: released desc, then id; missing released last', () => {
    expect(ids(sortItems(items, 'newest'))).toEqual(['p01', 'p02', 'p03', 'p06', 'p05', 'p04']);
  });

  it('price_asc: price asc, then title (case-insensitive), then id', () => {
    expect(ids(sortItems(items, 'price_asc'))).toEqual(['p02', 'p01', 'p03', 'p05', 'p06', 'p04']);
  });

  it('price_desc: price desc, then title asc, then id', () => {
    expect(ids(sortItems(items, 'price_desc'))).toEqual(['p04', 'p03', 'p05', 'p06', 'p02', 'p01']);
  });

  it('name_asc: title (en, case-insensitive), then id', () => {
    expect(ids(sortItems(items, 'name_asc'))).toEqual(['p02', 'p03', 'p04', 'p05', 'p01', 'p06']);
  });

  it('does not mutate the input', () => {
    const before = ids(items);
    sortItems(items, 'name_asc');
    expect(ids(items)).toEqual(before);
  });
});
