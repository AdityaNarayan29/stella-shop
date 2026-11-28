import { HEADER_TEST_IDS } from '@stella-shop/contracts';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { miniBagCart } from '@/components/cart/__fixtures__/mini-bag';
import { closeMiniBag, openMiniBag } from '@/components/cart/mini-bag-store';
import { HeaderBag } from '../HeaderBag';

vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart'));

describe('HeaderBag with the mini-bag', () => {
  afterEach(() => {
    act(() => closeMiniBag());
  });

  it('renders the bag link with no badge at 0 and no drawer before an add', () => {
    render(<HeaderBag itemCount={0} />);

    expect(screen.getByRole('link', { name: 'Bag, 0 items' })).toHaveAttribute('href', '/cart');
    expect(screen.queryByTestId(HEADER_TEST_IDS.bagCount)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the badge with the server count', () => {
    render(<HeaderBag itemCount={3} />);

    expect(screen.getByRole('link', { name: 'Bag, 3 items' })).toHaveAttribute('href', '/cart');
    expect(screen.getByTestId(HEADER_TEST_IDS.bagCount)).toHaveTextContent(/^3$/);
  });

  it('caps the badge at 99+', () => {
    render(<HeaderBag itemCount={120} />);
    expect(screen.getByTestId(HEADER_TEST_IDS.bagCount)).toHaveTextContent(/^99\+$/);
  });

  it('opens the mini-bag drawer beside the link after an add', () => {
    render(<HeaderBag itemCount={3} />);
    act(() => openMiniBag(miniBagCart));

    const dialog = screen.getByRole('dialog', { name: 'Added to your bag' });
    expect(dialog).toHaveTextContent('Aurora X5 Smartphone');
    expect(screen.getByRole('link', { name: 'Bag, 3 items' })).not.toContainElement(dialog);
  });
});
