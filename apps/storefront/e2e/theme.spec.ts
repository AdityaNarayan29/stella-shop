import { type APIRequestContext, type BrowserContext, expect, type Page, test } from '@playwright/test';
import { COOKIES, type Theme } from '@stella-shop/contracts';
import { checkA11y } from './helpers';

/**
 * PRD F10 (theme). The theme lives in `data-hs-theme` on the HireStellaTheme root, read on the server from the
 * stella_theme cookie (getTheme) and flipped on the client by the footer toggle.
 */
const THEME_COOKIE = COOKIES.theme.name;
const THEME_ROOT = '[data-hs-theme]';

/** Every `data-hs-theme` value on an element in server HTML (the RSC payload in <script> uses JSON, not attributes). */
function themesInHtml(html: string): string[] {
  return [...html.matchAll(/<[a-z][^>]*\sdata-hs-theme="([^"]*)"/g)].map((match) => match[1] ?? '');
}

async function serverThemes(request: APIRequestContext, cookie?: string): Promise<string[]> {
  const response = await request.get('/', { headers: cookie ? { cookie } : {} });
  expect(response.ok()).toBe(true);
  return themesInHtml(await response.text());
}

async function themeCookie(context: BrowserContext): Promise<string | undefined> {
  return (await context.cookies()).find((cookie) => cookie.name === THEME_COOKIE)?.value;
}

/**
 * Records every value the theme attribute takes from the first parsed byte of the document, plus the value at
 * DOMContentLoaded and at load. Installed per navigation, so a reload starts a fresh record.
 */
async function recordThemeFrames(page: Page): Promise<void> {
  await page.addInitScript((selector) => {
    const record = { seen: [] as string[], domContentLoaded: '', load: '' };
    (window as unknown as { __themeFrames: typeof record }).__themeFrames = record;
    const current = () => document.querySelector(selector)?.getAttribute('data-hs-theme') ?? '';
    const note = () => {
      const value = current();
      if (value && record.seen[record.seen.length - 1] !== value) record.seen.push(value);
    };
    new MutationObserver(note).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-hs-theme'],
    });
    document.addEventListener('DOMContentLoaded', () => {
      note();
      record.domContentLoaded = current();
    });
    window.addEventListener('load', () => {
      note();
      record.load = current();
    });
  }, THEME_ROOT);
}

async function themeFrames(page: Page) {
  await page.waitForFunction(() => document.readyState === 'complete');
  return page.evaluate(
    () =>
      (window as unknown as { __themeFrames: { seen: string[]; domContentLoaded: string; load: string } })
        .__themeFrames,
  );
}

function themeToggle(page: Page, to: Theme) {
  return page.getByRole('contentinfo').getByRole('button', { name: `Switch to ${to} theme` });
}

test.describe('first visit without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the server renders the light theme before any hydration', async ({ page, context }) => {
    expect(await context.cookies()).toEqual([]);
    await page.goto('/');
    await expect(page.locator(THEME_ROOT)).toHaveAttribute('data-hs-theme', 'light');
  });
});

test('first visit with no cookies renders light in the server HTML and never paints a dark frame', async ({
  page,
  context,
  request,
}) => {
  expect(await serverThemes(request)).toEqual(['light']);

  expect(await context.cookies()).toEqual([]);
  await recordThemeFrames(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('banner')).toBeVisible();

  const frames = await themeFrames(page);
  expect(frames.domContentLoaded).toBe('light');
  expect(frames.load).toBe('light');
  expect(frames.seen).toEqual(['light']);
  await expect(page.locator(THEME_ROOT)).toHaveAttribute('data-hs-theme', 'light');

  await checkA11y(page);
});

test('the footer toggle switches to dark at once, persists in the cookie and the server render, then back to light', async ({
  page,
  context,
  request,
}) => {
  await page.goto('/');
  const root = page.locator(THEME_ROOT);
  await expect(root).toHaveAttribute('data-hs-theme', 'light');

  // Hold the setTheme Server Action so the switch can only come from the client, then track navigations.
  let releaseAction: () => void = () => {};
  const actionHeld = new Promise<void>((resolve) => {
    releaseAction = resolve;
  });
  await page.route('**/*', async (route) => {
    const req = route.request();
    if (req.method() === 'POST' && (await req.headerValue('next-action'))) await actionHeld;
    await route.fallback();
  });
  const navigations: string[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  });
  let documentLoads = 0;
  page.on('load', () => {
    documentLoads += 1;
  });

  await themeToggle(page, 'dark').click();
  await expect(root).toHaveAttribute('data-hs-theme', 'dark');
  expect(navigations).toEqual([]);
  expect(await themeCookie(context)).toBeUndefined();

  // router.refresh() after the action may update history in place, but never loads a new document.
  releaseAction();
  await page.unroute('**/*');
  await expect.poll(() => themeCookie(context)).toBe('dark');
  await expect(themeToggle(page, 'light')).toBeVisible();
  await expect(root).toHaveAttribute('data-hs-theme', 'dark');
  expect(documentLoads).toBe(0);

  // router.refresh() re-streams the head; wait for the title before axe runs.
  await expect(page).toHaveTitle(/Stella Shop/);
  await checkA11y(page);

  // Persists across a reload, rendered dark from the first byte.
  await recordThemeFrames(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  const reloaded = await themeFrames(page);
  expect(reloaded.seen).toEqual(['dark']);
  expect(reloaded.domContentLoaded).toBe('dark');
  await expect(root).toHaveAttribute('data-hs-theme', 'dark');
  await expect(themeToggle(page, 'light')).toBeVisible();

  // The next server request carrying the same cookie renders dark.
  expect(await serverThemes(request, `${THEME_COOKIE}=${await themeCookie(context)}`)).toEqual(['dark']);

  // Toggling back restores light, in the page, the cookie, a reload and the server HTML.
  await themeToggle(page, 'light').click();
  await expect(root).toHaveAttribute('data-hs-theme', 'light');
  await expect.poll(() => themeCookie(context)).toBe('light');
  await expect(themeToggle(page, 'dark')).toBeVisible();

  await page.reload({ waitUntil: 'domcontentloaded' });
  const restored = await themeFrames(page);
  expect(restored.seen).toEqual(['light']);
  await expect(root).toHaveAttribute('data-hs-theme', 'light');
  expect(await serverThemes(request, `${THEME_COOKIE}=${await themeCookie(context)}`)).toEqual(['light']);

  await expect(page).toHaveTitle(/Stella Shop/);
  await checkA11y(page);
});
