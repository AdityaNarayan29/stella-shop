import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { COOKIES, routes } from '@stella-shop/contracts';
import {
  backendRequest,
  cartViaApi,
  checkA11y,
  contractCookie,
  createCustomerViaApi,
  loginViaApi,
  storeRequest,
  uniqueEmail,
} from './helpers';

/**
 * PRD F9 (auth half) and the E6 epic acceptance: register, sign in, the half-finished registration recovery, page
 * guards, cart transfer and sign out. Non-mutating: every test uses its own e2e+<uuid>@stella.test customer and its
 * own cart, and no order is placed.
 */

const PASSWORD = 'Stella-e2e-pass-1';
const OTHER_PASSWORD = 'Another-e2e-pass-2';
const EMAIL_TAKEN = 'An account with this email already exists. Sign in instead.';
const INVALID_CREDENTIALS = 'Email or password is incorrect.';
const CART_PRODUCT = 'date-pistachio-granola';
/**
 * Auth Server Actions chain several backend calls (identity, customer, sign in, cart transfer, revalidation); with
 * the whole suite running in parallel they can take longer than the default 10 s expect timeout.
 */
const AFTER_SUBMIT = { timeout: 30_000 };

interface RegisterInput {
  firstName: string;
  lastName?: string;
  email: string;
  password: string;
}

async function fillRegisterForm(page: Page, input: RegisterInput): Promise<void> {
  await page.getByLabel('First name').fill(input.firstName);
  await page.getByLabel('Last name').fill(input.lastName ?? 'Haddad');
  await page.getByLabel('Email').fill(input.email);
  await page.getByLabel('Password', { exact: true }).fill(input.password);
  await page.getByRole('button', { name: 'Create account' }).click();
}

async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** The form's error alert (Next's route announcer also has role="alert", so match by text). */
function formAlert(page: Page, text: string) {
  return page.getByRole('alert').filter({ hasText: text });
}

function headerLink(page: Page, name: 'Your account' | 'Sign in') {
  return page.getByRole('banner').getByRole('link', { name, exact: true });
}

async function cookieNames(context: BrowserContext): Promise<string[]> {
  return (await context.cookies()).map((cookie) => cookie.name);
}

function base64Url(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

/** A well-formed JWT (header.payload.signature) whose exp is an hour in the past. */
function expiredJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({ actor_id: 'cus_expired', actor_type: 'customer', iat: now - 7200, exp: now - 3600 }),
  );
  return `${header}.${payload}.${base64Url('not-a-real-signature')}`;
}

async function cartCustomerId(cartId: string): Promise<string | null | undefined> {
  const { cart } = await storeRequest<{ cart: { customer_id?: string | null } }>(`/store/carts/${cartId}`);
  return cart.customer_id;
}

/** Customer id behind an email + password, read through the Store API. */
async function customerIdFor(email: string, password: string): Promise<string> {
  const { token } = await backendRequest<{ token: string }>('/auth/customer/emailpass', {
    body: { email, password },
  });
  const { customer } = await storeRequest<{ customer: { id: string } }>('/store/customers/me', { token });
  return customer.id;
}

test.describe('register', () => {
  test('creates the account, signs in and lands on /account', async ({ page }) => {
    await page.goto(routes.register());
    await fillRegisterForm(page, { firstName: 'Mariam', email: uniqueEmail(), password: PASSWORD });

    await expect(page).toHaveURL(routes.account(), AFTER_SUBMIT);
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Mariam' })).toBeVisible();
    await expect(headerLink(page, 'Your account')).toBeVisible();
  });

  test('returns to ?next= after registering', async ({ page }) => {
    await page.goto(routes.register(routes.orders()));
    await fillRegisterForm(page, { firstName: 'Omar', email: uniqueEmail(), password: PASSWORD });

    await expect(page).toHaveURL(routes.orders(), AFTER_SUBMIT);
    await expect(headerLink(page, 'Your account')).toBeVisible();
  });

  test('an email that already has an account shows "already exists" with a sign-in link', async ({
    page,
  }) => {
    const existing = await createCustomerViaApi({ email: uniqueEmail() });

    await page.goto(routes.register());
    await fillRegisterForm(page, { firstName: 'Sara', email: existing.email, password: PASSWORD });

    const alert = formAlert(page, 'An account with this email already exists.');
    await expect(alert).toHaveText(EMAIL_TAKEN, AFTER_SUBMIT);
    await expect(alert.getByRole('link', { name: 'Sign in instead' })).toHaveAttribute(
      'href',
      routes.login(),
    );
    await expect(page).toHaveURL(routes.register());
  });
});

test.describe('half-finished registration (identity without a customer)', () => {
  async function identityOnly(email: string): Promise<void> {
    await backendRequest('/auth/customer/emailpass/register', { body: { email, password: PASSWORD } });
  }

  test('registering again with the same password finishes the account', async ({ page }) => {
    const email = uniqueEmail();
    await identityOnly(email);

    await page.goto(routes.register());
    await fillRegisterForm(page, { firstName: 'Huda', email, password: PASSWORD });

    await expect(page).toHaveURL(routes.account(), AFTER_SUBMIT);
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Huda' })).toBeVisible();
    await expect(page.getByText(email, { exact: true })).toBeVisible();
  });

  test('registering again with a different password shows "already exists"', async ({ page }) => {
    const email = uniqueEmail();
    await identityOnly(email);

    await page.goto(routes.register());
    await fillRegisterForm(page, { firstName: 'Huda', email, password: OTHER_PASSWORD });

    await expect(formAlert(page, 'An account with this email already exists.')).toHaveText(
      EMAIL_TAKEN,
      AFTER_SUBMIT,
    );
    await expect(page).toHaveURL(routes.register());
  });
});

