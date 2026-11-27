import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { categoriesFixture, TOP_LEVEL_IN_RANK_ORDER } from '@/components/common/__fixtures__/shell';
import { CategoriesMenu } from '../CategoriesMenu';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

const TOP_LEVEL_HREFS = TOP_LEVEL_IN_RANK_ORDER.map((handle) => `/c/${handle}`);

function topLevelLinks(scope: HTMLElement) {
  // hidden: jsdom has no showModal, so the drawer's dialog contents count as inaccessible.
  return within(scope)
    .getAllByRole('link', { hidden: true })
    .filter((link) => TOP_LEVEL_HREFS.includes(link.getAttribute('href') ?? ''));
}

describe('CategoriesMenu', () => {
  it('renders the 8 top-level categories as links in rank order', () => {
    const { container } = render(<CategoriesMenu categories={categoriesFixture} />);

    const nav = container.querySelector('details nav');
    expect(nav).not.toBeNull();
    const links = topLevelLinks(nav as HTMLElement);
    expect(links).toHaveLength(8);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(TOP_LEVEL_HREFS);
    expect(links[0]).toHaveTextContent('Mobiles & Tablets');
    expect(links[7]).toHaveTextContent('Grocery & Pantry');
  });

  it('links each child category to its own page', () => {
    const { container } = render(<CategoriesMenu categories={categoriesFixture} />);

    const nav = container.querySelector('details nav') as HTMLElement;
    expect(within(nav).getByRole('link', { name: 'Smartphones' })).toHaveAttribute('href', '/c/smartphones');
    expect(within(nav).getByRole('link', { name: 'Coffee & Tea' })).toHaveAttribute('href', '/c/beverages');
  });

  it('has a Categories trigger for desktop and for the mobile drawer', () => {
    const { container } = render(<CategoriesMenu categories={categoriesFixture} />);

    expect(container.querySelector('summary')).toHaveTextContent('Categories');
    expect(screen.getByRole('button', { name: 'Categories' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the mobile drawer with the same categories', () => {
    const { container } = render(<CategoriesMenu categories={categoriesFixture} />);

    const drawer = container.querySelector('dialog') as HTMLElement;
    expect(drawer.querySelector('a')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Categories' }));

    expect(screen.getByRole('button', { name: 'Categories' })).toHaveAttribute('aria-expanded', 'true');
    expect(topLevelLinks(drawer).map((link) => link.getAttribute('href'))).toEqual(TOP_LEVEL_HREFS);
  });

  it('opens the drawer from the inline end for the text direction', () => {
    const { container, rerender } = render(<CategoriesMenu categories={categoriesFixture} />);
    expect(container.querySelector('dialog')).toHaveClass('hs-drawer--right');

    rerender(<CategoriesMenu categories={categoriesFixture} dir="rtl" />);
    expect(container.querySelector('dialog')).toHaveClass('hs-drawer--left');
  });

  it('never nests a button inside a link', () => {
    const { container } = render(<CategoriesMenu categories={categoriesFixture} />);
    fireEvent.click(screen.getByRole('button', { name: 'Categories' }));
    expect(container.querySelector('a button, button a')).toBeNull();
  });
});
