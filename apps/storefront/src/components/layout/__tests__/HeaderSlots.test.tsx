import { HEADER_TEST_IDS } from '@stella-shop/contracts';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { customerFixture } from '@/components/common/__fixtures__/shell';
import { HeaderAccount } from '../HeaderAccount';
import { HeaderBag } from '../HeaderBag';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

describe('HeaderAccount', () => {
  it('links to sign in when no customer is signed in', () => {
    render(<HeaderAccount customer={null} />);

    const link = screen.getByRole('link', { name: 'Sign in' });
    expect(link).toHaveAttribute('href', '/account/login');
    expect(link).toHaveClass('hs-iconbtn', 'hs-iconbtn--ghost', 'hs-iconbtn--md');
  });

  it('links to the account when a customer is signed in', () => {
    render(<HeaderAccount customer={customerFixture} />);

    expect(screen.getByRole('link', { name: 'Your account' })).toHaveAttribute('href', '/account');
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
  });

  it('renders a link with no button inside', () => {
    const { container } = render(<HeaderAccount customer={null} />);
    expect(container.querySelector('a button, button a')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('HeaderBag', () => {
  it('hides the count badge when the bag is empty', () => {
    render(<HeaderBag itemCount={0} />);

    const link = screen.getByRole('link', { name: 'Bag, 0 items' });
    expect(link).toHaveAttribute('href', '/cart');
    expect(screen.queryByTestId(HEADER_TEST_IDS.bagCount)).not.toBeInTheDocument();
  });

  it('shows the item count in the badge', () => {
    render(<HeaderBag itemCount={3} />);

    expect(screen.getByRole('link', { name: 'Bag, 3 items' })).toHaveAttribute('href', '/cart');
    expect(screen.getByTestId(HEADER_TEST_IDS.bagCount)).toHaveTextContent(/^3$/);
  });

  it('uses the singular for one item', () => {
    render(<HeaderBag itemCount={1} />);
    expect(screen.getByRole('link', { name: 'Bag, 1 item' })).toBeInTheDocument();
  });

  it('is a styled link with no button inside', () => {
    const { container } = render(<HeaderBag itemCount={2} />);

    const link = screen.getByRole('link', { name: 'Bag, 2 items' });
    expect(link).toHaveClass('hs-iconbtn', 'hs-iconbtn--ghost', 'hs-iconbtn--md');
    expect(container.querySelector('button')).toBeNull();
  });
});
