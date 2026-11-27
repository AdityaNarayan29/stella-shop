import { CATEGORIES, FIXTURES, leafCategory } from '../../seed-data';
import {
  CATEGORY_IMAGE_SIZE,
  categorySvg,
  colourHex,
  GENERATOR_VERSION,
  gradientAngle,
  imageVersion,
  MOTIF_NAMES,
  PRODUCT_IMAGE_SIZE,
  type ProductSvgInput,
  productImageTints,
  productSvg,
} from '../index';
import { allElements, parseXml } from './xml';

const palette = { from: '#1f3b5c', to: '#5b8db8', accent: '#f2c14e' };
const base: ProductSvgInput = {
  handle: 'halo-buds-pro',
  categoryPalette: palette,
  motif: 'headphones',
  tint: '#ef8354',
  index: 0,
};

function gradientOf(svg: string) {
  const gradient = allElements(parseXml(svg)).find((e) => e.name === 'linearGradient');
  if (!gradient) throw new Error('no gradient');
  const { x1, y1, x2, y2 } = gradient.attributes;
  return { x1, y1, x2, y2 };
}

describe('productSvg', () => {
  it('is deterministic: the same input gives an identical string', () => {
    expect(productSvg({ ...base })).toBe(productSvg({ ...base }));
    expect(productSvg({ ...base, index: 2 })).toBe(productSvg({ ...base, index: 2 }));
  });

  it.each(MOTIF_NAMES)('parses as XML at 800×800 with role="img" and no <text> (%s)', (motif) => {
    for (const index of [0, 1, 2, 3]) {
      const svg = productSvg({ ...base, motif, index });
      const root = parseXml(svg);
      expect(root.name).toBe('svg');
      expect(root.attributes.width).toBe(String(PRODUCT_IMAGE_SIZE.width));
      expect(root.attributes.height).toBe(String(PRODUCT_IMAGE_SIZE.height));
      expect(root.attributes.role).toBe('img');
      expect(root.attributes.xmlns).toBe('http://www.w3.org/2000/svg');
      expect(allElements(root).some((e) => e.name === 'text')).toBe(false);
      expect(svg).not.toMatch(/<text/);
    }
  });

  it('gives different handles different gradients', () => {
    const gradients = FIXTURES.map((p) =>
      JSON.stringify(gradientOf(productSvg({ ...base, handle: p.handle }))),
    );
    expect(new Set(gradients).size).toBe(FIXTURES.length);
    expect(new Set(FIXTURES.map((p) => gradientAngle(p.handle))).size).toBe(FIXTURES.length);
  });

  it('keeps the gradient per handle but varies the motif placement for images 2–4', () => {
    const images = [0, 1, 2, 3].map((index) => productSvg({ ...base, index }));
    expect(new Set(images.map((svg) => JSON.stringify(gradientOf(svg)))).size).toBe(1);
    const transforms = images.map(
      (svg) => allElements(parseXml(svg)).find((e) => e.name === 'g')?.attributes.transform,
    );
    expect(new Set(transforms).size).toBe(4);
  });

  it('uses the tint for the motif', () => {
    expect(productSvg(base)).toContain('fill="#ef8354"');
    expect(productSvg({ ...base, tint: '#123456' })).toContain('fill="#123456"');
  });

  it('rejects colours that are not #rrggbb', () => {
    expect(() => productSvg({ ...base, tint: 'red"/><script>' })).toThrow('tint');
    expect(() => productSvg({ ...base, categoryPalette: { ...palette, from: 'blue' } })).toThrow(
      'palette.from',
    );
  });
});

describe('productImageTints', () => {
  it('uses the n-th colour option per image, cycling', () => {
    const mat = FIXTURES.find((p) => p.handle === 'marina-yoga-mat');
    if (!mat) throw new Error('missing fixture');
    expect(productImageTints({ ...mat, image_count: 4 }, palette)).toEqual([
      colourHex('Sea Blue'),
      colourHex('Sand'),
      colourHex('Charcoal'),
      colourHex('Sea Blue'),
    ]);
  });

  it('uses the palette accent without a Colour option', () => {
    expect(productImageTints({ options: [], image_count: 2 }, palette)).toEqual(['#f2c14e', '#f2c14e']);
  });

  it('derives a stable #rrggbb for unknown colour names', () => {
    expect(colourHex('Saffron')).toMatch(/^#[0-9a-f]{6}$/);
    expect(colourHex('Saffron')).toBe(colourHex('Saffron'));
  });

  it('renders every fixture image', () => {
    for (const p of FIXTURES) {
      const leaf = leafCategory(p.category);
      productImageTints(p, leaf.parent.palette).forEach((tint, index) => {
        parseXml(
          productSvg({
            handle: p.handle,
            categoryPalette: leaf.parent.palette,
            motif: leaf.motif,
            tint,
            index,
          }),
        );
      });
    }
  });
});

describe('categorySvg', () => {
  it.each(CATEGORIES.map((c) => [c.handle, c] as const))('parses at 1200×600 for %s', (_, category) => {
    const input = {
      handle: category.handle,
      palette: category.palette,
      motifs: category.children.map((c) => c.motif),
    };
    const svg = categorySvg(input);
    expect(categorySvg(input)).toBe(svg);
    const root = parseXml(svg);
    expect(root.attributes.width).toBe(String(CATEGORY_IMAGE_SIZE.width));
    expect(root.attributes.height).toBe(String(CATEGORY_IMAGE_SIZE.height));
    expect(root.attributes.role).toBe('img');
    expect(allElements(root).some((e) => e.name === 'text')).toBe(false);
  });

  it('draws a single leaf motif and requires at least one', () => {
    const svg = categorySvg({ handle: 'audio', palette, motifs: ['headphones'] });
    expect(allElements(parseXml(svg)).filter((e) => e.name === 'g')).toHaveLength(1);
    expect(() => categorySvg({ handle: 'x', palette, motifs: [] })).toThrow('at least one motif');
  });
});

describe('imageVersion', () => {
  const inputs = { handle: 'halo-buds-pro', palette, motif: 'headphones', tints: ['#f2c14e'], count: 3 };

  it('is stable for equal inputs, regardless of key order', () => {
    expect(imageVersion(inputs)).toBe(imageVersion({ ...inputs }));
    expect(
      imageVersion({ count: 3, tints: ['#f2c14e'], motif: 'headphones', palette, handle: 'halo-buds-pro' }),
    ).toBe(imageVersion(inputs));
  });

  it('defaults to GENERATOR_VERSION from the contract', () => {
    expect(GENERATOR_VERSION).toBe(1);
    expect(imageVersion(inputs)).toBe(imageVersion(inputs, GENERATOR_VERSION));
  });

  it('changes when any input or the generator version changes', () => {
    const v = imageVersion(inputs);
    const variations = [
      { ...inputs, handle: 'halo-buds' },
      { ...inputs, palette: { ...palette, to: '#000000' } },
      { ...inputs, motif: 'speaker' },
      { ...inputs, tints: ['#f2c14f'] },
      { ...inputs, count: 4 },
    ];
    for (const changed of variations) {
      expect(imageVersion(changed)).not.toBe(v);
    }
    expect(imageVersion(inputs, GENERATOR_VERSION + 1)).not.toBe(v);
  });
});
