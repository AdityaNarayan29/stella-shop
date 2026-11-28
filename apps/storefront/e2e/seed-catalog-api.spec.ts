import { expect, test } from '@playwright/test';
import { aeRegionId, storeRequest } from './helpers';

// E3 Mock catalog, checked on the full seed through the running backend (E3 ships no pages). The Jest tests in
// apps/backend/src/scripts/seed-data assert the authored data; this spec guards what the seed actually stores and
// serves: product counts, generated images and product metadata (contracts/seed.md → Full-seed rules, Generated
// images).

interface StoreImage {
  url: string;
}
interface StoreProduct {
  handle: string;
  thumbnail: string | null;
  images: StoreImage[];
  categories: { handle: string }[];
  metadata: { brand?: string; released?: string; specs?: { label: string; value: string }[] } | null;
}
interface StoreCategory {
  handle: string;
  parent_category_id: string | null;
  metadata: { image?: string } | null;
}
interface CatalogPage {
  products: { handle: string }[];
  total: number;
  total_pages: number;
}

async function allProducts(): Promise<StoreProduct[]> {
  const products: StoreProduct[] = [];
  const fields = 'handle,thumbnail,+metadata,*images,*categories';
  for (let offset = 0; ; offset += 100) {
    const page = await storeRequest<{ products: StoreProduct[]; count: number }>(
      `/store/products?limit=100&offset=${offset}&fields=${encodeURIComponent(fields)}`,
    );
    products.push(...page.products);
    if (page.products.length === 0 || products.length >= page.count) return products;
  }
}

async function fetchSvg(url: string): Promise<string> {
  const response = await fetch(url);
  expect(response.status, url).toBe(200);
  expect(response.headers.get('content-type'), url).toContain('image/svg+xml');
  return response.text();
}

test('mobiles-tablets lists exactly 28 products, so page 2 shows results 25-28', async () => {
  const region = await aeRegionId();
  const base = `/store/catalog/products?region_id=${region}&category=mobiles-tablets`;
  const first = await storeRequest<CatalogPage>(base);
  expect(first.total).toBe(28);
  expect(first.total_pages).toBe(2);
  expect(first.products).toHaveLength(24);

  const second = await storeRequest<CatalogPage>(`${base}&page=2`);
  expect(second.products).toHaveLength(4);
  const firstHandles = new Set(first.products.map((p) => p.handle));
  expect(second.products.filter((p) => firstHandles.has(p.handle))).toEqual([]);
});

test('every seeded product has 2-4 images, one leaf category, brand, specs and a unique released date', async () => {
  const products = await allProducts();
  expect(products.length).toBeGreaterThan(10);

  const problems: string[] = [];
  const dates = new Map<string, string>();
  for (const p of products) {
    if (p.images.length < 2 || p.images.length > 4) problems.push(`${p.handle}: ${p.images.length} images`);
    if (!p.thumbnail) problems.push(`${p.handle}: no thumbnail`);
    if (p.categories.length !== 1) problems.push(`${p.handle}: ${p.categories.length} categories`);
    if (!p.metadata?.brand) problems.push(`${p.handle}: no brand`);
    const specs = p.metadata?.specs ?? [];
    if (specs.length < 3 || specs.length > 6) problems.push(`${p.handle}: ${specs.length} specs`);
    const released = p.metadata?.released ?? '';
    if (!(released >= '2026-01-01' && released <= '2026-11-15')) {
      problems.push(`${p.handle}: released "${released}"`);
    }
    const other = dates.get(released);
    if (other) problems.push(`${p.handle}: released ${released} also used by ${other}`);
    dates.set(released, p.handle);
  }
  expect(problems).toEqual([]);
});

test('product images are served as text-free 800x800 SVGs with role="img"', async () => {
  const products = await allProducts();
  // One product per leaf category keeps the request count small while covering every motif that has products.
  const byLeaf = new Map<string, StoreProduct>();
  for (const p of products) {
    const leaf = p.categories[0]?.handle;
    if (leaf && !byLeaf.has(leaf)) byLeaf.set(leaf, p);
  }
  for (const p of byLeaf.values()) {
    for (const image of p.images) {
      const svg = await fetchSvg(image.url);
      expect(svg, image.url).toMatch(/^<svg [^>]*width="800" height="800"/);
      expect(svg, image.url).toContain('role="img"');
      expect(svg, image.url).not.toMatch(/<text[\s>]/);
    }
  }
});

test('every category has a 1200x600 SVG tile in metadata.image', async () => {
  const { product_categories: categories } = await storeRequest<{ product_categories: StoreCategory[] }>(
    '/store/product-categories?limit=100&fields=handle,parent_category_id,metadata',
  );
  expect(categories).toHaveLength(29);
  for (const category of categories) {
    const url = category.metadata?.image;
    expect(url, category.handle).toBeTruthy();
    const svg = await fetchSvg(url as string);
    expect(svg, category.handle).toMatch(/^<svg [^>]*width="1200" height="600"/);
    expect(svg, category.handle).not.toMatch(/<text[\s>]/);
  }
});
