import type { ListingParams } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  CATEGORY_BASE,
  emptyCategories,
  noProducts,
  pageTwoOf28,
  pastTheEnd,
  SEARCH_BASE,
} from '../__fixtures__/listing';
import type { FilterDrawerProps } from '../FilterDrawer';
import { activeFilterCount, ListingView, type ListingViewProps } from '../ListingView';
import type { SortSelectProps } from '../SortSelect';

vi.mock('@hire-stella/ui', async () => ({
  ...(await import('@/components/common/__fixtures__/hire-stella-ui')),
  // Mirrors 1.0.0's EmptyState markup.
  EmptyState: ({ title, action }: { title: ReactNode; action?: ReactNode }) => (
    <div className="hs-empty">
      <p className="hs-empty__title">{title}</p>
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  ),
}));

// The client components are covered by their own tests; here they expose the props ListingView passes them.
vi.mock('../FilterDrawer', () => ({
  FilterDrawer: ({ showCategoryFacet, activeCount, basePath, facets }: FilterDrawerProps) => (
    <aside
      aria-label="Filters"
      data-show-category-facet={String(Boolean(showCategoryFacet))}
      data-active-count={activeCount}
      data-base-path={basePath}
      data-brand-facets={facets.brands.length}
    />
  ),
}));

vi.mock('../SortSelect', async (importActual) => ({
  ...(await importActual<typeof import('../SortSelect')>()),
  SortSelect: ({ value, options, hiddenParams }: SortSelectProps) => (
    <div data-testid="sort-select" data-value={value} data-hidden={JSON.stringify(hiddenParams)}>
      {options.map((option) => (
        <a key={option.value} href={option.href}>
          {option.label}
        </a>
      ))}
    </div>
  ),
}));

function renderView(props: Partial<ListingViewProps> & Pick<ListingViewProps, 'params' | 'response'>) {
  return render(<ListingView basePath={CATEGORY_BASE} header={<h1>Mobiles &amp; Tablets</h1>} {...props} />);
}

const filtered: ListingParams = { brand: ['A'], in_stock: true, sort: 'price_asc', page: 2 };

