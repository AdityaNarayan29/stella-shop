import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PaginationLinks, pageEntries } from './PaginationLinks';

const hrefFor = (page: number) => `/account/orders?page=${page}`;

function links() {
  return within(screen.getByRole('navigation', { name: 'Pagination' })).getAllByRole('link');
}

describe('PaginationLinks', () => {
  it('renders real anchors with the hrefs from hrefFor', () => {
    render(<PaginationLinks page={3} pageCount={5} hrefFor={hrefFor} />);

    expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', hrefFor(2));
    expect(screen.getByRole('link', { name: 'Next page' })).toHaveAttribute('href', hrefFor(4));
    for (const page of [1, 2, 3, 4, 5]) {
      const link = screen.getByRole('link', { name: `Page ${page}` });
      expect(link.tagName).toBe('A');
      expect(link).toHaveAttribute('href', hrefFor(page));
    }
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('marks only the current page with aria-current', () => {
    render(<PaginationLinks page={2} pageCount={4} hrefFor={hrefFor} />);

    expect(screen.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    const current = links().filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
  });

  it('omits previous on the first page', () => {
    render(<PaginationLinks page={1} pageCount={3} hrefFor={hrefFor} />);

    expect(screen.queryByRole('link', { name: 'Previous page' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Next page' })).toHaveAttribute('href', hrefFor(2));
  });

  it('omits next on the last page', () => {
    render(<PaginationLinks page={3} pageCount={3} hrefFor={hrefFor} />);

    expect(screen.queryByRole('link', { name: 'Next page' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', hrefFor(2));
  });

  it('collapses distant pages into an ellipsis', () => {
    render(<PaginationLinks page={5} pageCount={10} hrefFor={hrefFor} />);

    const pageNames = links()
      .map((link) => link.getAttribute('aria-label'))
      .filter((name) => name?.startsWith('Page '));
    expect(pageNames).toEqual(['Page 1', 'Page 4', 'Page 5', 'Page 6', 'Page 10']);
    expect(screen.getAllByText('…')).toHaveLength(2);
    expect(pageEntries(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10]);
  });

  it('flips the direction arrows in right-to-left layouts', () => {
    render(<PaginationLinks page={2} pageCount={3} hrefFor={hrefFor} />);

    for (const name of ['Previous page', 'Next page']) {
      const icon = screen.getByRole('link', { name }).querySelector('svg');
      expect(icon).toHaveClass('rtl:rotate-180');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('renders nothing for a single page', () => {
    const { container } = render(<PaginationLinks page={1} pageCount={1} hrefFor={hrefFor} />);
    expect(container).toBeEmptyDOMElement();
  });
});
