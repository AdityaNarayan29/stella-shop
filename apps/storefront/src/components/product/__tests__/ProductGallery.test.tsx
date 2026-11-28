import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aurora } from '../__fixtures__/product-detail';
import { ProductGallery } from '../ProductGallery';

const [midnight, sand, detail] = aurora.images;

describe('ProductGallery', () => {
  it('shows the image at activeIndex with its alt text', () => {
    render(<ProductGallery images={aurora.images} activeIndex={0} />);

    const main = screen.getByRole('img', { name: midnight?.alt });
    expect(main).toHaveAttribute('src', midnight?.url);
  });

  it('changes the main image when activeIndex changes', () => {
    const { rerender } = render(<ProductGallery images={aurora.images} activeIndex={0} />);
    rerender(<ProductGallery images={aurora.images} activeIndex={1} />);

    expect(screen.getByRole('img', { name: sand?.alt })).toHaveAttribute('src', sand?.url);
    expect(screen.queryByRole('img', { name: midnight?.alt })).not.toBeInTheDocument();
  });

  it('labels thumbnails and switches the main image on click', () => {
    render(<ProductGallery images={aurora.images} activeIndex={0} />);

    expect(screen.getByRole('button', { name: 'Show image 1 of 3' })).toHaveAttribute('aria-current', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Show image 3 of 3' }));

    expect(screen.getByRole('img', { name: detail?.alt })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show image 3 of 3' })).toHaveAttribute('aria-current', 'true');
  });

  it('follows a new activeIndex after a thumbnail click', () => {
    const { rerender } = render(<ProductGallery images={aurora.images} activeIndex={0} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show image 3 of 3' }));
    rerender(<ProductGallery images={aurora.images} activeIndex={1} />);

    expect(screen.getByRole('img', { name: sand?.alt })).toBeInTheDocument();
  });

  it('omits thumbnails for a single image and clamps an out-of-range index', () => {
    render(<ProductGallery images={aurora.images.slice(0, 1)} activeIndex={4} />);

    expect(screen.getByRole('img', { name: midnight?.alt })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
