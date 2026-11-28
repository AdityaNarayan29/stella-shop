import { describe, expect, it } from 'vitest';
import { aurora, haloBudsPro, variantTitled, zephyrDeskFan } from './__fixtures__/product-detail';
import {
  findVariant,
  imageIndexFor,
  pickValue,
  resolveInitialVariant,
  selectionOf,
  valueAvailable,
} from './variant-selection';

const sand128 = variantTitled(aurora, '128 GB / Sand');
const midnight128 = variantTitled(aurora, '128 GB / Midnight');

describe('selectionOf / findVariant', () => {
  it('round-trips a variant through its selection', () => {
    expect(selectionOf(sand128)).toEqual({ Storage: '128 GB', Colour: 'Sand' });
    expect(findVariant(aurora, selectionOf(sand128))).toBe(sand128);
  });

  it('returns null when no variant matches every option', () => {
    expect(findVariant(aurora, { Storage: '512 GB', Colour: 'Sand' })).toBeNull();
    expect(findVariant(aurora, { Storage: '128 GB' })).toBeNull();
  });
});

describe('resolveInitialVariant', () => {
  it('preselects a valid ?variant id', () => {
    expect(resolveInitialVariant(aurora, 'variant_aurora_256_midnight').title).toBe('256 GB / Midnight');
  });

  it('falls back to default_variant_id for unknown or foreign ids', () => {
    expect(resolveInitialVariant(aurora, 'variant_nope').id).toBe(aurora.default_variant_id);
    expect(resolveInitialVariant(aurora, 'variant_halo').id).toBe(aurora.default_variant_id);
    expect(resolveInitialVariant(aurora).id).toBe(aurora.default_variant_id);
    expect(resolveInitialVariant(zephyrDeskFan, '').id).toBe('variant_zephyr_white');
  });
});

describe('valueAvailable', () => {
  it('marks 256 GB unavailable while Sand is selected and available with Midnight', () => {
    expect(valueAvailable(aurora, sand128, 'Storage', '256 GB')).toBe(false);
    expect(valueAvailable(aurora, sand128, 'Storage', '128 GB')).toBe(true);
    expect(valueAvailable(aurora, midnight128, 'Storage', '256 GB')).toBe(true);
  });

  it('is false for values with no variant', () => {
    expect(valueAvailable(aurora, sand128, 'Storage', '1 TB')).toBe(false);
  });
});

describe('pickValue', () => {
  it('returns the exact combination even when it is out of stock', () => {
    const picked = pickValue(aurora, sand128, 'Storage', '256 GB');
    expect(picked.title).toBe('256 GB / Sand');
    expect(picked.in_stock).toBe(false);
  });

  it('falls back to the first in-stock variant with the value when the combination does not exist', () => {
    const partial = { ...aurora, variants: aurora.variants.filter((v) => v.title !== '256 GB / Sand') };
    expect(pickValue(partial, sand128, 'Storage', '256 GB').title).toBe('256 GB / Midnight');
    const midnight256 = variantTitled(aurora, '256 GB / Midnight');
    const oosFirst = {
      ...aurora,
      variants: [
        ...partial.variants.map((v) => (v === midnight256 ? { ...v, in_stock: false, max_quantity: 0 } : v)),
        {
          ...midnight256,
          id: 'variant_aurora_256_blue',
          title: '256 GB / Blue',
          options: { Storage: '256 GB', Colour: 'Blue' },
        },
      ],
    };
    expect(pickValue(oosFirst, sand128, 'Storage', '256 GB').title).toBe('256 GB / Blue');
  });

  it('returns current when no variant has the value', () => {
    expect(pickValue(aurora, sand128, 'Storage', '1 TB')).toBe(sand128);
  });
});

describe('imageIndexFor', () => {
  it('maps the Colour value to its image', () => {
    expect(imageIndexFor(aurora, sand128)).toBe(1);
    expect(imageIndexFor(aurora, midnight128)).toBe(0);
  });

  it('is 0 without a Colour option or a matching image', () => {
    expect(imageIndexFor(haloBudsPro, variantTitled(haloBudsPro, 'Default'))).toBe(0);
    const oneImage = { ...aurora, images: aurora.images.slice(0, 1) };
    expect(imageIndexFor(oneImage, sand128)).toBe(0);
  });
});
