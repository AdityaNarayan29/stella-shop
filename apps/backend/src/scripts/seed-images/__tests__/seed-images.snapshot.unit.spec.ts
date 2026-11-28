import { CATEGORIES, FIXTURES, leafCategory } from '../../seed-data';
import type { SeedProduct } from '../../seed-data/types';
import {
  CATEGORY_IMAGE_SIZE,
  categorySvg,
  colourHex,
  imageVersion,
  PRODUCT_IMAGE_SIZE,
  productImageTints,
  productSvg,
} from '../index';
import { allElements, parseXml } from './xml';

/**
 * Locks the generator output (contracts/seed.md → Generated images) for three fixtures. A snapshot diff means
 * the images changed: bump SEED_COMMERCE.image_generator_version and update the snapshots in the same PR.
 */
const SNAPSHOT_HANDLES = ['aurora-x5-smartphone', 'oud-noir-eau-de-parfum', 'marina-yoga-mat'] as const;
const SNAPSHOT_CATEGORY = 'mobiles-tablets';

function fixture(handle: string): SeedProduct {
  const product = FIXTURES.find((p) => p.handle === handle);
  if (!product) throw new Error(`missing fixture ${handle}`);
  return product;
}

/** Every image of a product, rendered the way the seed does: leaf category → tints → productSvg. */
function renderProduct(product: SeedProduct) {
  const leaf = leafCategory(product.category);
  const palette = leaf.parent.palette;
  const tints = productImageTints(product, palette);
  const images = tints.map((tint, index) =>
    productSvg({ handle: product.handle, categoryPalette: palette, motif: leaf.motif, tint, index }),
  );
  const version = imageVersion({
    handle: product.handle,
    palette,
    motif: leaf.motif,
    tints,
    count: product.image_count,
  });
  return { leaf, palette, tints, images, version };
}

function renderCategory() {
  const category = CATEGORIES.find((c) => c.handle === SNAPSHOT_CATEGORY);
  if (!category) throw new Error(`missing category ${SNAPSHOT_CATEGORY}`);
  return categorySvg({
    handle: category.handle,
    palette: category.palette,
    motifs: category.children.map((c) => c.motif),
  });
}

/** The motif group's fill: the first element inside the placed <g> with a fill other than the ink shading. */
function motifTint(svg: string): string | undefined {
  const group = allElements(parseXml(svg)).find((e) => e.name === 'g');
  if (!group) throw new Error('no motif group');
  const filled = allElements(group).find(
    (e) => e.attributes.fill?.startsWith('#') && !e.attributes['fill-opacity'],
  );
  return filled?.attributes.fill;
}

describe.each(SNAPSHOT_HANDLES)('product images snapshot: %s', (handle) => {
  const product = fixture(handle);

  it('renders the same images and image_version as the committed snapshot', () => {
    const { images, version } = renderProduct(product);
    expect(images).toHaveLength(product.image_count);
    images.forEach((svg, index) => {
      expect(svg).toMatchSnapshot(`image ${index + 1}`);
    });
    expect(version).toMatchSnapshot('image_version');
  });

  it('is deterministic across renders', () => {
    expect(renderProduct(product)).toEqual(renderProduct(product));
  });
});

describe('category tile snapshot', () => {
  it(`renders ${SNAPSHOT_CATEGORY} as the committed snapshot`, () => {
    const svg = renderCategory();
    expect(svg).toBe(renderCategory());
    expect(svg).toMatchSnapshot();
  });
});

describe('snapshot design rules', () => {
  it('tints aurora image n with the n-th Colour value, cycling, and oud images with the palette accent', () => {
    const aurora = renderProduct(fixture('aurora-x5-smartphone'));
    const auroraColours = ['Midnight', 'Sand', 'Midnight', 'Sand'].map(colourHex);
    expect(aurora.tints).toEqual(auroraColours);
    expect(aurora.images.map(motifTint)).toEqual(auroraColours);

    const oud = renderProduct(fixture('oud-noir-eau-de-parfum'));
    const beauty = CATEGORIES.find((c) => c.handle === 'beauty-fragrance');
    if (!beauty) throw new Error('missing category beauty-fragrance');
    expect(oud.leaf.parent.handle).toBe('beauty-fragrance');
    expect(oud.tints).toEqual([beauty.palette.accent, beauty.palette.accent, beauty.palette.accent]);
    expect(oud.images.map(motifTint)).toEqual(oud.tints);

    const mat = renderProduct(fixture('marina-yoga-mat'));
    expect(mat.images.map(motifTint)).toEqual(['Sea Blue', 'Sand', 'Charcoal'].map(colourHex));
  });

  it('gives every snapshot image the contract size, role="img" and no <text>', () => {
    const products = SNAPSHOT_HANDLES.flatMap((handle) => renderProduct(fixture(handle)).images);
    const tiles = [renderCategory()];
    const cases = [
      ...products.map((svg) => ({ svg, size: PRODUCT_IMAGE_SIZE })),
      ...tiles.map((svg) => ({ svg, size: CATEGORY_IMAGE_SIZE })),
    ];
    expect(PRODUCT_IMAGE_SIZE).toEqual({ width: 800, height: 800 });
    expect(CATEGORY_IMAGE_SIZE).toEqual({ width: 1200, height: 600 });
    expect(products).toHaveLength(10);
    for (const { svg, size } of cases) {
      const root = parseXml(svg);
      expect(root.name).toBe('svg');
      expect(root.attributes.width).toBe(String(size.width));
      expect(root.attributes.height).toBe(String(size.height));
      expect(root.attributes.viewBox).toBe(`0 0 ${size.width} ${size.height}`);
      expect(root.attributes.role).toBe('img');
      expect(allElements(root).some((e) => e.name === 'text')).toBe(false);
      expect(svg).not.toMatch(/<text/);
    }
  });
});
