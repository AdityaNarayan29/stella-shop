import { CACHE_TAGS, CATALOG_REVALIDATE_SECONDS, COOKIES } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import customerFixture from '@/lib/medusa/mappers/__fixtures__/store-customer-me.json';
import categoriesFixture from '@/lib/medusa/mappers/__fixtures__/store-product-categories.json';
import regionsFixture from '@/lib/medusa/mappers/__fixtures__/store-regions.json';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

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
vi.mock('next/headers', () => ({ cookies: async () => jar }));

const { data, getCategory, getCustomer, getRegion, getTheme, listCategories, setTheme } = await import(
  '@/lib/data'
);
const { NotImplementedError } = await import('@/lib/data/not-implemented');

const catalogFetchOptions = (tag: string) =>
  expect.objectContaining({ next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [tag] } });

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

beforeEach(() => {
  fetchMock.mockReset();
  jar.values.clear();
  jar.get.mockClear();
  jar.set.mockClear();
});

describe('getRegion', () => {
  it('fetches regions with catalog caching and maps the UAE region', async () => {
    fetchMock.mockResolvedValueOnce(regionsFixture);
    await expect(getRegion()).resolves.toEqual({
      id: 'reg_01JD7X1Q8M7Q3VQ0Z4E2H5K9AB',
      name: 'United Arab Emirates',
      currency_code: 'aed',
      country_codes: ['ae'],
      tax_inclusive: true,
    });
    expect(fetchMock).toHaveBeenCalledWith('/store/regions', catalogFetchOptions(CACHE_TAGS.region));
  });

  it('throws when the UAE region is missing', async () => {
    fetchMock.mockResolvedValueOnce({ regions: [], count: 0 });
    await expect(getRegion()).rejects.toThrow(/UAE region .* missing/);
  });
});

describe('listCategories and getCategory', () => {
  it('fetches the descendants tree with metadata, tagged categories, ordered by rank', async () => {
    fetchMock.mockResolvedValueOnce(categoriesFixture);
    const tree = await listCategories();
    expect(tree.map((node) => node.handle)).toEqual(['mobiles-tablets', 'electronics']);
    expect(tree[1]?.children.map((node) => node.handle)).toEqual(['audio', 'wearables']);
    expect(fetchMock).toHaveBeenCalledWith(
      '/store/product-categories',
      catalogFetchOptions(CACHE_TAGS.categories),
    );
    const [, options] = fetchMock.mock.calls[0] ?? [];
    expect(options.query.include_descendants_tree).toBe(true);
    expect(options.query.fields).toContain('metadata');
  });

  it('returns a child category with its parent handle', async () => {
    fetchMock.mockResolvedValueOnce(categoriesFixture);
    await expect(getCategory('smartphones')).resolves.toMatchObject({
      handle: 'smartphones',
      parent_handle: 'mobiles-tablets',
    });
  });

  it('returns null for an unknown handle', async () => {
    fetchMock.mockResolvedValueOnce(categoriesFixture);
    await expect(getCategory('does-not-exist')).resolves.toBeNull();
  });
});

describe('getCustomer', () => {
  it('returns null without calling Medusa when there is no jwt cookie', async () => {
    await expect(getCustomer()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches /store/customers/me with the bearer token and no-store, and maps the customer', async () => {
    jar.values.set(COOKIES.jwt.name, 'jwt-123');
    fetchMock.mockResolvedValueOnce(customerFixture);
    await expect(getCustomer()).resolves.toEqual({
      id: 'cus_01JD7X4N2B6V8R0Y3T5W7Q9ZCD',
      email: 'layla@stella.test',
      first_name: 'Layla',
      last_name: 'Haddad',
      phone: '+971501234567',
    });
    expect(fetchMock).toHaveBeenCalledWith('/store/customers/me', {
      headers: { authorization: 'Bearer jwt-123' },
      cache: 'no-store',
    });
  });

  it('clears the jwt cookie and returns null on 401', async () => {
    jar.values.set(COOKIES.jwt.name, 'expired');
    fetchMock.mockRejectedValueOnce(new FetchError('Unauthorized', 'Unauthorized', 401));
    await expect(getCustomer()).resolves.toBeNull();
    expect(jar.set).toHaveBeenCalledWith(COOKIES.jwt.name, '', expect.objectContaining({ maxAge: 0 }));
    expect(jar.values.has(COOKIES.jwt.name)).toBe(false);
  });

  it('still returns null on 401 when cookies are read-only (Server Component render)', async () => {
    jar.values.set(COOKIES.jwt.name, 'expired');
    jar.set.mockImplementationOnce(() => {
      throw new Error('Cookies can only be modified in a Server Action or Route Handler.');
    });
    fetchMock.mockRejectedValueOnce(new FetchError('Unauthorized', 'Unauthorized', 401));
    await expect(getCustomer()).resolves.toBeNull();
  });

  it('rethrows other failures', async () => {
    jar.values.set(COOKIES.jwt.name, 'jwt-123');
    fetchMock.mockRejectedValueOnce(new FetchError('Server error', 'Internal Server Error', 500));
    await expect(getCustomer()).rejects.toThrow('Server error');
    expect(jar.set).not.toHaveBeenCalled();
  });
});

describe('getTheme and setTheme', () => {
  it("defaults to 'light'", async () => {
    await expect(getTheme()).resolves.toBe('light');
  });

  it('reads the cookie and falls back to light for an invalid value', async () => {
    jar.values.set(COOKIES.theme.name, 'dark');
    await expect(getTheme()).resolves.toBe('dark');
    jar.values.set(COOKIES.theme.name, 'neon');
    await expect(getTheme()).resolves.toBe('light');
  });

  it('sets the theme cookie with the contract attributes', async () => {
    await expect(setTheme('dark')).resolves.toEqual({ ok: true, data: 'dark' });
    expect(jar.set).toHaveBeenCalledWith(COOKIES.theme.name, 'dark', {
      httpOnly: false,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: COOKIES.theme.maxAgeSeconds,
    });
  });

  it('rejects an invalid theme without touching the cookie', async () => {
    const result = await setTheme('neon' as unknown as 'dark');
    expect(result).toMatchObject({ ok: false, error: { code: 'validation' } });
    expect(jar.set).not.toHaveBeenCalled();
  });
});

describe('stubs', () => {
  it('unimplemented reads throw NotImplementedError', async () => {
    await expect(data.getProduct('x')).rejects.toBeInstanceOf(NotImplementedError);
    await expect(data.getProduct('x')).rejects.toThrow('getProduct is not implemented yet.');
  });

  it('unimplemented actions return the contract error', async () => {
    const expected = { ok: false, error: { code: 'unknown', message: 'Not available yet.' } };
    await expect(data.addToCart({ variantId: 'v', quantity: 1 })).resolves.toEqual(expected);
    await expect(data.placeOrder()).resolves.toEqual(expected);
    await expect(data.login({ email: 'a@b.test', password: 'x' })).resolves.toEqual(expected);
  });

  it('getCart returns null', async () => {
    await expect(data.getCart()).resolves.toBeNull();
  });
});
