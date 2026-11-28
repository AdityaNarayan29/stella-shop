import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CheckoutLayout from './layout';

vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-shell'));

describe('CheckoutLayout', () => {
  it('renders the logo home link, "Back to bag" and a main landmark, with no footer', () => {
    render(
      <CheckoutLayout>
        <p>Checkout form</p>
      </CheckoutLayout>,
    );

    const home = screen.getByRole('link', { name: 'Stella Shop' });
    expect(home).toHaveAttribute('href', '/');
    expect(home.querySelector('.hs-logo')).toHaveAttribute('data-variant', 'symbol');

    const back = screen.getByRole('link', { name: 'Back to bag' });
    expect(back).toHaveAttribute('href', '/cart');
    expect(back).toHaveClass('hs-btn--tertiary');

    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main');
    expect(main).toHaveTextContent('Checkout form');

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(document.querySelector('.hs-btn--primary')).toBeNull();
  });
});
