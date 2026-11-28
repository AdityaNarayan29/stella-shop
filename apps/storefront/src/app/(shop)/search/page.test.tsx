import type { CatalogQuery, CatalogResponse, CategoryNode } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { HTMLAttributes, ImgHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { noProducts, pageTwoOf28 } from '@/components/catalog/__fixtures__/listing';
import type { FilterDrawerProps } from '@/components/catalog/FilterDrawer';
import SearchLoading from './loading';
import SearchPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({
  listCatalog: vi.fn<(query: Omit<CatalogQuery, 'region_id'>) => Promise<CatalogResponse | null>>(),
  listCategories: vi.fn<() => Promise<CategoryNode[]>>(),
  getCategory: vi.fn<(handle: string) => Promise<CategoryNode | null>>(),
}));

vi.mock('@/lib/data', () => ({
  listCatalog: mocks.listCatalog,
  listCategories: mocks.listCategories,
  getCategory: mocks.getCategory,
}));
vi.mock('@hire-stella/ui', async () => ({
  ...(await import('@/components/common/__fixtures__/hire-stella-ui')),
  EmptyState: ({ title, action }: { title: ReactNode; action?: ReactNode }) => (
    <div className="hs-empty">
      <p className="hs-empty__title">{title}</p>
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  ),
  Skeleton: ({
    width: _width,
    height: _height,
    radius: _radius,
    className,
    ...rest
  }: HTMLAttributes<HTMLSpanElement> & { width?: unknown; height?: unknown; radius?: unknown }) => (
    <span className={`hs-skeleton ${className ?? ''}`} {...rest} />
  ),
}));
// Client components have their own tests; here they only expose the props the page passes down.
vi.mock('@/components/catalog/FilterDrawer', () => ({
  FilterDrawer: ({ showCategoryFacet, basePath }: FilterDrawerProps) => (
    <aside
      aria-label="Filters"
      data-show-category-facet={String(showCategoryFacet)}
      data-base-path={basePath}
    />
  ),
}));
vi.mock('@/components/catalog/SortSelect', async (importActual) => ({
  ...(await importActual<typeof import('@/components/catalog/SortSelect')>()),
  SortSelect: () => <div data-testid="sort-select" />,
}));
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized: _unoptimized,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { src: string; fill?: boolean; unoptimized?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} {...rest} />
  ),
}));

const TOP_LEVEL = [
  ['electronics', 'Electronics'],
  ['mobiles-tablets', 'Mobiles & Tablets'],
  ['home-kitchen', 'Home & Kitchen'],
  ['fashion', 'Fashion'],
  ['beauty', 'Beauty'],
  ['sports-outdoors', 'Sports & Outdoors'],
  ['toys-baby', 'Toys & Baby'],
  ['grocery', 'Grocery'],
] as const;

function categoryNode(handle: string, name: string, rank: number): CategoryNode {
  return {
    id: `pcat_${handle}`,
    handle,
    name,
    description: null,
    image: null,
    rank,
    parent_handle: null,
    children: [],
  };
}

const categories = TOP_LEVEL.map(([handle, name], rank) => categoryNode(handle, name, rank));

type Params = Record<string, string | string[]>;

async function renderPage(params: Params) {
  return render(await SearchPage({ searchParams: Promise.resolve(params) }));
}

beforeEach(() => {
  mocks.listCatalog.mockReset().mockResolvedValue(pageTwoOf28);
  mocks.listCategories.mockReset().mockResolvedValue(categories);
  mocks.getCategory
    .mockReset()
    .mockImplementation(async (handle) => categories.find((category) => category.handle === handle) ?? null);
});

