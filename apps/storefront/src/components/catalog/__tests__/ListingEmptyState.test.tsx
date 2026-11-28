import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ListingEmptyState } from '../ListingEmptyState';

// Mirrors 1.0.0's EmptyState markup.
vi.mock('@hire-stella/ui', () => ({
  EmptyState: ({
    icon,
    title,
    description,
    action,
  }: {
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
  }) => (
    <div className="hs-empty">
      {icon && <span aria-hidden>{icon}</span>}
      <p className="hs-empty__title">{title}</p>
      {description && <p className="hs-empty__desc">{description}</p>}
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  ),
}));

const categories = [
  { handle: 'electronics', name: 'Electronics' },
  { handle: 'mobiles-tablets', name: 'Mobiles & tablets' },
  { handle: 'home-kitchen', name: 'Home & kitchen' },
];

describe('ListingEmptyState', () => {
  it('no-match: exact copy and a Clear filters link', () => {
    const { container } = render(<ListingEmptyState variant="no-match" clearHref="/c/electronics" />);

    expect(screen.getByText('No products match these filters.')).toHaveClass('hs-empty__title');
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', '/c/electronics');
    expect(container.querySelector('button')).toBeNull();
  });

  it('past-end: exact copy and a Go to page 1 link', () => {
    const { container } = render(
      <ListingEmptyState variant="past-end" firstPageHref="/search?q=pan&sort=newest" />,
    );

    expect(screen.getByText('This page is past the end of the results.')).toHaveClass('hs-empty__title');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Go to page 1' })).toHaveAttribute(
      'href',
      '/search?q=pan&sort=newest',
    );
    expect(container.querySelector('button')).toBeNull();
  });

  it('no-results: exact copy with curly quotes and one link per category', () => {
    const { container } = render(
      <ListingEmptyState variant="no-results" query="zzz" categories={categories} />,
    );

    expect(screen.getByText('No products found for “zzz”.')).toHaveClass('hs-empty__title');
    const list = screen.getByRole('list');
    const links = within(list).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Electronics', '/c/electronics'],
      ['Mobiles & tablets', '/c/mobiles-tablets'],
      ['Home & kitchen', '/c/home-kitchen'],
    ]);
    expect(screen.getAllByRole('link')).toHaveLength(categories.length);
    expect(container.querySelector('button')).toBeNull();
  });

  it('no-results: renders the query as text, not markup', () => {
    render(<ListingEmptyState variant="no-results" query="<b>pan</b>" categories={[]} />);

    expect(screen.getByText('No products found for “<b>pan</b>”.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('search-prompt: asks for a search and renders no links', () => {
    const { container } = render(<ListingEmptyState variant="search-prompt" />);

    expect(screen.getByText('Type a search to find products.')).toHaveClass('hs-empty__title');
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(container.querySelector('a[href^="/p/"]')).toBeNull();
  });
});
