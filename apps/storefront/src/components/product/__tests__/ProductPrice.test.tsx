import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { aurora, haloBudsPro, variantTitled } from '../__fixtures__/product-detail';
import { ProductPrice } from '../ProductPrice';

vi.mock('@hire-stella/ui', () => import('@/components/product/__fixtures__/hire-stella-ui-product'));

describe('ProductPrice', () => {
  it('shows the sale price, the struck original price and an outline discount badge', () => {
    render(<ProductPrice variant={variantTitled(haloBudsPro, 'Default')} />);

    expect(screen.getByText('AED 279.20')).toBeInTheDocument();
    const original = screen.getByText('AED 349.00');
    expect(original).toHaveClass('line-through', 'text-hs-text-muted');
    const badge = screen.getByText('-20%');
    expect(badge).toHaveClass('hs-badge--outline');
    expect(badge.className).not.toMatch(/signal/);
  });

  it('shows only the price for a variant that is not on sale', () => {
    render(<ProductPrice variant={variantTitled(aurora, '256 GB / Midnight')} />);

    expect(screen.getByText('AED 2,199.00')).toBeInTheDocument();
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Original price/)).not.toBeInTheDocument();
  });
});
