import { matrixVariants } from '../helpers';

describe('matrixVariants', () => {
  const input = {
    skuPrefix: 'MT-NOVA',
    options: [
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Midnight', 'Sea Blue', 'Sand'] },
    ],
    price: (values: Record<string, string>) => (values.Storage === '256 GB' ? 2199 : 1899),
    stock: (_values: Record<string, string>, index: number) => (index === 5 ? 0 : 10 + index),
  };

  it('builds the cartesian product with the first option varying slowest', () => {
    const variants = matrixVariants(input);
    expect(variants.map((v) => v.options)).toEqual([
      { Storage: '128 GB', Colour: 'Midnight' },
      { Storage: '128 GB', Colour: 'Sea Blue' },
      { Storage: '128 GB', Colour: 'Sand' },
      { Storage: '256 GB', Colour: 'Midnight' },
      { Storage: '256 GB', Colour: 'Sea Blue' },
      { Storage: '256 GB', Colour: 'Sand' },
    ]);
    expect(variants.map((v) => v.sku)).toEqual([
      'MT-NOVA-128GB-MIDNIGHT',
      'MT-NOVA-128GB-SEABLUE',
      'MT-NOVA-128GB-SAND',
      'MT-NOVA-256GB-MIDNIGHT',
      'MT-NOVA-256GB-SEABLUE',
      'MT-NOVA-256GB-SAND',
    ]);
    expect(variants.map((v) => v.price)).toEqual([1899, 1899, 1899, 2199, 2199, 2199]);
    expect(variants.map((v) => v.stock)).toEqual([10, 11, 12, 13, 14, 0]);
  });

  it('is deterministic and gives unique SKUs', () => {
    const first = matrixVariants(input);
    expect(matrixVariants(input)).toEqual(first);
    expect(new Set(first.map((v) => v.sku)).size).toBe(first.length);
  });

  it('accepts constant price and stock and custom codes', () => {
    const variants = matrixVariants({
      skuPrefix: 'BF-MUSK',
      options: [{ title: 'Volume', values: ['50 ml', '100 ml'], codes: ['50', '100'] }],
      price: 245,
      stock: 7,
    });
    expect(variants).toEqual([
      { options: { Volume: '50 ml' }, sku: 'BF-MUSK-50', price: 245, stock: 7 },
      { options: { Volume: '100 ml' }, sku: 'BF-MUSK-100', price: 245, stock: 7 },
    ]);
  });

  it('builds one variant with options {} when there are no options', () => {
    expect(matrixVariants({ skuPrefix: 'GR-DATES', options: [], price: 24.5, stock: 60 })).toEqual([
      { options: {}, sku: 'GR-DATES', price: 24.5, stock: 60 },
    ]);
  });

  it('throws on SKU collisions and mismatched codes', () => {
    expect(() =>
      matrixVariants({
        skuPrefix: 'HK-JUG',
        options: [{ title: 'Volume', values: ['1.5 L', '15 L'] }],
        price: 99,
        stock: 5,
      }),
    ).toThrow('duplicate SKUs');
    expect(() =>
      matrixVariants({
        skuPrefix: 'HK-JUG',
        options: [{ title: 'Volume', values: ['1 L', '2 L'], codes: ['1'] }],
        price: 99,
        stock: 5,
      }),
    ).toThrow('codes differ');
  });
});
