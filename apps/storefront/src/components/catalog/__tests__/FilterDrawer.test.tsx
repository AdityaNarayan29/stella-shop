import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE_PATH, facets } from '../__fixtures__/filter-panel';
import { FilterDrawer } from '../FilterDrawer';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@hire-stella/ui', async () => (await import('../__fixtures__/filter-panel')).filterPanelUi);

function renderDrawer(activeCount = 0) {
  return render(
    <FilterDrawer basePath={BASE_PATH} params={{ brand: ['A'] }} facets={facets} activeCount={activeCount} />,
  );
}

function filtersButton(): HTMLElement {
  return screen.getByRole('button', { name: /^Filters/ });
}

describe('FilterDrawer', () => {
  beforeEach(() => {
    mocks.push.mockReset();
  });

  afterEach(() => {
    document.dir = '';
  });

  it('renders the panel inline as a sidebar shown only from lg', () => {
    renderDrawer();

    const sidebar = screen.getByRole('complementary', { name: 'Filters' });
    expect(sidebar).toHaveClass('hidden', 'lg:block');
    expect(within(sidebar).getByRole('form', { name: 'Filters' })).toBeInTheDocument();
  });

  it('shows the Filters button only below lg, with no badge when nothing is active', () => {
    const { container } = renderDrawer(0);

    expect(filtersButton().closest('.lg\\:hidden')).not.toBeNull();
    expect(filtersButton()).toHaveAccessibleName('Filters');
    expect(container.querySelector('.hs-badge')).toBeNull();
  });

  it('shows the active filter count in a badge', () => {
    renderDrawer(3);

    expect(filtersButton()).toHaveAccessibleName('Filters, 3 active');
    expect(within(filtersButton()).getByText('3')).toHaveClass('hs-badge');
  });

  it('opens a Filters dialog containing the panel, which works and closes', () => {
    renderDrawer(1);

    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
    fireEvent.click(filtersButton());

    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(filtersButton()).toHaveAttribute('aria-expanded', 'true');
    const aurora = within(dialog).getByRole('checkbox', { name: 'Aurora (12)' });
    expect(aurora).toBeChecked();
    fireEvent.click(aurora);
    expect(mocks.push).toHaveBeenCalledWith(BASE_PATH, { scroll: false });

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
  });

  it('opens from the right for ltr', () => {
    document.dir = 'ltr';
    renderDrawer();

    fireEvent.click(filtersButton());

    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveClass('hs-drawer--right');
  });

  it('opens from the left for rtl', () => {
    document.dir = 'rtl';
    renderDrawer();

    fireEvent.click(filtersButton());

    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveClass('hs-drawer--left');
  });
});
