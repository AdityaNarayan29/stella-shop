import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { haloBudsCart, problemCart } from '@/components/cart/__fixtures__/cart-page';
import { CartSummary } from '@/components/cart/CartSummary';

vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart-page'));

describe('CartSummary', () => {
  it('shows the VAT-inclusive subtotal from totals.item_subtotal and the delivery note', () => {
    render(<CartSummary cart={haloBudsCart} />);

    const label = screen.getByText('Subtotal (VAT incl.)');
    expect(label.closest('div')).toHaveTextContent('AED 279.20');
    expect(screen.getByText('Delivery calculated at checkout')).toBeInTheDocument();
  });

  it('links "Go to checkout" to /checkout as the one primary action, with no button inside', () => {
    const { container } = render(<CartSummary cart={haloBudsCart} />);

    const link = screen.getByRole('link', { name: 'Go to checkout' });
    expect(link).toHaveAttribute('href', '/checkout');
    expect(link).toHaveClass('hs-btn', 'hs-btn--primary');
    expect(link.querySelector('button')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Go to checkout' })).not.toBeInTheDocument();
    expect(container.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
    expect(screen.queryByText('Fix the items marked above to go to checkout.')).not.toBeInTheDocument();
  });

  it('with a problem line, "Go to checkout" is a disabled button described by the reason, and no link', () => {
    const { container } = render(<CartSummary cart={problemCart} />);

    const button = screen.getByRole('button', { name: 'Go to checkout' });
    expect(button).toBeDisabled();
    expect(button).toHaveClass('hs-btn--primary');
    expect(button).toHaveAccessibleDescription('Fix the items marked above to go to checkout.');
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    expect(container.querySelector('a[href="/checkout"]')).toBeNull();
    expect(container.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
  });
});
