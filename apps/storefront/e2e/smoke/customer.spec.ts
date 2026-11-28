import { expect, test } from '@playwright/test';
import { createCustomerViaApi, customerToken, storeRequest } from '../helpers';

test('createCustomerViaApi creates a customer with a unique email who can sign in', async () => {
  const first = await createCustomerViaApi();
  const second = await createCustomerViaApi();

  expect(first.email).toMatch(/^e2e\+[0-9a-f-]{36}@stella\.test$/);
  expect(second.email).not.toBe(first.email);
  expect(first.id).toMatch(/^cus_/);

  const token = await customerToken(first);
  const { customer } = await storeRequest<{ customer: { id: string; email: string } }>(
    '/store/customers/me',
    {
      token,
    },
  );
  expect(customer).toMatchObject({ id: first.id, email: first.email });
});
