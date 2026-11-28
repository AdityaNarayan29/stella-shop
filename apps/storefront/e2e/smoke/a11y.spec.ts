import { expect, test } from '@playwright/test';
import { checkA11y } from '../helpers';

test('checkA11y passes on the home page and attaches the axe results', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('banner')).toBeVisible();
  await checkA11y(page);
  expect(testInfo.attachments.some((attachment) => attachment.name === 'axe /')).toBe(true);
});
