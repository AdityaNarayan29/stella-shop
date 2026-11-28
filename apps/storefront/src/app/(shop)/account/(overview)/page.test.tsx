import type { CustomerView, OrderSummary } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderSummariesFixture } from '@/components/account/__fixtures__/orders';
import AccountLoading from './loading';
import AccountPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({
  requireCustomer: vi.fn(),
  listCustomerOrders: vi.fn(),
  calls: [] as string[],
}));

vi.mock('@/lib/auth/guards', () => ({ requireCustomer: mocks.requireCustomer }));
vi.mock('@/lib/data', () => ({ listCustomerOrders: mocks.listCustomerOrders }));
vi.mock('@/lib/data/customer-actions', () => ({ logout: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
// The account stand-ins plus EmptyState and Skeleton (1.0.0 markup), local to this test.
vi.mock('@hire-stella/ui', async () => ({
  ...(await import('@/components/account/__fixtures__/hire-stella-ui-account')),
  EmptyState: ({
    icon,
    title,
    description,
    action,
  }: {
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
  }) => (
    <div className="hs-empty">
      {icon && <span aria-hidden>{icon}</span>}
      <p className="hs-empty__title">{title}</p>
      {description && <p className="hs-empty__desc">{description}</p>}
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  ),
  Skeleton: () => <span className="hs-skeleton" aria-hidden />,
}));

const customer: CustomerView = {
  id: 'cus_01',
  email: 'layla@stella.test',
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: null,
};

const base = orderSummariesFixture[0] as OrderSummary;
const fiveOrders: OrderSummary[] = [1050, 1049, 1048, 1047, 1046].map((displayId) => ({
  ...base,
  id: `order_${displayId}`,
  display_id: displayId,
}));

class RedirectError extends Error {
  constructor(readonly location: string) {
    super('NEXT_REDIRECT');
  }
}

function ordersPage(orders: OrderSummary[]) {
  return { orders, page: 1, total: orders.length, total_pages: 1 };
}

async function renderPage() {
  render(await AccountPage());
}

describe('/account overview', () => {
  beforeEach(() => {
    mocks.calls.length = 0;
    mocks.requireCustomer.mockReset().mockImplementation(async () => {
      mocks.calls.push('requireCustomer');
      return customer;
    });
    mocks.listCustomerOrders.mockReset().mockImplementation(async () => {
      mocks.calls.push('listCustomerOrders');
      return ordersPage(fiveOrders);
    });
  });

  it('shows the greeting, email, the 3 newest orders as returned and a View all orders link', async () => {
    await renderPage();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hello, Layla');
    expect(screen.getByText('layla@stella.test')).toBeInTheDocument();
    expect(mocks.listCustomerOrders).toHaveBeenCalledWith({ page: 1 });

    const orderLinks = screen.getAllByRole('link', { name: /^Order #/ });
    expect(orderLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/account/orders/order_1050',
      '/account/orders/order_1049',
      '/account/orders/order_1048',
    ]);
    expect(screen.getByRole('link', { name: 'View all orders' })).toHaveAttribute('href', '/account/orders');
  });

  it('falls back to "Your account" when the first name is empty', async () => {
    mocks.requireCustomer.mockResolvedValue({ ...customer, first_name: '' });
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your account');
  });

  it('shows the empty state with a Browse categories link and no View all orders link', async () => {
    mocks.listCustomerOrders.mockResolvedValue(ordersPage([]));
    await renderPage();

    expect(screen.getByText('You have no orders yet.')).toBeInTheDocument();
    const browse = screen.getByRole('link', { name: 'Browse categories' });
    expect(browse).toHaveAttribute('href', '/');
    expect(browse.tagName).toBe('A');
    expect(screen.queryByRole('button', { name: 'Browse categories' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View all orders' })).not.toBeInTheDocument();
    expect(screen.queryAllByRole('link', { name: /^Order #/ })).toHaveLength(0);
  });

  it("calls requireCustomer('/account') before any order read", async () => {
    await renderPage();
    expect(mocks.requireCustomer).toHaveBeenCalledWith('/account');
    expect(mocks.calls).toEqual(['requireCustomer', 'listCustomerOrders']);
  });

  it('redirects a signed-out visitor without reading orders', async () => {
    mocks.requireCustomer.mockImplementation(async (path: string) => {
      throw new RedirectError(`/account/login?next=${encodeURIComponent(path)}`);
    });
    await expect(AccountPage()).rejects.toMatchObject({ location: '/account/login?next=%2Faccount' });
    expect(mocks.listCustomerOrders).not.toHaveBeenCalled();
  });

  it('renders AccountNav with Overview current, a Sign out button and exactly one h1', async () => {
    await renderPage();

    const nav = screen.getByRole('navigation', { name: 'Account' });
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Orders' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('sets the title and noindex metadata', async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe('Your account');
    expect(metadata.robots).toMatchObject({ index: false });
  });
});

describe('/account loading', () => {
  it('renders skeletons for the greeting and three order rows', () => {
    render(<AccountLoading />);
    expect(screen.getAllByTestId('account-order-skeleton')).toHaveLength(3);
  });
});
