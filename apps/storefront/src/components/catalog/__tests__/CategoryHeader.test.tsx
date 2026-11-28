import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  grocery,
  mobilesChildren,
  mobilesParent,
  mobilesTablets,
  smartphones,
} from '../__fixtures__/category-header';
import { CategoryHeader, formatProductCount } from '../CategoryHeader';

// The shared stand-in has no Breadcrumbs, so add one reproducing @hire-stella/ui 1.0.0 markup: a
// `nav[aria-label=Breadcrumb]` list where the last item is a `span[aria-current=page]` and others are `<a href>`.
vi.mock('@hire-stella/ui', async () => {
  const shared = await import('@/components/common/__fixtures__/hire-stella-ui');
  function Breadcrumbs({ items }: { items: Array<{ label: ReactNode; href?: string }> }) {
    return (
      <nav aria-label="Breadcrumb" className="hs-crumbs">
        <ol>
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: mirrors the library, which keys by index.
              <li key={index}>
                {last || !item.href ? (
                  <span aria-current={last ? 'page' : undefined}>{item.label}</span>
                ) : (
                  <a href={item.href}>{item.label}</a>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    );
  }
  return { ...shared, Breadcrumbs };
});

function breadcrumbs() {
  return screen.getByRole('navigation', { name: 'Breadcrumb' });
}

describe('CategoryHeader', () => {
  it('links Home and the parent in the breadcrumbs of a subcategory, with the current item not a link', () => {
    render(<CategoryHeader category={smartphones} parent={mobilesParent} total={12} />);

    const nav = breadcrumbs();
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Home', '/'],
      ['Mobiles & Tablets', '/c/mobiles-tablets'],
    ]);
    const current = within(nav).getByText('Smartphones');
    expect(current.closest('a')).toBeNull();
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(
      within(nav)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Home', 'Mobiles & Tablets', 'Smartphones']);
  });

  it('reads Home / Name for a top-level category', () => {
    render(<CategoryHeader category={mobilesTablets} parent={null} total={28} />);

    const nav = breadcrumbs();
    expect(
      within(nav)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Home', 'Mobiles & Tablets']);
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/']);
  });

  it('renders subcategory chips as links to each child, in child order', () => {
    render(<CategoryHeader category={mobilesTablets} parent={null} total={28} />);

    const chips = within(screen.getByRole('navigation', { name: 'Subcategories' })).getAllByRole('link');
    expect(chips.map((chip) => chip.tagName)).toEqual(['A', 'A', 'A']);
    expect(chips.map((chip) => chip.getAttribute('href'))).toEqual(
      mobilesChildren.map(({ handle }) => `/c/${handle}`),
    );
    expect(chips.map((chip) => chip.textContent)).toEqual(mobilesChildren.map(({ name }) => name));
    for (const chip of chips) expect(chip).toHaveClass('hs-chip');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders no chips for a leaf subcategory or a top-level category without children', () => {
    const { unmount } = render(<CategoryHeader category={smartphones} parent={mobilesParent} total={3} />);
    expect(screen.queryByRole('navigation', { name: 'Subcategories' })).not.toBeInTheDocument();
    unmount();

    render(<CategoryHeader category={grocery} parent={null} total={17} />);
    expect(screen.queryByRole('navigation', { name: 'Subcategories' })).not.toBeInTheDocument();
  });

  it.each([
    [28, '28 products'],
    [1, '1 product'],
    [0, '0 products'],
  ])('shows the result count %i as "%s"', (total, text) => {
    render(<CategoryHeader category={mobilesTablets} parent={null} total={total} />);

    expect(screen.getByText(text, { exact: true })).toBeInTheDocument();
    expect(formatProductCount(total)).toBe(text);
  });

  it('renders exactly one h1 with the category name in the display font', () => {
    render(<CategoryHeader category={smartphones} parent={mobilesParent} total={3} />);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/^Smartphones$/);
    expect(headings[0]).toHaveClass('font-display');
  });

  it('wraps chips and uses no physical left/right utilities', () => {
    const { container } = render(<CategoryHeader category={mobilesTablets} parent={null} total={28} />);

    expect(within(screen.getByRole('navigation', { name: 'Subcategories' })).getByRole('list')).toHaveClass(
      'flex-wrap',
    );
    expect(container.innerHTML).not.toMatch(/(?:^|[\s":])-?(?:ml|mr|pl|pr|left|right)-/);
  });
});