describe('ListingView', () => {
  it('renders the page of cards and pagination hrefs that keep filters and sort', () => {
    renderView({ params: filtered, response: pageTwoOf28 });

    const results = screen.getByRole('region', { name: 'Products' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(4);
    expect(within(results).getByText('Listing Product 25')).toBeInTheDocument();

    const pagination = within(results).getByRole('navigation', { name: 'Pagination' });
    const base = `${CATEGORY_BASE}?brand=A&in_stock=1&sort=price_asc`;
    expect(within(pagination).getByRole('link', { name: 'Page 1' })).toHaveAttribute('href', base);
    expect(within(pagination).getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'href',
      `${base}&page=2`,
    );
    expect(within(pagination).getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(within(pagination).getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', base);
    expect(screen.getByRole('heading', { name: 'Mobiles & Tablets' })).toBeInTheDocument();
  });

  it('pagination without filters uses the bare base path for page 1', () => {
    renderView({ params: { page: 2 }, response: pageTwoOf28 });

    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute('href', CATEGORY_BASE);
    expect(screen.getByRole('link', { name: 'Page 2' })).toHaveAttribute('href', `${CATEGORY_BASE}?page=2`);
  });

  it('sort option hrefs drop page and keep filters; hidden params exclude sort and page', () => {
    renderView({ params: filtered, response: pageTwoOf28 });

    const sort = screen.getByTestId('sort-select');
    expect(sort).toHaveAttribute('data-value', 'price_asc');
    expect(within(sort).getByRole('link', { name: 'Featured' })).toHaveAttribute(
      'href',
      `${CATEGORY_BASE}?brand=A&in_stock=1`,
    );
    expect(within(sort).getByRole('link', { name: 'Newest' })).toHaveAttribute(
      'href',
      `${CATEGORY_BASE}?brand=A&in_stock=1&sort=newest`,
    );
    expect(within(sort).getAllByRole('link')).toHaveLength(5);
    expect(JSON.parse(sort.getAttribute('data-hidden') ?? '')).toEqual([
      ['brand', 'A'],
      ['in_stock', '1'],
    ]);
  });

  it('defaults the sort value to featured', () => {
    renderView({ params: {}, response: pageTwoOf28 });

    expect(screen.getByTestId('sort-select')).toHaveAttribute('data-value', 'featured');
  });

  it('no match with a brand filter: copy, Clear filters href keeping sort, filter panel still shown', () => {
    renderView({ params: { brand: ['A'], sort: 'newest' }, response: noProducts });

    expect(screen.getByText('No products match these filters.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      `${CATEGORY_BASE}?sort=newest`,
    );
    expect(screen.getByRole('complementary', { name: 'Filters' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('search with no results and no filters: query copy and category links, no filter panel', () => {
    renderView({
      basePath: SEARCH_BASE,
      params: { q: 'zzz' },
      response: noProducts,
      showCategoryFacet: true,
      emptyCategories,
    });

    expect(screen.getByText('No products found for “zzz”.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Electronics' })).toHaveAttribute('href', '/c/electronics');
    expect(screen.getByRole('link', { name: 'Mobiles & Tablets' })).toHaveAttribute(
      'href',
      '/c/mobiles-tablets',
    );
    expect(screen.queryByRole('complementary', { name: 'Filters' })).not.toBeInTheDocument();
  });

  it('search with no results but a filter shows the no-match state', () => {
    renderView({ basePath: SEARCH_BASE, params: { q: 'zzz', on_sale: true }, response: noProducts });

    expect(screen.getByText('No products match these filters.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      `${SEARCH_BASE}?q=zzz`,
    );
  });

  it('page past the end: copy and a Go to page 1 href without page, filter panel still shown', () => {
    renderView({ params: { in_stock: true, page: 9 }, response: pastTheEnd });

    expect(screen.getByText('This page is past the end of the results.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to page 1' })).toHaveAttribute(
      'href',
      `${CATEGORY_BASE}?in_stock=1`,
    );
    expect(screen.getByRole('complementary', { name: 'Filters' })).toBeInTheDocument();
  });

  it('no products, no query and no filters: plain no-match copy without a Clear filters link', () => {
    renderView({ params: {}, response: noProducts });

    expect(screen.getByText('No products match these filters.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('forwards showCategoryFacet, basePath, facets and the active count to the filter panel', () => {
    const { unmount } = renderView({
      basePath: SEARCH_BASE,
      params: { q: 'phone', brand: ['A', 'B'], price_min: 10, price_max: 99, on_sale: true },
      response: pageTwoOf28,
      showCategoryFacet: true,
    });

    const panel = screen.getByRole('complementary', { name: 'Filters' });
    expect(panel).toHaveAttribute('data-show-category-facet', 'true');
    expect(panel).toHaveAttribute('data-base-path', SEARCH_BASE);
    expect(panel).toHaveAttribute('data-brand-facets', '3');
    expect(panel).toHaveAttribute('data-active-count', '4');
    unmount();

    renderView({ params: {}, response: pageTwoOf28 });
    expect(screen.getByRole('complementary', { name: 'Filters' })).toHaveAttribute(
      'data-show-category-facet',
      'false',
    );
  });
});

describe('activeFilterCount', () => {
  it('counts each brand, price once, in stock and on sale', () => {
    expect(activeFilterCount({})).toBe(0);
    expect(activeFilterCount({ q: 'x', sort: 'newest', page: 3, category: 'audio' })).toBe(0);
    expect(activeFilterCount({ price_max: 50 })).toBe(1);
    expect(activeFilterCount({ brand: ['A', 'B', 'C'], price_min: 1, price_max: 2, in_stock: true })).toBe(5);
    expect(activeFilterCount({ on_sale: true, in_stock: true })).toBe(2);
  });
});
