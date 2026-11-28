import { COOKIES } from '@stella-shop/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import cartNotFound from '@/lib/medusa/__fixtures__/errors/cart-not-found.json';
import customerExists from '@/lib/medusa/__fixtures__/errors/customer-exists.json';
import identityExists from '@/lib/medusa/__fixtures__/errors/identity-exists.json';
import invalidCredentials from '@/lib/medusa/__fixtures__/errors/invalid-credentials.json';
import rateLimited from '@/lib/medusa/__fixtures__/errors/rate-limited.json';
import serverError from '@/lib/medusa/__fixtures__/errors/server-error.json';
import customerFixture from '@/lib/medusa/mappers/__fixtures__/store-customer-me.json';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test', STOREFRONT_PROXY_SECRET: 'test-proxy-secret' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const revalidatePathMock = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidatePath: revalidatePathMock }));

const jar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    get: vi.fn((name: string) => (values.has(name) ? { name, value: values.get(name) } : undefined)),
    set: vi.fn((name: string, value: string) => {
      if (value === '') values.delete(name);
      else values.set(name, value);
    }),
  };
});
const requestHeaders = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({
  cookies: async () => jar,
  headers: async () => ({ get: (name: string) => requestHeaders.get(name) ?? null }),
}));

const { login, logout, register } = await import('@/lib/data/customer-actions');

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type Fixture = { status: number; statusText: string; body: { message: string } };
const asFetchError = (fixture: Fixture) =>
  new FetchError(fixture.body.message, fixture.statusText, fixture.status);

const b64url = (value: string) => Buffer.from(value, 'utf8').toString('base64url');
const jwt = (payload: Record<string, unknown>) =>
  `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url(JSON.stringify(payload))}.sig`;

const REGISTRATION_TOKEN = jwt({ actor_id: '', actor_type: 'customer', auth_identity_id: 'authid_1' });
const ACTORLESS_LOGIN_TOKEN = jwt({
  actor_id: '',
  actor_type: 'customer',
  auth_identity_id: 'authid_1',
  n: 2,
});
const SESSION_TOKEN = jwt({ actor_id: customerFixture.customer.id, actor_type: 'customer' });

const LOGIN = 'POST /auth/customer/emailpass';
const REGISTER = 'POST /auth/customer/emailpass/register';
const CREATE_CUSTOMER = 'POST /store/customers';
const ME = 'GET /store/customers/me';
const TRANSFER = 'POST /store/carts/cart_123/customer';

/** Per-route response queues; an Error is thrown, anything else resolved. Unexpected calls fail loudly. */
const routes = new Map<string, unknown[]>();
function on(route: string, ...responses: unknown[]) {
  routes.set(route, [...(routes.get(route) ?? []), ...responses]);
}
const calledRoutes = () =>
  fetchMock.mock.calls.map(([path, options]) => `${options?.method ?? 'GET'} ${path}`);
const callsTo = (route: string) =>
  fetchMock.mock.calls.filter(([path, options]) => `${options?.method ?? 'GET'} ${path}` === route);

const expectedCustomer = {
  id: 'cus_01JD7X4N2B6V8R0Y3T5W7Q9ZCD',
  email: 'layla@stella.test',
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: '+971501234567',
};

const jwtCookieFlags = {
  httpOnly: true,
  sameSite: 'lax',
  secure: false,
  path: '/',
  maxAge: COOKIES.jwt.maxAgeSeconds,
};

const validRegistration = {
  email: 'layla@stella.test',
  password: 'correct-horse',
  first_name: 'Layla',
  last_name: 'Haddad',
};

const emailTaken = {
  ok: false,
  error: { code: 'email_taken', message: 'An account with this email already exists. Sign in instead.' },
};

let consoleError: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  routes.clear();
  requestHeaders.clear();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (path: string, options?: { method?: string }) => {
    const route = `${options?.method ?? 'GET'} ${path}`;
    const queue = routes.get(route);
    if (!queue || queue.length === 0) throw new Error(`Unexpected call: ${route}`);
    const next = queue.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  revalidatePathMock.mockReset();
  jar.values.clear();
  jar.get.mockClear();
  jar.set.mockClear();
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  consoleError.mockRestore();
});

