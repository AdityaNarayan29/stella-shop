import { describe, expect, it } from 'vitest';
import {
  aurora,
  haloBudsPro,
  variantTitled,
  zephyrDeskFan,
} from '@/components/product/__fixtures__/product-detail';
import { productJsonLd, serializeJsonLd } from './json-ld';

describe('productJsonLd', () => {
  it('prices halo-buds-pro at its sale price in AED, in stock', () => {
    const variant = variantTitled(haloBudsPro, 'Default');
    const data = productJsonLd(haloBudsPro, variant);

    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('Product');
    expect(data.name).toBe('Halo Buds Pro');
    expect(data.brand).toEqual({ '@type': 'Brand', name: 'Halo Audio' });
    expect(data.image).toEqual(haloBudsPro.images.map((image) => image.url));
    expect(data.description).toBe(haloBudsPro.description);
    expect(data.offers).toEqual({
      '@type': 'Offer',
      priceCurrency: 'AED',
      price: 279.2,
      availability: 'https://schema.org/InStock',
      url: '/p/halo-buds-pro?variant=variant_halo',
    });
  });

  it('marks zephyr-desk-fan out of stock', () => {
    const data = productJsonLd(zephyrDeskFan, variantTitled(zephyrDeskFan, 'White'));
    expect(data.offers.availability).toBe('https://schema.org/OutOfStock');
    expect(data.offers.price).toBe(149);
  });

  it('prices the given variant, not the lowest price', () => {
    const data = productJsonLd(aurora, variantTitled(aurora, '256 GB / Midnight'));
    expect(data.offers.price).toBe(2199);
    expect(data.offers.availability).toBe('https://schema.org/InStock');
  });

  it('makes the offer URL absolute when given an origin', () => {
    const data = productJsonLd(haloBudsPro, variantTitled(haloBudsPro, 'Default'), 'https://shop.test');
    expect(data.offers.url).toBe('https://shop.test/p/halo-buds-pro?variant=variant_halo');
  });

  it('includes the SKU only when the variant has one', () => {
    const variant = { ...variantTitled(haloBudsPro, 'Default'), sku: 'HALO-PRO' };
    expect(productJsonLd(haloBudsPro, variant).sku).toBe('HALO-PRO');
    expect(productJsonLd(haloBudsPro, variantTitled(haloBudsPro, 'Default'))).not.toHaveProperty('sku');
  });
});

describe('serializeJsonLd', () => {
  it('escapes < so the JSON cannot close the script tag', () => {
    const product = { ...haloBudsPro, description: 'Bad </script><script>alert(1)</script>' };
    const json = serializeJsonLd(productJsonLd(product, variantTitled(product, 'Default')));

    expect(json).not.toContain('<');
    expect(json).toContain('\\u003c/script>');
    expect(JSON.parse(json).description).toBe(product.description);
  });
});
