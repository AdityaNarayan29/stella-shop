import { expect, test } from '@playwright/test';
import { COOKIES } from '@stella-shop/contracts';
import { createCustomerViaApi, loginViaApi, storeRequest } from '../helpers';

test('loginViaApi sets the _stella_jwt cookie with a token that GET /store/customers/me accepts', async ({
  context,
}) => {
  const created = await createCustomerViaApi();
  await loginViaApi(context, created);

  const jwt = (await context.cookies()).find((cookie) => cookie.name === COOKIES.jwt.name);
  expect(jwt).toBeDefined();
  expect(jwt).toMatchObject({ path: '/', httpOnly: true, sameSite: 'Lax' });
  const expiresIn = (jwt?.expires ?? 0) - Date.now() / 1000;
  expect(expiresIn).toBeGreaterThan(COOKIES.jwt.maxAgeSeconds - 120);
  expect(expiresIn).toBeLessThanOrEqual(COOKIES.jwt.maxAgeSeconds);

  const { customer } = await storeRequest<{ customer: { id: string; email: string } }>(
    '/store/customers/me',
    {
      token: jwt?.value,
    },
  );
  expect(customer).toMatchObject({ id: created.id, email: created.email });
});
