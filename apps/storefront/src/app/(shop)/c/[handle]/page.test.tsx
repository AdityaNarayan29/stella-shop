import type { CatalogResponse, CategoryNode } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { HTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  mobilesChildren,
  mobilesTablets,
  smartphones,
} from '@/components/catalog/__fixtures__/category-header';
import { pageTwoOf28 } from '@/components/catalog/__fixtures__/listing';
import type { FilterDrawerProps } from '@/components/catalog/FilterDrawer';
import CategoryLoading from './loading';
import CategoryPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({
  getCategory: vi.fn(),
  listCatalog: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('NEXT_HTTP_ERROR_FALLBACK;404');
  }),
}));

vi.mock('@/lib/data', () => ({ getCategory: mocks.getCategory, listCatalog: mocks.listCatalog }));
vi.mock('next/navigation', () => ({
  notFound: mocks.notFound,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('@hire-stella/ui', async () => ({
  ...(await import('@/components/common/__fixtures__/hire-stella-ui')),
  // Mirrors 1.0.0's Breadcrumbs: links for all but the last item, which is the current page.
  Breadcrumbs: ({ items }: { items: Array<{ label: ReactNode; href?: string }> }) => (
    <nav aria-label="Breadcrumb">
      <ol>
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: mirrors the library, which keys by index.
          <li key={index}>
            {item.href ? <a href={item.href}>{item.label}</a> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  ),
  EmptyState: ({ title, action }: { title: ReactNode; action?: ReactNode }) => (
    <div className="hs-empty">
      <p>{title}</p>
      {action}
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
// Client leaves have their own tests; here they only need to render.
vi.mock('@/components/catalog/FilterDrawer', () => ({
  FilterDrawer: ({ basePath }: FilterDrawerProps) => <aside aria-label="Filters" data-base-path={basePath} />,
}));
vi.mock('@/components/catalog/SortSelect', async (importActual) => ({
  ...(await importActual<typeof import('@/components/catalog/SortSelect')>()),
  SortSelect: () => <div data-testid="sort-select" />,
}));

const describedMobiles: CategoryNode = { ...mobilesTablets, description: 'Phones, tablets and accessories.' };
const tree: CategoryNode[] = [describedMobiles, ...mobilesChildren];

const firstPage: CatalogResponse = { ...pageTwoOf28, page: 1 };

function props(handle: string, query = '') {
  const searchParams: Record<string, string | string[]> = {};
  for (const [key, value] of new URLSearchParams(query)) {
    const existing = searchParams[key];
    searchParams[key] = existing === undefined ? value : [...[existing].flat(), value];
  }
  return { params: Promise.resolve({ handle }), searchParams: Promise.resolve(searchParams) };
}

async function renderPage(handle: string, query = '') {
  return render(await CategoryPage(props(handle, query)));
}

describe('/c/[handle] category page', () => {
  beforeEach(() => {
    mocks.getCategory
      .mockReset()
      .mockImplementation(async (handle: string) => tree.find((node) => node.handle === handle) ?? null);
    mocks.listCatalog.mockReset().mockResolvedValue(firstPage);
    mocks.notFound.mockClear();
  });

  it('calls notFound() for an unknown handle without listing the catalog', async () => {
    await expect(CategoryPage(props('no-such-category'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
    expect(mocks.listCatalog).not.toHaveBeenCalled();
  });

  it('calls notFound() when the catalog reports the category missing', async () => {
    mocks.listCatalog.mockResolvedValue(null);

    await expect(CategoryPage(props('mobiles-tablets'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it('lists the catalog with the category and every filter from the URL, never q or collection', async () => {
    await renderPage(
      'mobiles-tablets',
      'q=phone&collection=featured&category=grocery&brand=Aurora&brand=Nimbus&price_min=100&price_max=50' +
        '&in_stock=1&on_sale=true&sort=price_desc&page=2',
    );

    expect(mocks.listCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.listCatalog).toHaveBeenCalledWith({
      category: 'mobiles-tablets',
      page_size: 24,
      page: 2,
      sort: 'price_desc',
      brand: ['Aurora', 'Nimbus'],
      price_min: 50,
      price_max: 100,
      in_stock: true,
      on_sale: true,
    });
  });

  it('renders garbage params without throwing and drops them from the catalog query', async () => {
    await renderPage('mobiles-tablets', 'sort=foo&page=0&price_min=-1');

    expect(mocks.listCatalog).toHaveBeenCalledWith({ category: 'mobiles-tablets', page_size: 24 });
    expect(screen.getByRole('heading', { level: 1, name: 'Mobiles & Tablets' })).toBeInTheDocument();
  });

  it('renders the top-level header, chips and listing with category hrefs', async () => {
    await renderPage('mobiles-tablets');

    const crumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getAllByRole('listitem');
    expect(crumbs.map((item) => item.textContent)).toEqual(['Home', 'Mobiles & Tablets']);
    expect(screen.getByText('28 products')).toBeInTheDocument();
    const chips = within(screen.getByRole('navigation', { name: 'Subcategories' })).getAllByRole('link');
    expect(chips.map((chip) => chip.getAttribute('href'))).toEqual([
      '/c/smartphones',
      '/c/tablets',
      '/c/mobile-accessories',
    ]);
    expect(screen.getByRole('complementary', { name: 'Filters' })).toHaveAttribute(
      'data-base-path',
      '/c/mobiles-tablets',
    );
    expect(screen.getByText('Listing Product 25')).toBeInTheDocument();
  });

  it('shows breadcrumbs Home / Parent / Child for a subcategory', async () => {
    mocks.listCatalog.mockResolvedValue({
      ...firstPage,
      category: {
        id: smartphones.id,
        handle: 'smartphones',
        name: 'Smartphones',
        parent_handle: 'mobiles-tablets',
      },
    });
    await renderPage('smartphones');

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const items = within(nav).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Home', 'Mobiles & Tablets', 'Smartphones']);
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: 'Mobiles & Tablets' })).toHaveAttribute(
      'href',
      '/c/mobiles-tablets',
    );
    expect(within(nav).getByText('Smartphones')).toHaveAttribute('aria-current', 'page');
    expect(mocks.listCatalog).toHaveBeenCalledWith({ category: 'smartphones', page_size: 24 });
  });
});

describe('/c/[handle] generateMetadata', () => {
  beforeEach(() => {
    mocks.getCategory
      .mockReset()
      .mockImplementation(async (handle: string) => tree.find((node) => node.handle === handle) ?? null);
  });

  it('keeps filters and sort out of the canonical URL', async () => {
    const metadata = await generateMetadata(props('mobiles-tablets', 'sort=price_asc&brand=X'));

    expect(metadata.alternates?.canonical).toBe('/c/mobiles-tablets');
  });

  it('adds ?page=N to the canonical URL past page 1 only', async () => {
    expect((await generateMetadata(props('mobiles-tablets', 'page=2'))).alternates?.canonical).toBe(
      '/c/mobiles-tablets?page=2',
    );
    expect((await generateMetadata(props('mobiles-tablets', 'page=1'))).alternates?.canonical).toBe(
      '/c/mobiles-tablets',
    );
  });

  it('uses the category name as title, its description, and allows indexing', async () => {
    const metadata = await generateMetadata(props('mobiles-tablets'));

    expect(metadata.title).toBe('Mobiles & Tablets');
    expect(metadata.description).toBe('Phones, tablets and accessories.');
    expect(metadata.robots).toEqual({ index: true });
    expect(metadata.openGraph).toMatchObject({ url: '/c/mobiles-tablets' });
  });

  it('omits the description when the category has none', async () => {
    const metadata = await generateMetadata(props('smartphones'));

    expect(metadata.title).toBe('Smartphones');
    expect(metadata).not.toHaveProperty('description');
  });

  it('returns no metadata for an unknown handle and leaves the 404 to the page', async () => {
    expect(await generateMetadata(props('no-such-category'))).toEqual({});
    expect(mocks.notFound).not.toHaveBeenCalled();
  });
});

describe('/c/[handle] loading', () => {
  it('renders a status, header and sidebar placeholders and a 24-card grid, 2 columns on mobile', () => {
    render(<CategoryLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading products');
    expect(screen.getByTestId('header-skeleton')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar-skeleton')).toBeInTheDocument();
    const grid = screen.getByTestId('grid-skeleton');
    expect(grid.children).toHaveLength(24);
    expect(grid).toHaveClass('grid-cols-2');
  });
});