describe('/search page', () => {
  it('whitespace-only q shows the prompt without calling listCatalog', async () => {
    await renderPage({ q: '   ' });

    expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toBeInTheDocument();
    expect(screen.getByText('Type a search to find products.')).toBeInTheDocument();
    expect(mocks.listCatalog).not.toHaveBeenCalled();
  });

  it('a query lists results with the query title, count and /search listing', async () => {
    await renderPage({ q: 'pan' });

    expect(mocks.listCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.listCatalog).toHaveBeenCalledWith({ q: 'pan', page_size: 24 });
    expect(screen.getByRole('heading', { level: 1, name: 'Results for “pan”' })).toBeInTheDocument();
    expect(screen.getByText('28 products')).toBeInTheDocument();
    expect(screen.getByText('Listing Product 25')).toBeInTheDocument();
    const filters = screen.getByRole('complementary', { name: 'Filters' });
    expect(filters).toHaveAttribute('data-show-category-facet', 'true');
    expect(filters).toHaveAttribute('data-base-path', '/search');
  });

  it.each([
    [{ collection: 'featured' }, 'Featured', { collection: 'featured' }],
    [{ collection: 'new-arrivals' }, 'New arrivals', { collection: 'new-arrivals' }],
    [{ on_sale: '1' }, 'On sale', { on_sale: true }],
  ])('%o lists with the title %s', async (params, title, query) => {
    await renderPage(params);

    expect(mocks.listCatalog).toHaveBeenCalledWith({ ...query, page_size: 24 });
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it('an unknown collection alone is dropped and shows the prompt', async () => {
    await renderPage({ collection: 'bogus' });

    expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toBeInTheDocument();
    expect(mocks.listCatalog).not.toHaveBeenCalled();
  });

  it('q takes priority over collection for the title and both reach the query', async () => {
    await renderPage({ q: 'lamp', collection: 'featured', on_sale: '1' });

    expect(mocks.listCatalog).toHaveBeenCalledWith({
      q: 'lamp',
      collection: 'featured',
      on_sale: true,
      page_size: 24,
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Results for “lamp”' })).toBeInTheDocument();
  });

  it('a 150-character q is sent as 100 characters', async () => {
    await renderPage({ q: 'a'.repeat(150) });

    const query = mocks.listCatalog.mock.calls[0]?.[0];
    expect(query?.q).toBe('a'.repeat(100));
  });

  it('no results for q: empty state with links to the 8 categories', async () => {
    mocks.listCatalog.mockResolvedValue(noProducts);
    await renderPage({ q: 'zzz' });

    expect(screen.getByText('No products found for “zzz”.')).toBeInTheDocument();
    expect(screen.getByText('0 products')).toBeInTheDocument();
    const links = within(screen.getByRole('list')).getAllByRole('link');
    expect(links).toHaveLength(8);
    expect(links[0]).toHaveAttribute('href', '/c/electronics');
    expect(screen.getByRole('link', { name: 'Grocery' })).toHaveAttribute('href', '/c/grocery');
  });

  it('a single result reads "1 product"', async () => {
    mocks.listCatalog.mockResolvedValue({
      ...pageTwoOf28,
      products: pageTwoOf28.products.slice(0, 1),
      total: 1,
    });
    await renderPage({ q: 'aurora' });

    expect(screen.getByText('1 product')).toBeInTheDocument();
  });

  it('an unknown category with q is dropped: re-runs without it and renders results', async () => {
    mocks.listCatalog.mockImplementation(async (query) => (query.category ? null : pageTwoOf28));
    await renderPage({ q: 'pan', category: 'nope' });

    expect(mocks.listCatalog).toHaveBeenCalledTimes(2);
    expect(mocks.listCatalog).toHaveBeenNthCalledWith(1, { q: 'pan', category: 'nope', page_size: 24 });
    expect(mocks.listCatalog).toHaveBeenNthCalledWith(2, { q: 'pan', page_size: 24 });
    expect(screen.getByRole('heading', { level: 1, name: 'Results for “pan”' })).toBeInTheDocument();
    expect(screen.getByText('Listing Product 25')).toBeInTheDocument();
  });

  it('a known category alone is titled with its name', async () => {
    await renderPage({ category: 'home-kitchen' });

    expect(mocks.listCatalog).toHaveBeenCalledWith({ category: 'home-kitchen', page_size: 24 });
    expect(screen.getByRole('heading', { level: 1, name: 'Home & Kitchen' })).toBeInTheDocument();
  });

  it('an unknown category alone falls back to the prompt', async () => {
    mocks.listCatalog.mockResolvedValue(null);
    await renderPage({ category: 'nope' });

    expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toBeInTheDocument();
    expect(mocks.listCatalog).toHaveBeenCalledTimes(1);
  });
});

describe('/search generateMetadata', () => {
  it('is noindex, follow and titled like the h1', async () => {
    const metadata = await generateMetadata({ searchParams: Promise.resolve({ q: 'pan' }) });

    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.title).toBe('Results for “pan”');
  });

  it('the prompt is titled Search and still noindex', async () => {
    const metadata = await generateMetadata({ searchParams: Promise.resolve({}) });

    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.title).toBe('Search');
    expect(mocks.listCatalog).not.toHaveBeenCalled();
  });

  it('collection lists use the collection title', async () => {
    const metadata = await generateMetadata({
      searchParams: Promise.resolve({ collection: 'new-arrivals' }),
    });

    expect(metadata.title).toBe('New arrivals');
  });
});

describe('/search loading', () => {
  it('announces loading and shows grid skeletons', () => {
    render(<SearchLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading products');
    expect(within(screen.getByTestId('grid-skeleton')).getAllByRole('listitem')).toHaveLength(8);
  });
});
