import { describe, expect, it } from 'vitest';
import customerFixture from './__fixtures__/store-customer-me.json';
import categoriesFixture from './__fixtures__/store-product-categories.json';
import regionsFixture from './__fixtures__/store-regions.json';
import { findCategory, toCategoryTree } from './category';
import { toCustomerView } from './customer';
import { toUaeRegion } from './region';

describe('toUaeRegion', () => {
  it('maps the UAE region', () => {
    expect(toUaeRegion(regionsFixture.regions)).toEqual({
      id: 'reg_01JD7X1Q8M7Q3VQ0Z4E2H5K9AB',
      name: 'United Arab Emirates',
      currency_code: 'aed',
      country_codes: ['ae'],
      tax_inclusive: true,
    });
  });

  it('returns null when no AED region covers "ae"', () => {
    expect(toUaeRegion([])).toBeNull();
    expect(
      toUaeRegion([{ id: 'reg_eu', name: 'Europe', currency_code: 'eur', countries: [{ iso_2: 'de' }] }]),
    ).toBeNull();
  });
});

describe('toCategoryTree', () => {
  const tree = toCategoryTree(categoriesFixture.product_categories);

  it('keeps only top-level categories at the root, ordered by rank', () => {
    expect(tree.map((node) => node.handle)).toEqual(['mobiles-tablets', 'electronics']);
  });

  it('orders children by rank and sets parent_handle', () => {
    expect(tree[0]?.children.map((node) => node.handle)).toEqual(['smartphones', 'tablets']);
    expect(tree[1]?.children.map((node) => [node.handle, node.parent_handle])).toEqual([
      ['audio', 'electronics'],
      ['wearables', 'electronics'],
    ]);
  });

  it('maps fields: image from metadata, empty description to null', () => {
    expect(tree[1]).toMatchObject({
      id: 'pcat_electronics',
      name: 'Electronics & Audio',
      description: null,
      image: 'http://localhost:9000/static/category-electronics.svg',
      rank: 1,
      parent_handle: null,
    });
    expect(tree[0]?.children[1]).toEqual({
      id: 'pcat_tablets',
      handle: 'tablets',
      name: 'Tablets',
      description: null,
      image: null,
      rank: 1,
      parent_handle: 'mobiles-tablets',
      children: [],
    });
  });

  it('finds top-level and child categories by handle, null for unknown', () => {
    expect(findCategory(tree, 'electronics')?.children).toHaveLength(2);
    expect(findCategory(tree, 'wearables')?.description).toBe('Watches and fitness bands.');
    expect(findCategory(tree, 'no-such-category')).toBeNull();
  });
});

describe('toCustomerView', () => {
  it('maps the customer', () => {
    expect(toCustomerView(customerFixture.customer)).toEqual({
      id: 'cus_01JD7X4N2B6V8R0Y3T5W7Q9ZCD',
      email: 'layla@stella.test',
      first_name: 'Layla',
      last_name: 'Haddad',
      phone: '+971501234567',
    });
  });

  it('turns missing names into "" and an empty phone into null', () => {
    expect(toCustomerView({ id: 'cus_1', email: 'a@b.test', first_name: null, phone: '' })).toEqual({
      id: 'cus_1',
      email: 'a@b.test',
      first_name: '',
      last_name: '',
      phone: null,
    });
  });
});
