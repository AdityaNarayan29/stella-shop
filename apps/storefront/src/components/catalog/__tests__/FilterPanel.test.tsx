import type { ListingParams } from '@stella-shop/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseListingParams } from '@/lib/search-params';
import { BASE_PATH, emptyFacets, facets } from '../__fixtures__/filter-panel';
import { FilterPanel } from '../FilterPanel';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@hire-stella/ui', async () => (await import('../__fixtures__/filter-panel')).filterPanelUi);

function renderPanel(params: ListingParams = {}, extra: Partial<Parameters<typeof FilterPanel>[0]> = {}) {
  return render(<FilterPanel basePath={BASE_PATH} params={params} facets={facets} {...extra} />);
}

function lastPushedUrl(): string {
  expect(mocks.push).toHaveBeenCalledTimes(1);
  const [url, options] = mocks.push.mock.calls[0] as [string, unknown];
  expect(options).toEqual({ scroll: false });
  return url;
}

describe('FilterPanel', () => {
  beforeEach(() => {
    mocks.push.mockReset();
  });

  describe('brand', () => {
    it('ticking a brand adds it, keeps sort and resets page', () => {
      renderPanel({ brand: ['A'], page: 3, sort: 'price_asc' });

      fireEvent.click(screen.getByRole('checkbox', { name: 'Brisa (4)' }));

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?brand=A&brand=B&sort=price_asc`);
    });

    it('unticking the only brand removes the brand key', () => {
      renderPanel({ brand: ['A'], in_stock: true, page: 2 });

      const aurora = screen.getByRole('checkbox', { name: 'Aurora (12)' });
      expect(aurora).toBeChecked();
      fireEvent.click(aurora);

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?in_stock=1`);
    });

    it('labels brands with their facet counts and checks the selected ones', () => {
      renderPanel({ brand: ['B'] });

      expect(screen.getByRole('checkbox', { name: 'Aurora (12)' })).not.toBeChecked();
      expect(screen.getByRole('checkbox', { name: 'Brisa (4)' })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: 'Cobalt (1)' })).not.toBeChecked();
    });

    it('still renders a checked brand that is missing from the facets, so it can be unticked', () => {
      renderPanel({ brand: ['A', 'zephyr'] });

      const missing = screen.getByRole('checkbox', { name: 'zephyr (0)' });
      expect(missing).toBeChecked();
      fireEvent.click(missing);

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?brand=A`);
    });
  });

  describe('price', () => {
    it('applies min and max on Apply, without page, and not on every keystroke', () => {
      renderPanel({ page: 4, sort: 'newest' });

      fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '100' } });
      fireEvent.change(screen.getByLabelText('Max price'), { target: { value: '500' } });
      expect(mocks.push).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?price_min=100&price_max=500&sort=newest`);
    });

    it('applies on Enter (form submit)', () => {
      renderPanel();

      fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '250' } });
      fireEvent.submit(screen.getByRole('form', { name: 'Filters' }));

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?price_min=250`);
    });

    it('passes min > max through; parseListingParams normalizes it', () => {
      renderPanel();

      fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '500' } });
      fireEvent.change(screen.getByLabelText('Max price'), { target: { value: '100' } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      const url = lastPushedUrl();
      expect(url).toContain('price_min=500');
      expect(url).toContain('price_max=100');
      const query = new URLSearchParams(url.split('?')[1]);
      expect(parseListingParams(query)).toEqual({ price_min: 100, price_max: 500 });
    });

    it('clearing both fields removes the price params', () => {
      renderPanel({ price_min: 100, price_max: 500 });

      expect(screen.getByLabelText('Min price')).toHaveValue(100);
      fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '' } });
      fireEvent.change(screen.getByLabelText('Max price'), { target: { value: '' } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      expect(lastPushedUrl()).toBe(BASE_PATH);
    });

    it('uses the facet range as placeholders', () => {
      renderPanel();

      expect(screen.getByLabelText('Min price')).toHaveAttribute('placeholder', '49');
      expect(screen.getByLabelText('Max price')).toHaveAttribute('placeholder', '4300');
    });

    it('hides the price section when there is no price facet and no price param', () => {
      render(<FilterPanel basePath={BASE_PATH} params={{}} facets={emptyFacets} />);

      expect(screen.queryByLabelText('Min price')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
    });

    it('keeps the price section when a price param is set without a price facet', () => {
      render(<FilterPanel basePath={BASE_PATH} params={{ price_min: 5 }} facets={emptyFacets} />);

      expect(screen.getByLabelText('Min price')).toHaveValue(5);
    });
  });

  describe('availability', () => {
    it.each([
      ['In stock only', 'in_stock=1'],
      ['On sale', 'on_sale=1'],
    ])('ticking %s pushes %s without page', (name, expected) => {
      renderPanel({ page: 2 });

      fireEvent.click(screen.getByRole('checkbox', { name }));

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?${expected}`);
    });

    it.each([
      ['In stock only', { in_stock: true }],
      ['On sale', { on_sale: true }],
    ] as const)('unticking %s removes it', (name, params) => {
      renderPanel({ ...params, sort: 'name_asc' });

      const box = screen.getByRole('checkbox', { name });
      expect(box).toBeChecked();
      fireEvent.click(box);

      expect(lastPushedUrl()).toBe(`${BASE_PATH}?sort=name_asc`);
    });
  });

  describe('category facet', () => {
    it('is not rendered by default', () => {
      renderPanel();

      expect(screen.queryByRole('radiogroup', { name: 'Category' })).toBeNull();
    });

    it('renders with counts and pushes category=<handle>', () => {
      render(
        <FilterPanel
          basePath="/search"
          params={{ q: 'kettle', page: 2 }}
          facets={facets}
          showCategoryFacet
        />,
      );

      const group = screen.getByRole('radiogroup', { name: 'Category' });
      expect(within(group).getByRole('radio', { name: 'All categories' })).toBeChecked();
      fireEvent.click(within(group).getByRole('radio', { name: 'Home & Kitchen (9)' }));

      expect(lastPushedUrl()).toBe('/search?q=kettle&category=home-kitchen');
    });

    it('All categories removes the category', () => {
      render(
        <FilterPanel
          basePath="/search"
          params={{ q: 'kettle', category: 'home-kitchen' }}
          facets={facets}
          showCategoryFacet
        />,
      );

      expect(screen.getByRole('radio', { name: 'Home & Kitchen (9)' })).toBeChecked();
      fireEvent.click(screen.getByRole('radio', { name: 'All categories' }));

      expect(lastPushedUrl()).toBe('/search?q=kettle');
    });
  });

  describe('clear filters', () => {
    it('links to the listing with filters removed, keeping sort and q', () => {
      render(
        <FilterPanel
          basePath="/search"
          params={{ q: 'buds', brand: ['A'], price_min: 10, on_sale: true, sort: 'price_desc', page: 3 }}
          facets={facets}
        />,
      );

      expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
        'href',
        '/search?q=buds&sort=price_desc',
      );
    });

    it('is hidden when no filter is active', () => {
      renderPanel({ sort: 'newest' });

      expect(screen.queryByRole('link', { name: 'Clear filters' })).toBeNull();
    });
  });

  describe('without JavaScript', () => {
    it('is a GET form to basePath with URL-named inputs and hidden q, collection and sort', () => {
      render(
        <FilterPanel
          basePath="/search"
          params={{ q: 'tea', collection: 'featured', sort: 'newest', brand: ['A'], in_stock: true }}
          facets={facets}
          showCategoryFacet
        />,
      );

      const form = screen.getByRole('form', { name: 'Filters' });
      expect(form).toHaveAttribute('method', 'get');
      expect(form).toHaveAttribute('action', '/search');

      const hidden = Array.from(form.querySelectorAll('input[type="hidden"]')).map((input) => [
        input.getAttribute('name'),
        input.getAttribute('value'),
      ]);
      expect(hidden).toEqual([
        ['q', 'tea'],
        ['collection', 'featured'],
        ['sort', 'newest'],
      ]);

      const brand = screen.getByRole('checkbox', { name: 'Aurora (12)' });
      expect(brand).toHaveAttribute('name', 'brand');
      expect(brand).toHaveAttribute('value', 'A');
      expect(screen.getByLabelText('Min price')).toHaveAttribute('name', 'price_min');
      expect(screen.getByLabelText('Max price')).toHaveAttribute('name', 'price_max');
      expect(screen.getByRole('checkbox', { name: 'In stock only' })).toHaveAttribute('name', 'in_stock');
      expect(screen.getByRole('checkbox', { name: 'In stock only' })).toHaveAttribute('value', '1');
      expect(screen.getByRole('checkbox', { name: 'On sale' })).toHaveAttribute('name', 'on_sale');
      expect(screen.getByRole('checkbox', { name: 'On sale' })).toHaveAttribute('value', '1');
      expect(screen.getByRole('radio', { name: 'Home & Kitchen (9)' })).toHaveAttribute('name', 'category');
      expect(screen.getByRole('radio', { name: 'All categories' })).toHaveAttribute('value', '');
    });

    it('keeps a category param as a hidden input when the category facet is not shown', () => {
      renderPanel({ category: 'smartphones' });

      const form = screen.getByRole('form', { name: 'Filters' });
      expect(form.querySelector('input[type="hidden"][name="category"]')).toHaveAttribute(
        'value',
        'smartphones',
      );
    });

    it('shows the Apply filters button in the server render (before hydration)', async () => {
      const { renderToString } = await import('react-dom/server');
      const container = document.createElement('div');
      container.innerHTML = renderToString(<FilterPanel basePath={BASE_PATH} params={{}} facets={facets} />);

      const submit = within(container).getByRole('button', { name: 'Apply filters' });
      expect(submit).toHaveAttribute('type', 'submit');
      expect(submit).not.toHaveClass('hidden');
    });

    it('renders an Apply filters submit button, hidden once hydrated', () => {
      renderPanel();

      const submit = screen.getByRole('button', { name: 'Apply filters', hidden: true });
      expect(submit).toHaveAttribute('type', 'submit');
      expect(submit).toHaveClass('hidden');
    });
  });
});
