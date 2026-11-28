import { type ProductCard, routes } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { multiVariantCard, outOfStockCard, saleSingleVariantCard } from '../__fixtures__/cards';
import { ProductGrid } from '../ProductGrid';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

// Expose the next/image preload prop as a data attribute on a plain <img>.
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    preload,
    fill: _fill,
    unoptimized: _unoptimized,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    unoptimized?: boolean;
    preload?: boolean;
    fill?: boolean;
  }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} data-preload={String(Boolean(preload))} {...rest} />
  ),
}));

const threeCards = [saleSingleVariantCard, multiVariantCard, outOfStockCard];

/** A third card with a thumbnail, so priority can be checked on three images. */
const rasterCard: ProductCard = {
  ...multiVariantCard,
  id: 'prod_aurora_x5_lite',
  handle: 'aurora-x5-lite',
  title: 'Aurora X5 Lite',
  thumbnail: 'http://localhost:9000/static/aurora-x5-lite.png',
};

describe('ProductGrid', () => {
  it('renders one list item per product, each linking to the product page', () => {
    render(<ProductGrid products={threeCards} />);

    const list = screen.getByRole('list');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    for (const [index, item] of items.entries()) {
      const product = threeCards[index];
      expect(within(item).getByRole('link', { name: product?.title })).toHaveAttribute(
        'href',
        routes.product(product?.handle ?? ''),
      );
    }
  });

  it('names the list with label', () => {
    render(<ProductGrid products={threeCards} label="Results" />);

    expect(screen.getByRole('list', { name: 'Results' })).toBeInTheDocument();
  });

  it('uses 2 columns at base, 3 at md and 4 at lg', () => {
    render(<ProductGrid products={threeCards} />);

    expect(screen.getByRole('list')).toHaveClass('grid', 'grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4');
  });

  it('marks only the first priorityCount images as priority', () => {
    render(
      <ProductGrid products={[saleSingleVariantCard, multiVariantCard, rasterCard]} priorityCount={2} />,
    );

    expect(screen.getByRole('img', { name: 'Halo Buds Pro' })).toHaveAttribute('data-preload', 'true');
    expect(screen.getByRole('img', { name: 'Aurora X5 Smartphone' })).toHaveAttribute('data-preload', 'true');
    expect(screen.getByRole('img', { name: 'Aurora X5 Lite' })).toHaveAttribute('data-preload', 'false');
  });

  it('preloads nothing by default', () => {
    render(<ProductGrid products={threeCards} />);

    for (const img of screen.getAllByRole('img')) {
      expect(img).toHaveAttribute('data-preload', 'false');
    }
  });

  it('passes renderQuickAdd through, used only for the single-variant in-stock card', () => {
    const renderQuickAdd = vi.fn(() => <button type="button">Add to bag</button>);
    render(<ProductGrid products={threeCards} renderQuickAdd={renderQuickAdd} />);

    expect(renderQuickAdd).toHaveBeenCalledTimes(1);
    expect(renderQuickAdd).toHaveBeenCalledWith(saleSingleVariantCard);
    const [firstItem] = screen.getAllByRole('listitem');
    expect(firstItem).toBeDefined();
    if (firstItem) expect(within(firstItem).getByRole('button', { name: 'Add to bag' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('renders nothing for an empty array', () => {
    const { container } = render(<ProductGrid products={[]} label="Results" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('uses no physical left/right utilities', () => {
    const { container } = render(<ProductGrid products={threeCards} />);

    expect(container.innerHTML).not.toMatch(/(?:^|[\s":])-?(?:ml|mr|pl|pr|left|right)-/);
  });
});
