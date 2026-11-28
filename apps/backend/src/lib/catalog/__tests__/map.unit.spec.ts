import { toCatalogItem } from '../map';
import { mapped, source, variant } from './fixtures';

describe('toCatalogItem', () => {
  it('maps a single-variant sale product (Halo Buds Pro case)', () => {
    const { card } = mapped(
      source({
        id: 'prod_halo',
        handle: 'halo-buds-pro',
        title: 'Halo Buds Pro',
        subtitle: 'Noise cancelling earbuds',
        thumbnail: 'https://files.example/halo.svg',
        metadata: { brand: 'Halo', released: '2025-03-01' },
        categories: [{ handle: 'earbuds' }, { handle: 'audio' }],
        variants: [variant('variant_halo', 279.2, 349)],
      }),
      { variant_halo: 5 },
    );
    expect(card).toEqual({
      id: 'prod_halo',
      handle: 'halo-buds-pro',
      title: 'Halo Buds Pro',
      subtitle: 'Noise cancelling earbuds',
      brand: 'Halo',
      thumbnail: 'https://files.example/halo.svg',
      price: { amount: 279.2, currency_code: 'aed' },
      original_price: { amount: 349, currency_code: 'aed' },
      on_sale: true,
      discount_percent: 20,
      in_stock: true,
      variant_count: 1,
      default_variant_id: 'variant_halo',
      category_handle: 'earbuds',
      released: '2025-03-01',
    });
  });

  it('maps a multi-variant product without a sale to its lowest price', () => {
    const { card } = mapped(
      source({
        id: 'prod_phone',
        variants: [variant('v1', 1899), variant('v2', 1899), variant('v3', 2199), variant('v4', 2199)],
      }),
      { v1: 1, v2: 1, v3: 1, v4: 1 },
    );
    expect(card.price).toEqual({ amount: 1899, currency_code: 'aed' });
    expect(card.on_sale).toBe(false);
    expect(card.original_price).toBeNull();
    expect(card.discount_percent).toBeNull();
    expect(card.default_variant_id).toBeNull();
    expect(card.variant_count).toBe(4);
  });

  it('lets the variant that sets the lowest price decide the sale', () => {
    const notOnSale = mapped(
      source({ id: 'p', variants: [variant('a', 300, 400), variant('b', 250, 250)] }),
    ).card;
    expect(notOnSale.price.amount).toBe(250);
    expect(notOnSale.on_sale).toBe(false);

    const tieFirstWins = mapped(
      source({ id: 'p', variants: [variant('a', 250, 300), variant('b', 250, 250)] }),
    ).card;
    expect(tieFirstWins.on_sale).toBe(true);
    expect(tieFirstWins.original_price).toEqual({ amount: 300, currency_code: 'aed' });
    expect(tieFirstWins.discount_percent).toBe(17);
  });

  it('is not on sale when original_amount is null', () => {
    const { card } = mapped(source({ id: 'p', variants: [variant('a', 100, null)] }));
    expect(card.on_sale).toBe(false);
    expect(card.original_price).toBeNull();
  });

  it('ignores variants without a calculated price', () => {
    const { card } = mapped(
      source({
        id: 'p',
        variants: [
          { id: 'none', manage_inventory: false, calculated_price: null },
          variant('nullamount', null, 50),
          variant('priced', 500),
        ],
      }),
    );
    expect(card.price.amount).toBe(500);
    expect(card.variant_count).toBe(3);
  });

  it('returns null when no variant is priced', () => {
    expect(
      toCatalogItem(
        source({
          id: 'p',
          variants: [{ id: 'a', manage_inventory: false, calculated_price: null }, variant('b', null)],
        }),
        {},
      ),
    ).toBeNull();
    expect(toCatalogItem(source({ id: 'p', variants: [] }), {})).toBeNull();
  });

  describe('in_stock', () => {
    it('is false when every managed variant has availability 0', () => {
      const src = source({ id: 'fan', variants: [variant('a', 10), variant('b', 10)] });
      expect(mapped(src, { a: 0, b: 0 }).card.in_stock).toBe(false);
    });

    it('is true when one variant is unmanaged', () => {
      const src = source({ id: 'fan', variants: [variant('a', 10), variant('b', 10, 10, false)] });
      expect(mapped(src, { a: 0, b: 0 }).card.in_stock).toBe(true);
    });

    it('counts a variant missing from the availability map as 0', () => {
      const src = source({ id: 'fan', variants: [variant('a', 10), variant('b', 10)] });
      expect(mapped(src, {}).card.in_stock).toBe(false);
      expect(mapped(src, { b: 2 }).card.in_stock).toBe(true);
    });
  });

  it('defaults brand, released and category_handle', () => {
    const { card } = mapped(source({ id: 'p', metadata: { brand: 42, released: null } }));
    expect(card.brand).toBe('');
    expect(card.released).toBe('');
    expect(card.category_handle).toBeNull();
  });

  it.each([
    [{ sort_rank: 3 }, 3],
    [{ sort_rank: '7' }, 7],
    [{ sort_rank: 'abc' }, Number.POSITIVE_INFINITY],
    [{ sort_rank: '' }, Number.POSITIVE_INFINITY],
    [{ sort_rank: Number.NaN }, Number.POSITIVE_INFINITY],
    [{}, Number.POSITIVE_INFINITY],
    [null, Number.POSITIVE_INFINITY],
  ])('reads sortRank from metadata %p', (metadata, expected) => {
    expect(mapped(source({ id: 'p', metadata })).sortRank).toBe(expected);
  });

  it('builds lower-cased searchText from title, subtitle, description and brand', () => {
    const item = mapped(
      source({
        id: 'p',
        title: 'Alpha',
        subtitle: 'Beta',
        description: 'Gamma',
        metadata: { brand: 'Delta' },
      }),
    );
    for (const part of ['alpha', 'beta', 'gamma', 'delta']) expect(item.searchText).toContain(part);
    expect(item.searchText).toBe(item.searchText.toLowerCase());
  });
});
