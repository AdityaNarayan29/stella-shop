import { expect, type Locator, type Page, test } from '@playwright/test';
import { HEADER_TEST_IDS } from '@stella-shop/contracts';
import { checkA11y, findVariant } from './helpers';

// PRD F4 (product detail) and the E5 add-to-bag criteria on the full seed. Not mutating: adding to a bag reserves no
// stock and changes no price, and each test runs in Playwright's fresh browser context, so every test has its own bag.

const AURORA = { handle: 'aurora-x5-smartphone', title: 'Aurora X5 Smartphone' };
const AURORA_256_MIDNIGHT = '256 GB / Midnight';

/** formatMoney puts a no-break space between the code and the number; `\s` matches it. */
const aed = (amount: string) => new RegExp(`^AED\\s${amount.replace(/[.,]/g, '\\$&')}$`);

/** The purchase panel: the form holding the page's one primary button ("Add to bag" or "Out of stock"). */
function purchasePanel(page: Page): Locator {
  return page
    .locator('form')
    .filter({ has: page.getByRole('button', { name: /^(Add to bag|Out of stock)$/ }) });
}

function optionGroup(page: Page, name: 'Storage' | 'Colour'): Locator {
  return page.getByRole('radiogroup', { name, exact: true });
}

/** A value in an option group; an unavailable value is announced as "<value>, unavailable". */
function optionValue(page: Page, group: 'Storage' | 'Colour', value: string): Locator {
  return optionGroup(page, group).getByRole('radio', { name: new RegExp(`^${value}(, unavailable)?$`) });
}

async function expectPrice(page: Page, amount: string): Promise<void> {
  await expect(purchasePanel(page).getByText(aed(amount))).toBeVisible();
}

