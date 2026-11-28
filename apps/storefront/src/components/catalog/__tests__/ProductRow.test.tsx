import { routes } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { multiVariantCard, outOfStockCard, saleSingleVariantCard } from '../__fixtures__/cards';
import { ProductRow } from '../ProductRow';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized: _unoptimized,
    preload: _preload,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    unoptimized?: boolean;
    preload?: boolean;
    fill?: boolean;
  }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} {...rest} />
  ),
}));

const products = [saleSingleVariantCard, multiVariantCard, outOfStockCard];
const featuredHref = routes.collection('featured');

describe('ProductRow', () => {
  it('renders a region named by its h2 heading, the products in a grid and a View all link', () => {
    render(<ProductRow title="Featured" viewAllHref={featuredHref} products={products} />);

    const region = screen.getByRole('region', { name: 'Featured' });
    expect(region.tagName).toBe('SECTION');
    expect(within(region).getByRole('heading', { level: 2, name: 'Featured' })).toBeInTheDocument();

    const viewAll = within(region).getByRole('link', { name: 'View all Featured' });
    expect(featuredHref).toBe('/search?collection=featured');
    expect(viewAll).toHaveAttribute('href', featuredHref);
    expect(viewAll).toHaveTextContent('View all');
    expect(viewAll.querySelector('button')).toBeNull();
    const arrow = viewAll.querySelector('svg');
    expect(arrow).toHaveAttribute('aria-hidden', 'true');
    expect(arrow).toHaveAttribute('stroke-width', '1.5');
    expect(arrow).toHaveClass('rtl:rotate-180');

    const list = within(region).getByRole('list');
    expect(list).toHaveClass('grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });

  it('renders an h3 with headingLevel 3', () => {
    render(<ProductRow title="Featured" products={products} headingLevel={3} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Featured' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('renders no View all link without viewAllHref', () => {
    render(<ProductRow title="Featured" products={products} />);

    expect(screen.queryByRole('link', { name: /view all/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('passes renderQuickAdd through to the cards', () => {
    const renderQuickAdd = vi.fn(() => <button type="button">Add to bag</button>);
    render(<ProductRow title="Featured" products={products} renderQuickAdd={renderQuickAdd} />);

    expect(renderQuickAdd).toHaveBeenCalledTimes(1);
    expect(renderQuickAdd).toHaveBeenCalledWith(saleSingleVariantCard);
  });

  it('renders nothing for an empty array', () => {
    const { container } = render(<ProductRow title="Featured" viewAllHref={featuredHref} products={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('uses no physical left/right utilities', () => {
    const { container } = render(
      <ProductRow title="Featured" viewAllHref={featuredHref} products={products} />,
    );

    expect(container.innerHTML).not.toMatch(/(?:^|[\s":])-?(?:ml|mr|pl|pr|left|right)-/);
  });
});