test.describe('sign in', () => {
  test('a wrong password shows the error and clears the password; the right one lands on /account', async ({
    page,
  }) => {
    const customer = await createCustomerViaApi({ email: uniqueEmail(), first_name: 'Layla' });

    await page.goto(routes.login());
    await submitLogin(page, customer.email, OTHER_PASSWORD);

    await expect(formAlert(page, INVALID_CREDENTIALS)).toHaveText(INVALID_CREDENTIALS, AFTER_SUBMIT);
    await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
    await expect(page).toHaveURL(routes.login());

    await page.getByLabel('Password', { exact: true }).fill(customer.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(routes.account(), AFTER_SUBMIT);
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Layla' })).toBeVisible();
    await expect(headerLink(page, 'Your account')).toBeVisible();
  });

  test('returns to ?next= after signing in', async ({ page }) => {
    const customer = await createCustomerViaApi({ email: uniqueEmail() });

    await page.goto(routes.login(routes.orders()));
    await submitLogin(page, customer.email, customer.password);

    await expect(page).toHaveURL(routes.orders(), AFTER_SUBMIT);
  });
});

test.describe('cart transfer', () => {
  test('signing in moves the guest cart to the customer', async ({ page, context }) => {
    const customer = await createCustomerViaApi({ email: uniqueEmail() });
    const { cartId } = await cartViaApi({ items: [{ handle: CART_PRODUCT, quantity: 1 }], context });
    expect(await cartCustomerId(cartId)).toBeFalsy();

    await page.goto(routes.login());
    await submitLogin(page, customer.email, customer.password);
    await expect(page).toHaveURL(routes.account(), AFTER_SUBMIT);

    await expect.poll(() => cartCustomerId(cartId)).toBe(customer.id);
  });

  test('registering moves the guest cart to the new customer', async ({ page, context }) => {
    const email = uniqueEmail();
    const { cartId } = await cartViaApi({ items: [{ handle: CART_PRODUCT, quantity: 1 }], context });
    expect(await cartCustomerId(cartId)).toBeFalsy();

    await page.goto(routes.register());
    await fillRegisterForm(page, { firstName: 'Yusuf', email, password: PASSWORD });
    await expect(page).toHaveURL(routes.account(), AFTER_SUBMIT);

    const customerId = await customerIdFor(email, PASSWORD);
    await expect.poll(() => cartCustomerId(cartId)).toBe(customerId);
  });
});

test.describe('guards', () => {
  for (const pathname of [routes.account(), routes.orders(), routes.order('order_x')]) {
    test(`signed out, ${pathname} redirects to sign in with next`, async ({ page }) => {
      await page.goto(pathname);
      await expect(page).toHaveURL(routes.login(pathname));
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    });
  }

  for (const pathname of [routes.login(), routes.register()]) {
    test(`signed in, ${pathname} redirects to /account`, async ({ page, context }) => {
      const customer = await createCustomerViaApi({ email: uniqueEmail(), first_name: 'Rania' });
      await loginViaApi(context, customer);

      await page.goto(pathname);
      await expect(page).toHaveURL(routes.account());
      await expect(page.getByRole('heading', { level: 1, name: 'Hello, Rania' })).toBeVisible();
    });
  }

  const badTokens: Array<[string, () => string]> = [
    ['a garbage', () => 'not-a-jwt'],
    ['an expired', expiredJwt],
  ];
  for (const [label, token] of badTokens) {
    test(`${label} _stella_jwt on /account goes to sign in and the cookie is cleared`, async ({
      page,
      context,
    }) => {
      await context.addCookies([contractCookie('jwt', token())]);
      expect(await cookieNames(context)).toContain(COOKIES.jwt.name);

      await page.goto(routes.account());
      await expect(page).toHaveURL('/account/login?next=%2Faccount');
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
      expect(await cookieNames(context)).not.toContain(COOKIES.jwt.name);
    });
  }
});

test('sign out clears the session, bag and last-order cookies and goes home', async ({ page, context }) => {
  const customer = await createCustomerViaApi({ email: uniqueEmail(), first_name: 'Khalid' });
  const token = await loginViaApi(context, customer);
  const { cartId } = await cartViaApi({ items: [{ handle: CART_PRODUCT, quantity: 1 }], token });
  await context.addCookies([contractCookie('cartId', cartId), contractCookie('lastOrder', 'order_x')]);
  expect(await cookieNames(context)).toEqual(
    expect.arrayContaining([COOKIES.jwt.name, COOKIES.cartId.name, COOKIES.lastOrder.name]),
  );

  await page.goto(routes.account());
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Khalid' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();

  await expect(page).toHaveURL('/', AFTER_SUBMIT);
  await expect(headerLink(page, 'Sign in')).toBeVisible();
  const remaining = await cookieNames(context);
  for (const name of [COOKIES.jwt.name, COOKIES.cartId.name, COOKIES.lastOrder.name]) {
    expect(remaining).not.toContain(name);
  }
});

test.describe('guest pages', () => {
  for (const pathname of [routes.login(), routes.register()]) {
    test(`${pathname} passes axe and is noindex`, async ({ page }) => {
      await page.goto(pathname);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await checkA11y(page);
    });
  }
});
