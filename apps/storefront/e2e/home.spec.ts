import { expect, type Page, test } from '@playwright/test';
import { checkA11y } from './helpers/a11y';

// PRD F1 (Browse from home) on the full seed. Read-only: no fixtures are changed.

/** Top-level categories in contracts/seed.md rank order. */
const SEED_CATEGORIES = [
  { handle: 'mobiles-tablets', name: 'Mobiles & Tablets' },
  { handle: 'electronics', name: 'Electronics & Audio' },
  { handle: 'home-kitchen', name: 'Home & Kitchen' },
  { handle: 'beauty-fragrance', name: 'Beauty & Fragrance' },
  { handle: 'fashion', name: 'Fashion' },
  { handle: 'kids-toys', name: 'Kids & Toys' },
  { handle: 'sports-fitness', name: 'Sports & Fitness' },
  { handle: 'grocery', name: 'Grocery & Pantry' },
];

const ROWS = [
  { title: 'Featured', viewAll: '/search?collection=featured' },
  { title: 'New arrivals', viewAll: '/search?collection=new-arrivals' },
  { title: 'On sale', viewAll: '/search?on_sale=1' },
];

const HERO_CTA = 'Shop the featured range';

async function expectHomeContent(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('link', { name: HERO_CTA })).toHaveAttribute(
    'href',
    '/search?collection=featured',
  );

  const tiles = page.getByRole('navigation', { name: 'Shop by category' }).getByRole('link');
  await expect(tiles).toHaveCount(SEED_CATEGORIES.length);
  for (const [index, category] of SEED_CATEGORIES.entries()) {
    const tile = tiles.nth(index);
    await expect(tile).toHaveText(category.name);
    await expect(tile).toHaveAttribute('href', `/c/${category.handle}`);
  }

  for (const row of ROWS) {
    const region = page.getByRole('region', { name: row.title, exact: true });
    await expect(region).toBeVisible();
    await expect(region.getByRole('link', { name: `View all ${row.title}` })).toHaveAttribute(
      'href',
      row.viewAll,
    );
    const cards = region.getByRole('listitem');
    const count = await cards.count();
    expect(count, `${row.title} card count`).toBeGreaterThanOrEqual(1);
    expect(count, `${row.title} card count`).toBeLessThanOrEqual(8);
  }
}

test('home shows the hero, 8 category tiles in seed order and three product rows', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Home | Stella Shop');

  await expectHomeContent(page);

  const cta = page.getByRole('link', { name: HERO_CTA });
  await expect(cta).toHaveClass(/\bhs-btn--primary\b/);
  await expect(cta.locator('button')).toHaveCount(0);

  await checkA11y(page);
});

test('every On sale card shows a struck-through original price', async ({ page }) => {
  await page.goto('/');

  const cards = page.getByRole('region', { name: 'On sale', exact: true }).getByRole('listitem');
  const count = await cards.count();
  expect(count).toBeGreaterThanOrEqual(1);
  for (let index = 0; index < count; index += 1) {
    const original = cards.nth(index).locator('.line-through');
    await expect(original).toHaveCount(1);
    await expect(original).toHaveCSS('text-decoration-line', 'line-through');
    await expect(original).toHaveText(/\d/);
  }
});

test('at 375 px there is no horizontal scroll and the tiles are 2 per row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  const tiles = page.getByRole('navigation', { name: 'Shop by category' }).getByRole('link');
  await expect(tiles).toHaveCount(8);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

  const boxes = await Promise.all([0, 1, 2].map((index) => tiles.nth(index).boundingBox()));
  const [first, second, third] = boxes;
  if (!first || !second || !third) throw new Error('category tiles have no layout box');
  expect(Math.abs(first.y - second.y)).toBeLessThan(1);
  expect(third.y).toBeGreaterThanOrEqual(first.y + first.height);
});

test('without JavaScript the server render has every row, tile and link', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await expectHomeContent(page);
  } finally {
    await context.close();
  }
});

test('a category tile opens its category URL', async ({ page }) => {
  await page.goto('/');

  await page
    .getByRole('navigation', { name: 'Shop by category' })
    .getByRole('link', { name: 'Fashion' })
    .click();
  await expect(page).toHaveURL(/\/c\/fashion$/);
});
