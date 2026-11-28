import { render, screen } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { HomeHero } from '../HomeHero';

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

describe('HomeHero', () => {
  it('renders one H1, a subline and the primary link to the Featured collection', () => {
    render(<HomeHero />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const region = screen.getByRole('region', { name: 'Everyday essentials, picked with care' });
    expect(region).toHaveTextContent(/clear prices and delivery across the UAE/);

    const cta = screen.getByRole('link', { name: 'Shop the featured range' });
    expect(cta).toHaveAttribute('href', '/search?collection=featured');
    expect(cta).toHaveClass('hs-btn', 'hs-btn--primary');
    expect(cta.querySelector('button')).toBeNull();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('renders no image without a source', () => {
    const { container } = render(<HomeHero imageSrc={null} />);

    expect(container.querySelector('img')).toBeNull();
  });

  it('renders a decorative, unoptimized image for an SVG source', () => {
    const { container } = render(<HomeHero imageSrc="http://localhost:9000/static/aurora.SVG" />);

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('data-unoptimized', 'true');
    expect(image).toHaveAttribute('sizes');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('optimizes a raster source', () => {
    const { container } = render(<HomeHero imageSrc="http://localhost:9000/static/aurora.png" />);

    expect(container.querySelector('img')).toHaveAttribute('data-unoptimized', 'false');
  });

  it('uses no physical left/right utilities', () => {
    const { container } = render(<HomeHero imageSrc="http://localhost:9000/static/aurora.svg" />);

    expect(container.innerHTML).not.toMatch(/(?:^|[\s":])-?(?:ml|mr|pl|pr|left|right)-/);
  });
});
