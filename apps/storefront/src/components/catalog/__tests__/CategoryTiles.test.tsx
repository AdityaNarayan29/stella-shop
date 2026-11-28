import type { CategoryNode } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { rankedCategories, SEED_CATEGORY_ORDER, unsortedCategories } from '../__fixtures__/home';
import { CATEGORY_TILE_IMAGE_SIZES, CategoryTiles } from '../CategoryTiles';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { src: string; unoptimized?: boolean; fill?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} data-unoptimized={String(Boolean(unoptimized))} {...rest} />
  ),
}));

describe('CategoryTiles', () => {
  it('renders a Shop by category nav with one link per category, sorted by rank', () => {
    render(<CategoryTiles categories={unsortedCategories} />);

    const nav = screen.getByRole('navigation', { name: 'Shop by category' });
    expect(within(nav).getByRole('heading', { level: 2, name: 'Shop by category' })).toBeInTheDocument();
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(8);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      SEED_CATEGORY_ORDER.map(({ handle }) => `/c/${handle}`),
    );
    expect(links.map((link) => link.textContent)).toEqual(SEED_CATEGORY_ORDER.map(({ name }) => name));
  });

  it('lays tiles out 2 per row at base and more from sm and lg', () => {
    render(<CategoryTiles categories={rankedCategories} />);

    const list = screen.getByRole('list');
    expect(list).toHaveClass('grid', 'grid-cols-2', 'sm:grid-cols-4', 'lg:grid-cols-8');
    expect(within(list).getAllByRole('listitem')).toHaveLength(8);
  });

  it('shows each category image as a decorative, unoptimized SVG with explicit sizes', () => {
    const { container } = render(<CategoryTiles categories={rankedCategories} />);

    const images = Array.from(container.querySelectorAll('img'));
    // Fashion (rank 4) has no image in the fixture.
    expect(images).toHaveLength(7);
    for (const image of images) {
      expect(image).toHaveAttribute('alt', '');
      expect(image).toHaveAttribute('data-unoptimized', 'true');
      expect(image).toHaveAttribute('sizes', CATEGORY_TILE_IMAGE_SIZES);
    }
    expect(screen.getByRole('link', { name: 'Fashion' }).querySelector('img')).toBeNull();
  });

  it('skips subcategories and renders nothing for an empty list', () => {
    const child: CategoryNode = {
      ...(rankedCategories[0] as CategoryNode),
      id: 'pcat_smartphones',
      handle: 'smartphones',
      name: 'Smartphones',
      parent_handle: 'mobiles-tablets',
    };
    render(<CategoryTiles categories={[...rankedCategories, child]} />);
    expect(screen.queryByRole('link', { name: 'Smartphones' })).not.toBeInTheDocument();

    const { container } = render(<CategoryTiles categories={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('uses no physical left/right utilities', () => {
    const { container } = render(<CategoryTiles categories={rankedCategories} />);

    expect(container.innerHTML).not.toMatch(/(?:^|[\s":])-?(?:ml|mr|pl|pr|left|right)-/);
  });
});
