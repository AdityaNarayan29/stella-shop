import { expect, test } from '@playwright/test';
import { storeRequest } from '../helpers';

// The seed uploads images from apps/backend; the backend under test must serve them from the same directory.
test('a seeded product image URL is served as SVG', async ({ request }) => {
  const query = new URLSearchParams({ handle: 'aurora-x5-smartphone', fields: 'id,thumbnail,*images' });
  const { products } = await storeRequest<{
    products: Array<{ thumbnail: string | null; images: Array<{ url: string }> }>;
  }>(`/store/products?${query}`);

  const product = products[0];
  expect(product?.thumbnail).toMatch(/\.svg$/);
  expect(product?.images.length).toBeGreaterThan(0);

  for (const url of [product?.thumbnail ?? '', product?.images[0]?.url ?? '']) {
    const response = await request.get(url);
    expect(response.status(), url).toBe(200);
    expect(response.headers()['content-type']).toContain('image/svg+xml');
    expect(await response.text()).toContain('<svg');
  }
});
