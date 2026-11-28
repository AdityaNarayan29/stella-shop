import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { multiVariantCard, saleSingleVariantCard } from '../__fixtures__/cards';
import { PriceTag } from '../PriceTag';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

describe('PriceTag', () => {
  it('shows the sale price, the struck-through original price and an outline discount badge', () => {
    const { container } = render(<PriceTag {...saleSingleVariantCard} />);

    expect(screen.getByText('AED 279.20')).toBeInTheDocument();
    expect(screen.getByText('AED 279.20')).not.toHaveClass('line-through');

    const struck = container.querySelectorAll('.line-through');
    expect(struck).toHaveLength(1);
    expect(struck[0]).toHaveTextContent('AED 349.00');
    expect(struck[0]).toHaveClass('text-hs-text-muted');
    expect(struck[0]?.parentElement).toHaveTextContent('Original price AED 349.00');
    expect(screen.getByText('Original price')).toHaveClass('sr-only');

    const badge = screen.getByText('-20%');
    expect(badge).toHaveClass('hs-badge', 'hs-badge--outline');
  });

  it('shows only the price when not on sale', () => {
    const { container } = render(<PriceTag {...multiVariantCard} />);

    expect(screen.getByText('AED 1,899.00')).toBeInTheDocument();
    expect(container.querySelector('.hs-badge')).toBeNull();
    expect(container.querySelector('.line-through')).toBeNull();
    expect(screen.queryByText(/Original price/)).not.toBeInTheDocument();
  });

  it('ignores a stale original price when the product is not on sale', () => {
    const { container } = render(
      <PriceTag
        price={{ amount: 100, currency_code: 'aed' }}
        original_price={{ amount: 120, currency_code: 'aed' }}
        on_sale={false}
        discount_percent={null}
      />,
    );

    expect(container.querySelector('.line-through')).toBeNull();
    expect(container.querySelector('.hs-badge')).toBeNull();
  });

  it('renders the current price larger at size lg', () => {
    render(<PriceTag {...saleSingleVariantCard} size="lg" />);
    expect(screen.getByText('AED 279.20')).toHaveClass('hs-text--h3');
  });
});