test.describe('product detail', () => {
  test('aurora shows its option groups, one H1 and the default variant price, and passes axe', async ({
    page,
  }) => {
    await page.goto(`/p/${AURORA.handle}`);

    await expect(optionGroup(page, 'Storage')).toBeVisible();
    await expect(optionGroup(page, 'Colour')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(AURORA.title);
    await expectPrice(page, '1,899.00');
    await expect(page.getByRole('button', { name: 'Add to bag' })).toBeEnabled();

    await checkA11y(page);
  });

  test('picking 256 GB + Midnight updates the price and ?variant= without a reload, and survives a reload', async ({
    page,
  }) => {
    const variant = await findVariant(AURORA.handle, AURORA_256_MIDNIGHT);
    await page.goto(`/p/${AURORA.handle}`);
    await expect(page.getByRole('button', { name: 'Add to bag' })).toBeEnabled();
    await page.evaluate(() => {
      (window as unknown as { __noReload?: boolean }).__noReload = true;
    });

    await optionValue(page, 'Storage', '256 GB').click();
    await optionValue(page, 'Colour', 'Midnight').click();

    await expectPrice(page, '2,199.00');
    await expect(page).toHaveURL((url) => url.searchParams.get('variant') === variant.id);
    expect(
      await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload),
      'the variant change must not reload the page',
    ).toBe(true);

    await page.reload();
    await expect(optionValue(page, 'Storage', '256 GB')).toHaveAttribute('aria-checked', 'true');
    await expect(optionValue(page, 'Colour', 'Midnight')).toHaveAttribute('aria-checked', 'true');
    await expectPrice(page, '2,199.00');
  });

  test('256 GB + Sand is selectable but marked unavailable and shows a disabled Out of stock button', async ({
    page,
  }) => {
    await page.goto(`/p/${AURORA.handle}`);
    await optionValue(page, 'Storage', '256 GB').click();

    const sand = optionGroup(page, 'Colour').getByRole('radio', { name: 'Sand, unavailable', exact: true });
    await expect(sand).toBeVisible();
    await sand.click();

    await expect(sand).toHaveAttribute('aria-checked', 'true');
    await expect(optionValue(page, 'Storage', '256 GB')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('button', { name: 'Out of stock' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Add to bag' })).toHaveCount(0);
  });

  test('zephyr-desk-fan is out of stock with no enabled Add to bag', async ({ page }) => {
    await page.goto('/p/zephyr-desk-fan');

    await expect(page.getByRole('button', { name: 'Out of stock' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Add to bag' })).toHaveCount(0);
  });

  test('halo-buds-pro shows the sale price, the struck original and -20%', async ({ page }) => {
    await page.goto('/p/halo-buds-pro');

    const panel = purchasePanel(page);
    await expect(panel.getByText(aed('279.20'))).toBeVisible();
    const original = panel.getByText(aed('349.00'));
    await expect(original).toBeVisible();
    await expect(original).toHaveCSS('text-decoration-line', 'line-through');
    await expect(panel.getByText('-20%', { exact: true })).toBeVisible();
  });

  test('has Product JSON-LD in AED and the product title', async ({ page }) => {
    await page.goto(`/p/${AURORA.handle}`);
    await expect(page).toHaveTitle(`${AURORA.title} | Stella Shop`);

    const scripts = page.locator('script[type="application/ld+json"]');
    const blocks = (await scripts.allTextContents()).map(
      (text) => JSON.parse(text) as Record<string, unknown>,
    );
    const product = blocks.find((block) => block['@type'] === 'Product');
    expect(product, 'a JSON-LD block with @type Product').toBeDefined();
    const offers = product?.offers as { priceCurrency?: string } | Array<{ priceCurrency?: string }>;
    const offer = Array.isArray(offers) ? offers[0] : offers;
    expect(offer?.priceCurrency).toBe('AED');
  });

  test('related products list up to 8 cards, none of them the current product', async ({ page }) => {
    await page.goto(`/p/${AURORA.handle}`);

    const related = page.getByRole('region', { name: /^(More from .+|You might also like)$/ });
    await expect(related).toBeVisible();
    const cards = related.getByRole('listitem');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBeLessThanOrEqual(8);

    const hrefs = await related
      .getByRole('link')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    const ownPath = `/p/${AURORA.handle}`;
    expect(hrefs.filter((href) => href === ownPath || href.startsWith(`${ownPath}?`))).toEqual([]);
    await expect(related.getByText(AURORA.title, { exact: true })).toHaveCount(0);
  });

  test('an unknown handle responds 404 with the not-found page', async ({ page }) => {
    const response = await page.goto('/p/does-not-exist');

    expect(response?.status()).toBe(404);
    await expect(page.getByText("We can't find that page")).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to the home page' })).toBeVisible();
  });
});

test.describe('add to bag', () => {
  test('opens the mini-bag without a toast, then the per-line cap refuses a second add of 3', async ({
    page,
  }) => {
    const variant = await findVariant(AURORA.handle, AURORA_256_MIDNIGHT);
    await page.goto(`/p/${AURORA.handle}?variant=${variant.id}`);
    await expect(optionValue(page, 'Storage', '256 GB')).toHaveAttribute('aria-checked', 'true');
    await expect(optionValue(page, 'Colour', 'Midnight')).toHaveAttribute('aria-checked', 'true');

    const quantity = page.getByRole('textbox', { name: 'Quantity' });
    const addToBag = page.getByRole('button', { name: 'Add to bag' });
    const badge = page.getByTestId(HEADER_TEST_IDS.bagCount);

    await quantity.fill('3');
    await expect(quantity).toHaveValue('3');
    await addToBag.click();

    const miniBag = page.getByRole('dialog', { name: 'Added to your bag' });
    await expect(miniBag).toBeVisible();
    const line = miniBag.getByRole('list', { name: 'Items in your bag' }).getByRole('listitem');
    await expect(line).toHaveCount(1);
    await expect(line).toContainText(AURORA.title);
    await expect(line).toContainText(AURORA_256_MIDNIGHT);
    await expect(line).toContainText('Qty 3');
    await expect(badge).toHaveText('3');
    await expect(page.locator('.hs-toast')).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: /bag/i })).toHaveCount(0);

    await miniBag.getByRole('button', { name: 'Close' }).click();
    await expect(miniBag).toBeHidden();

    await quantity.fill('3');
    await expect(quantity).toHaveValue('3');
    await addToBag.click();

    await expect(
      page
        .getByRole('alert')
        .filter({ hasText: 'You already have 3 in your bag; the most you can add is 2.' }),
    ).toBeVisible();
    await expect(miniBag).toBeHidden();
    await expect(badge).toHaveText('3');
  });

  test('quantity cannot go above 5 for 256 GB / Midnight', async ({ page }) => {
    const variant = await findVariant(AURORA.handle, AURORA_256_MIDNIGHT);
    await page.goto(`/p/${AURORA.handle}?variant=${variant.id}`);

    const quantity = page.getByRole('textbox', { name: 'Quantity' });
    const increase = page.getByRole('button', { name: 'Increase' });

    await quantity.fill('9');
    await expect(quantity).toHaveValue('5');
    await expect(increase).toBeDisabled();

    await quantity.press('ArrowUp');
    await expect(quantity).toHaveValue('5');
  });
});
