import { CACHE_TAGS, CATALOG_REVALIDATE_SECONDS } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import emptyFixture from '@/lib/medusa/mappers/__fixtures__/catalog-empty.json';
import productsFixture from '@/lib/medusa/mappers/__fixtures__/catalog-products.json';
import { toCatalogResponse } from '@/lib/medusa/mappers/catalog';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const REGION_ID = 'reg_01JD7X1Q8M7Q3VQ0Z4E2H5K9AB';
const getRegionMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/regions', () => ({ getRegion: getRegionMock }));

const { listCatalog } = await import('@/lib/data/catalog');
const { listCollectionProducts, listSaleProducts } = await import('@/lib/data/collections');

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const notFound = () => new FetchError('Collection not found', 'Not Found', 404);
const serverError = () => new FetchError('Server error', 'Internal Server Error', 500);

/** A response with `count` copies of the sale card, as the route would return for a larger page. */
function manyProducts(count: number) {
  const [card] = productsFixture.products;
  return {
    ...productsFixture,
    products: Array.from({ length: count }, (_, i) => ({ ...card, id: `prod_${i}`, handle: `p-${i}` })),
    total: count,
  };
}

function lastCall(): [string, { query: Record<string, unknown>; next: unknown }] {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) throw new Error('fetch was not called');
  return call as [string, { query: Record<string, unknown>; next: unknown }];
}

beforeEach(() => {
  fetchMock.mockReset();
  getRegionMock.mockReset();
  getRegionMock.mockResolvedValue({ id: REGION_ID });
});

describe('listCatalog', () => {
  it('fetches the catalog route with the region id and catalog caching, and maps the response', async () => {
    fetchMock.mockResolvedValueOnce(productsFixture);
    const result = await listCatalog({ category: 'electronics', brand: ['Halo Audio'], in_stock: true });
    expect(result).toEqual(toCatalogResponse(productsFixture));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/store/catalog/products', {
      query: { region_id: REGION_ID, category: 'electronics', brand: ['Halo Audio'], in_stock: '1' },
      next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.products] },
    });
    expect(lastCall()[1].next).toEqual({ revalidate: 60, tags: ['products'] });
  });

  it('maps an empty result', async () => {
    fetchMock.mockResolvedValueOnce(emptyFixture);
    await expect(listCatalog({ q: 'nothing' })).resolves.toMatchObject({
      products: [],
      total: 0,
      facets: { price: null },
    });
  });

  it('returns null on 404', async () => {
    fetchMock.mockRejectedValueOnce(notFound());
    await expect(listCatalog({ category: 'does-not-exist' })).resolves.toBeNull();
  });

  it('rethrows other failures', async () => {
    fetchMock.mockRejectedValueOnce(serverError());
    await expect(listCatalog({})).rejects.toThrow('Server error');
  });
});

describe('listCollectionProducts', () => {
  it('requests the collection in featured order with the smallest page size and collection tags', async () => {
    fetchMock.mockResolvedValueOnce(manyProducts(12));
    const cards = await listCollectionProducts('featured', 8);
    expect(cards).toHaveLength(8);
    const [path, options] = lastCall();
    expect(path).toBe('/store/catalog/products');
    expect(options.query).toEqual({
      region_id: REGION_ID,
      collection: 'featured',
      sort: 'featured',
      page: '1',
      page_size: '12',
    });
    expect(options.next).toEqual({
      revalidate: CATALOG_REVALIDATE_SECONDS,
      tags: [CACHE_TAGS.products, CACHE_TAGS.collections],
    });
  });

  it('picks page sizes 24 and 48 for larger limits', async () => {
    fetchMock.mockResolvedValue(emptyFixture);
    await listCollectionProducts('new-arrivals', 13);
    expect(lastCall()[1].query.page_size).toBe('24');
    await listCollectionProducts('new-arrivals', 30);
    expect(lastCall()[1].query.page_size).toBe('48');
    await listCollectionProducts('new-arrivals', 100);
    expect(lastCall()[1].query.page_size).toBe('48');
  });

  it('returns [] for an unknown collection', async () => {
    fetchMock.mockRejectedValueOnce(notFound());
    await expect(listCollectionProducts('nope', 8)).resolves.toEqual([]);
  });

  it('rethrows other failures', async () => {
    fetchMock.mockRejectedValueOnce(serverError());
    await expect(listCollectionProducts('featured', 8)).rejects.toThrow('Server error');
  });
});

describe('listSaleProducts', () => {
  it('requests on_sale "1" in featured order and returns at most `limit` cards', async () => {
    fetchMock.mockResolvedValueOnce(manyProducts(12));
    const cards = await listSaleProducts(8);
    expect(cards).toHaveLength(8);
    const [, options] = lastCall();
    expect(options.query).toEqual({
      region_id: REGION_ID,
      on_sale: '1',
      sort: 'featured',
      page: '1',
      page_size: '12',
    });
    expect(options.next).toEqual({ revalidate: 60, tags: ['products', 'collections'] });
  });

  it('returns [] without fetching for limit 0', async () => {
    await expect(listSaleProducts(0)).resolves.toEqual([]);
    await expect(listCollectionProducts('featured', 0)).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getRegionMock).not.toHaveBeenCalled();
  });
});