describe('login', () => {
  it('sets the jwt cookie with the contract flags, returns the customer and revalidates the layout', async () => {
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);

    await expect(login({ email: ' layla@stella.test ', password: 'correct-horse' })).resolves.toEqual({
      ok: true,
      data: expectedCustomer,
    });

    expect(fetchMock).toHaveBeenCalledWith('/auth/customer/emailpass', {
      method: 'POST',
      body: { email: 'layla@stella.test', password: 'correct-horse' },
      headers: {},
    });
    expect(fetchMock).toHaveBeenCalledWith('/store/customers/me', {
      headers: { authorization: `Bearer ${SESSION_TOKEN}` },
      cache: 'no-store',
    });
    expect(jar.set).toHaveBeenCalledWith(COOKIES.jwt.name, SESSION_TOKEN, jwtCookieFlags);
    expect(revalidatePathMock).toHaveBeenCalledWith('/', 'layout');
    expect(calledRoutes()).not.toContain(TRANSFER);
  });

  it('transfers the cart to the customer when a cart cookie exists', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);
    on(TRANSFER, { cart: { id: 'cart_123' } });

    await expect(login({ email: 'layla@stella.test', password: 'correct-horse' })).resolves.toMatchObject({
      ok: true,
    });

    expect(fetchMock).toHaveBeenCalledWith('/store/carts/cart_123/customer', {
      method: 'POST',
      headers: { authorization: `Bearer ${SESSION_TOKEN}` },
    });
    expect(jar.values.get(COOKIES.cartId.name)).toBe('cart_123');
  });

  it('still signs in and drops the cart cookie when the cart transfer answers 404', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);
    on(TRANSFER, asFetchError(cartNotFound));

    await expect(login({ email: 'layla@stella.test', password: 'correct-horse' })).resolves.toEqual({
      ok: true,
      data: expectedCustomer,
    });
    expect(jar.set).toHaveBeenCalledWith(COOKIES.cartId.name, '', expect.objectContaining({ maxAge: 0 }));
    expect(jar.values.has(COOKIES.cartId.name)).toBe(false);
    expect(jar.values.get(COOKIES.jwt.name)).toBe(SESSION_TOKEN);
  });

  it('ignores other cart transfer failures and keeps the cart cookie', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);
    on(TRANSFER, asFetchError(serverError));

    await expect(login({ email: 'layla@stella.test', password: 'correct-horse' })).resolves.toMatchObject({
      ok: true,
    });
    expect(jar.values.get(COOKIES.cartId.name)).toBe('cart_123');
    expect(consoleError).toHaveBeenCalledTimes(1);
  });

  it('returns invalid_credentials for a Medusa 401 and sets no cookie', async () => {
    on(LOGIN, asFetchError(invalidCredentials));

    await expect(login({ email: 'layla@stella.test', password: 'wrong-password' })).resolves.toEqual({
      ok: false,
      error: { code: 'invalid_credentials', message: 'Email or password is incorrect.' },
    });
    expect(jar.set).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('returns rate_limited for a 429', async () => {
    on(LOGIN, asFetchError(rateLimited));

    await expect(login({ email: 'layla@stella.test', password: 'correct-horse' })).resolves.toEqual({
      ok: false,
      error: { code: 'rate_limited', message: 'Too many attempts. Wait a few minutes and try again.' },
    });
    expect(jar.set).not.toHaveBeenCalled();
  });

  it('returns unknown and sets no cookie when the auth response has no token', async () => {
    on(LOGIN, { location: 'https://elsewhere.test' });

    await expect(login({ email: 'layla@stella.test', password: 'correct-horse' })).resolves.toMatchObject({
      ok: false,
      error: { code: 'unknown' },
    });
    expect(jar.set).not.toHaveBeenCalled();
  });

  it('sets no cookie when the customer cannot be read', async () => {
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, asFetchError(serverError));

    await expect(login({ email: 'layla@stella.test', password: 'correct-horse' })).resolves.toMatchObject({
      ok: false,
      error: { code: 'unknown' },
    });
    expect(jar.set).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it.each([
    ['an invalid email', { email: 'layla', password: 'correct-horse' }, 'email'],
    ['an empty password', { email: 'layla@stella.test', password: '' }, 'password'],
    ['a missing password', { email: 'layla@stella.test' }, 'password'],
  ])('rejects %s with validation and makes no backend call', async (_label, input, field) => {
    const result = await login(input as { email: string; password: string });
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'validation', message: 'Check the highlighted fields and try again.' },
    });
    if (result.ok) throw new Error('expected a failure');
    expect(Object.keys(result.error.fieldErrors ?? {})).toEqual([field]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('client IP headers on auth calls', () => {
  it('sends x-stella-client-ip and x-stella-proxy-secret from x-real-ip', async () => {
    requestHeaders.set('x-real-ip', ' 203.0.113.7 ');
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);

    await login({ email: 'layla@stella.test', password: 'correct-horse' });

    expect(callsTo(LOGIN)[0]?.[1].headers).toEqual({
      'x-stella-client-ip': '203.0.113.7',
      'x-stella-proxy-secret': 'test-proxy-secret',
    });
    expect(callsTo(ME)[0]?.[1].headers).not.toHaveProperty('x-stella-client-ip');
  });

  it('sends neither header when only x-forwarded-for is present', async () => {
    requestHeaders.set('x-forwarded-for', '198.51.100.1');
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);

    await login({ email: 'layla@stella.test', password: 'correct-horse' });

    expect(callsTo(LOGIN)[0]?.[1].headers).toEqual({});
  });

  it('sends the headers on register and recovery calls too', async () => {
    requestHeaders.set('x-vercel-forwarded-for', '203.0.113.9, 10.0.0.1');
    on(REGISTER, asFetchError(identityExists));
    on(LOGIN, asFetchError(invalidCredentials));

    await register(validRegistration);

    const expected = { 'x-stella-client-ip': '203.0.113.9', 'x-stella-proxy-secret': 'test-proxy-secret' };
    expect(callsTo(REGISTER)[0]?.[1].headers).toEqual(expected);
    expect(callsTo(LOGIN)[0]?.[1].headers).toEqual(expected);
  });
});

describe('register', () => {
  it('registers, creates the customer, then logs in, in that order, and sets the session cookie', async () => {
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    on(REGISTER, { token: REGISTRATION_TOKEN });
    on(CREATE_CUSTOMER, { customer: customerFixture.customer });
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);
    on(TRANSFER, { cart: { id: 'cart_123' } });

    await expect(register({ ...validRegistration, phone: '050 123 4567' })).resolves.toEqual({
      ok: true,
      data: expectedCustomer,
    });

    expect(calledRoutes()).toEqual([REGISTER, CREATE_CUSTOMER, LOGIN, ME, TRANSFER]);
    expect(fetchMock).toHaveBeenCalledWith('/auth/customer/emailpass/register', {
      method: 'POST',
      body: { email: 'layla@stella.test', password: 'correct-horse' },
      headers: {},
    });
    expect(fetchMock).toHaveBeenCalledWith('/store/customers', {
      method: 'POST',
      headers: { authorization: `Bearer ${REGISTRATION_TOKEN}` },
      body: { email: 'layla@stella.test', first_name: 'Layla', last_name: 'Haddad', phone: '+971501234567' },
    });
    expect(jar.set).toHaveBeenCalledWith(COOKIES.jwt.name, SESSION_TOKEN, jwtCookieFlags);
    expect(jar.set).not.toHaveBeenCalledWith(COOKIES.jwt.name, REGISTRATION_TOKEN, expect.anything());
    expect(revalidatePathMock).toHaveBeenCalledWith('/', 'layout');
  });

  it('sends no phone when it is left empty', async () => {
    on(REGISTER, { token: REGISTRATION_TOKEN });
    on(CREATE_CUSTOMER, { customer: customerFixture.customer });
    on(LOGIN, { token: SESSION_TOKEN });
    on(ME, customerFixture);

    await expect(register({ ...validRegistration, phone: '  ' })).resolves.toMatchObject({ ok: true });
    expect(callsTo(CREATE_CUSTOMER)[0]?.[1].body.phone).toBeUndefined();
  });

  it.each([
    ['a 7-character password', { password: 'short12' }, 'password'],
    ['a missing first name', { first_name: '  ' }, 'first_name'],
    ['a missing last name', { last_name: '' }, 'last_name'],
    ['phone 12345', { phone: '12345' }, 'phone'],
    ['an invalid email', { email: 'layla@' }, 'email'],
  ])('rejects %s with validation and makes no backend call', async (_label, override, field) => {
    const result = await register({ ...validRegistration, ...override });
    expect(result).toMatchObject({ ok: false, error: { code: 'validation' } });
    if (result.ok) throw new Error('expected a failure');
    expect(result.error.fieldErrors).toHaveProperty(field);
    expect(Object.keys(result.error.fieldErrors ?? {})).toEqual([field]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(jar.set).not.toHaveBeenCalled();
  });

  it('returns the mapped error when the register call fails for another reason', async () => {
    on(REGISTER, asFetchError(rateLimited));

    await expect(register(validRegistration)).resolves.toMatchObject({
      ok: false,
      error: { code: 'rate_limited' },
    });
    expect(calledRoutes()).toEqual([REGISTER]);
  });

  it('returns email_taken when creating the customer finds an existing account', async () => {
    on(REGISTER, { token: REGISTRATION_TOKEN });
    on(CREATE_CUSTOMER, asFetchError(customerExists));

    await expect(register(validRegistration)).resolves.toEqual(emailTaken);
    expect(jar.set).not.toHaveBeenCalled();
  });

  it('returns the login error when the final sign-in fails', async () => {
    on(REGISTER, { token: REGISTRATION_TOKEN });
    on(CREATE_CUSTOMER, { customer: customerFixture.customer });
    on(LOGIN, asFetchError(rateLimited));

    await expect(register(validRegistration)).resolves.toMatchObject({
      ok: false,
      error: { code: 'rate_limited' },
    });
    expect(jar.set).not.toHaveBeenCalled();
  });

  describe('recovery when the identity already exists', () => {
    it('creates the customer and succeeds when the same password logs in to a token without actor_id', async () => {
      on(REGISTER, asFetchError(identityExists));
      on(LOGIN, { token: ACTORLESS_LOGIN_TOKEN }, { token: SESSION_TOKEN });
      on(CREATE_CUSTOMER, { customer: customerFixture.customer });
      on(ME, customerFixture);

      await expect(register(validRegistration)).resolves.toEqual({ ok: true, data: expectedCustomer });

      expect(calledRoutes()).toEqual([REGISTER, LOGIN, CREATE_CUSTOMER, LOGIN, ME]);
      expect(callsTo(CREATE_CUSTOMER)[0]?.[1].headers).toEqual({
        authorization: `Bearer ${ACTORLESS_LOGIN_TOKEN}`,
      });
      expect(jar.set).toHaveBeenCalledWith(COOKIES.jwt.name, SESSION_TOKEN, jwtCookieFlags);
      expect(revalidatePathMock).toHaveBeenCalledWith('/', 'layout');
    });

    it('also recovers when the identity error arrives in the contract (400 invalid_data) shape', async () => {
      on(
        REGISTER,
        Object.assign(new Error('Identity with email already exists'), {
          status: 400,
          body: { type: 'invalid_data', message: 'Identity with email already exists' },
        }),
      );
      on(LOGIN, { token: ACTORLESS_LOGIN_TOKEN }, { token: SESSION_TOKEN });
      on(CREATE_CUSTOMER, { customer: customerFixture.customer });
      on(ME, customerFixture);

      await expect(register(validRegistration)).resolves.toMatchObject({ ok: true });
    });

    it('returns email_taken when the token already has an actor (the account exists)', async () => {
      on(REGISTER, asFetchError(identityExists));
      on(LOGIN, { token: SESSION_TOKEN });

      await expect(register(validRegistration)).resolves.toEqual(emailTaken);
      expect(calledRoutes()).toEqual([REGISTER, LOGIN]);
      expect(jar.set).not.toHaveBeenCalled();
    });

    it('returns email_taken when the password is wrong', async () => {
      on(REGISTER, asFetchError(identityExists));
      on(LOGIN, asFetchError(invalidCredentials));

      await expect(register(validRegistration)).resolves.toEqual(emailTaken);
      expect(calledRoutes()).toEqual([REGISTER, LOGIN]);
      expect(jar.set).not.toHaveBeenCalled();
    });

    it('passes a rate limit during recovery through unchanged', async () => {
      on(REGISTER, asFetchError(identityExists));
      on(LOGIN, asFetchError(rateLimited));

      await expect(register(validRegistration)).resolves.toMatchObject({
        ok: false,
        error: { code: 'rate_limited' },
      });
    });

    it('returns the error when creating the customer fails during recovery', async () => {
      on(REGISTER, asFetchError(identityExists));
      on(LOGIN, { token: ACTORLESS_LOGIN_TOKEN });
      on(CREATE_CUSTOMER, asFetchError(customerExists));

      await expect(register(validRegistration)).resolves.toEqual(emailTaken);
      expect(jar.set).not.toHaveBeenCalled();
    });
  });
});

describe('logout', () => {
  it('deletes the jwt, cart and last-order cookies, revalidates the layout and returns null', async () => {
    jar.values.set(COOKIES.jwt.name, SESSION_TOKEN);
    jar.values.set(COOKIES.cartId.name, 'cart_123');
    jar.values.set(COOKIES.lastOrder.name, 'order_1');

    await expect(logout()).resolves.toEqual({ ok: true, data: null });

    for (const cookie of [COOKIES.jwt, COOKIES.cartId, COOKIES.lastOrder]) {
      expect(jar.set).toHaveBeenCalledWith(
        cookie.name,
        '',
        expect.objectContaining({ maxAge: 0, path: '/' }),
      );
      expect(jar.values.has(cookie.name)).toBe(false);
    }
    expect(revalidatePathMock).toHaveBeenCalledWith('/', 'layout');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
