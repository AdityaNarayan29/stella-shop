import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountNav } from '@/components/account/AccountNav';

vi.mock('@/lib/data/customer-actions', () => ({ logout: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

describe('AccountNav', () => {
  it('links to the overview and orders pages', () => {
    render(<AccountNav current="overview" />);
    const nav = screen.getByRole('navigation', { name: 'Account' });
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/account');
    expect(within(nav).getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/account/orders');
  });

  it.each([
    ['overview', 'Overview', 'Orders'],
    ['orders', 'Orders', 'Overview'],
  ] as const)('marks %s as the current page only', (current, active, inactive) => {
    render(<AccountNav current={current} />);
    expect(screen.getByRole('link', { name: active })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: inactive })).not.toHaveAttribute('aria-current');
  });

  it('contains the Sign out button, and no button inside a link', () => {
    render(<AccountNav current="orders" />);
    const button = screen.getByRole('button', { name: 'Sign out' });
    expect(button.closest('a')).toBeNull();
    for (const link of screen.getAllByRole('link')) {
      expect(within(link).queryByRole('button')).not.toBeInTheDocument();
    }
  });
});
