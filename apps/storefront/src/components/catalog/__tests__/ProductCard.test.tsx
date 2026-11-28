import { render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { multiVariantCard, outOfStockCard, saleSingleVariantCard } from '../__fixtures__/cards';
import { PRODUCT_CARD_IMAGE_SIZES, ProductCard } from '../ProductCard';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

// Expose the next/image props the card passes, as data attributes on a plain <img>.
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    sizes,
    unoptimized,
    preload,
    fill: _fill,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    unoptimized?: boolean;
    preload?: boolean;
    fill?: boolean;
  }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img
      src={src}
      alt={alt}
      sizes={sizes}
      data-unoptimized={String(Boolean(unoptimized))}
      data-preload={String(Boolean(preload))}
      {...rest}
    />
  ),
}));

const quickAddOutput = <button type="button">Add to bag</button>;

describe('ProductCard', () => {
  it('renders one link to the product named by its title, plus the brand and price', () => {
    const { container } = render(<ProductCard product={saleSingleVariantCard} />);

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Halo Buds Pro' })).toHaveAttribute('href', '/p/halo-buds-pro');
    expect(screen.getByText('Halo Audio')).toHaveClass('hs-eyebrow');
    expect(screen.getByText('AED 279.20')).toBeInTheDocument();
    expect(container.querySelector('.hs-card')).not.toBeNull();
    expect(container.querySelector('a button, button a')).toBeNull();
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument();
  });

  it('renders quick add outside the link for a single-variant in-stock product', () => {
    const renderQuickAdd = vi.fn(() => quickAddOutput);
    render(<ProductCard product={saleSingleVariantCard} renderQuickAdd={renderQuickAdd} />);

    expect(renderQuickAdd).toHaveBeenCalledTimes(1);
    expect(renderQuickAdd).toHaveBeenCalledWith(saleSingleVariantCard);

    const button = screen.getByRole('button', { name: 'Add to bag' });
    expect(button.closest('a')).toBeNull();
    expect(within(screen.getByRole('link')).queryByRole('button')).toBeNull();
  });

  it('never offers quick add for a multi-variant product', () => {
    const renderQuickAdd = vi.fn(() => quickAddOutput);
    render(<ProductCard product={multiVariantCard} renderQuickAdd={renderQuickAdd} />);

    expect(renderQuickAdd).not.toHaveBeenCalled();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Aurora X5 Smartphone' })).toHaveAttribute(
      'href',
      '/p/aurora-x5-smartphone',
    );
  });

  it('shows "Out of stock" and no quick add when the product is out of stock', () => {
    const renderQuickAdd = vi.fn(() => quickAddOutput);
    render(<ProductCard product={outOfStockCard} renderQuickAdd={renderQuickAdd} />);

    expect(screen.getByText('Out of stock')).toHaveClass('hs-text--muted');
    expect(renderQuickAdd).not.toHaveBeenCalled();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('passes unoptimized, sizes and the title as alt for an SVG thumbnail', () => {
    render(<ProductCard product={saleSingleVariantCard} imagePriority />);

    const img = screen.getByRole('img', { name: 'Halo Buds Pro' });
    expect(img).toHaveAttribute('src', 'http://localhost:9000/static/halo-buds-pro.svg');
    expect(img).toHaveAttribute('data-unoptimized', 'true');
    expect(img).toHaveAttribute('sizes', PRODUCT_CARD_IMAGE_SIZES);
    expect(PRODUCT_CARD_IMAGE_SIZES).toBe('(min-width:1024px) 25vw, 50vw');
    expect(img).toHaveAttribute('data-preload', 'true');
  });

  it('keeps optimisation on for raster thumbnails and does not preload by default', () => {
    render(<ProductCard product={multiVariantCard} />);

    const img = screen.getByRole('img', { name: 'Aurora X5 Smartphone' });
    expect(img).toHaveAttribute('data-unoptimized', 'false');
    expect(img).toHaveAttribute('data-preload', 'false');
  });

  it('renders an aria-hidden placeholder and no empty-src image when the thumbnail is null', () => {
    const { container } = render(<ProductCard product={outOfStockCard} />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('img[src=""]')).toBeNull();
    expect(container.querySelector('.aspect-square [aria-hidden="true"]')).not.toBeNull();
  });
});
