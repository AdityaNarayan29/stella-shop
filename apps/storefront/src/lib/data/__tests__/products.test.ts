import { CACHE_TAGS, CATALOG_REVALIDATE_SECONDS, type ProductDetail } from '@stella-shop/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import productsFixture from '@/lib/medusa/mappers/__fixtures__/catalog-products.json';
import auroraFixture from '@/lib/medusa/mappers/__fixtures__/store-product-aurora-x5-smartphone.json';
import categoriesFixture from '@/lib/medusa/mappers/__fixtures__/store-product-categories.json';
import { toProductCard } from '@/lib/medusa/mappers/catalog';
import { type MedusaCategory, toCategoryTree } from '@/lib/medusa/mappers/category';
import { PRODUCT_FIELDS, toProductDetail } from '@/lib/medusa/mappers/product';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ env: { NODE_ENV: 'test' } }));

const fetchMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/medusa/sdk', () => ({ sdk: { client: { fetch: fetchMock } } }));

const REGION_ID = 'reg_01JD7X1Q8M7Q3VQ0Z4E2H5K9AB';
const getRegionMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/regions', () => ({ getRegion: getRegionMock }));

const listCategoriesMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/categories', () => ({ listCategories: listCategoriesMock }));

const listCatalogMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/data/catalog', () => ({ listCatalog: listCatalogMock }));

const { getProduct, listRelatedProducts } = await import('@/lib/data/products');

const tree = toCategoryTree(categoriesFixture.product_categories as MedusaCategory[]);

class FetchError extends Error {
  constructor(
    message: string,
    readonly statusText: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function aurora(): ProductDetail {
  const product = toProductDetail(auroraFixture, tree);
  if (!product) throw new Error('fixture');
  return product;
}

/** A catalog response with `count` cards. */
function catalogWith(count: number) {
  const [card] = productsFixture.products;
  return {
    ...productsFixture,
    products: Array.from({ length: count }, (_, i) =>
      toProductCard({ ...card, id: `prod_${i}`, handle: `p-${i}` }),
    ),
    total: count,
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  getRegionMock.mockReset();
  getRegionMock.mockResolvedValue({ id: REGION_ID });
  listCategoriesMock.mockReset();
  listCategoriesMock.mockResolvedValue(tree);
  listCatalogMock.mockReset();
});

describe('getProduct', () => {
  it('fetches the product by handle for the region with catalog caching and maps it', async () => {
    fetchMock.mockResolvedValueOnce(auroraFixture);
    const product = await getProduct('aurora-x5-smartphone');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/store/products', {
      query: { handle: 'aurora-x5-smartphone', region_id: REGION_ID, fields: PRODUCT_FIELDS, limit: 1 },
      next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.products] },
    });
    expect(product).toEqual(aurora());
    expect(product?.breadcrumbs.map((crumb) => crumb.label)).toEqual([
      'Home',
      'Mobiles & Tablets',
      'Smartphones',
    ]);
  });

  it('returns null for an unknown handle (empty result)', async () => {
    fetchMock.mockResolvedValueOnce({ products: [], count: 0, offset: 0, limit: 1 });
    await expect(getProduct('does-not-exist')).resolves.toBeNull();
  });

  it('rethrows other failures', async () => {
    fetchMock.mockRejectedValueOnce(new FetchError('Server error', 'Internal Server Error', 500));
    await expect(getProduct('aurora-x5-smartphone')).rejects.toThrow('Server error');
  });
});

describe('listRelatedProducts', () => {
  it('asks the catalog for the same category without the product and cuts to `limit`', async () => {
    listCatalogMock.mockResolvedValueOnce(catalogWith(12));
    const product = aurora();
    const cards = await listRelatedProducts(product, 4);
    expect(cards).toHaveLength(4);
    expect(cards[0]?.id).toBe('prod_0');
    expect(listCatalogMock).toHaveBeenCalledWith({
      category: 'smartphones',
      exclude_id: product.id,
      sort: 'featured',
      page: 1,
      page_size: 12,
    });
  });

  it('returns [] for a product without category, without calling the catalog', async () => {
    await expect(listRelatedProducts({ ...aurora(), category: null }, 4)).resolves.toEqual([]);
    await expect(listRelatedProducts(aurora(), 0)).resolves.toEqual([]);
    expect(listCatalogMock).not.toHaveBeenCalled();
  });

  it('returns [] when the catalog answers null', async () => {
    listCatalogMock.mockResolvedValueOnce(null);
    await expect(listRelatedProducts(aurora(), 4)).resolves.toEqual([]);
  });
});
