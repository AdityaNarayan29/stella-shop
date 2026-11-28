import type { CustomerView, OrderSummary } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderSummariesFixture } from '@/components/account/__fixtures__/orders';
import { requireCustomer } from '@/lib/auth/guards';
import { listCustomerOrders } from '@/lib/data';
import OrdersPage, { generateMetadata } from './page';

vi.mock('@/lib/data', () => ({ listCustomerOrders: vi.fn() }));
vi.mock('@/lib/auth/guards', () => ({ requireCustomer: vi.fn() }));
vi.mock('@/lib/data/customer-actions', () => ({ logout: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock('@hire-stella/ui', async () => ({
  ...(await import('@/components/account/__fixtures__/hire-stella-ui-account')),
  // Mirrors 1.0.0's EmptyState markup.
  EmptyState: ({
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
      <p className="hs-empty__title">{title}</p>
      {description && <p className="hs-empty__desc">{description}</p>}
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  ),
}));

const PAGE_SIZE = 10;
const customer = { id: 'cus_01' } as CustomerView;
const [template] = orderSummariesFixture as [OrderSummary];

/** 11 orders, newest first, display ids 1011…1001. */
const elevenOrders: OrderSummary[] = Array.from({ length: 11 }, (_, index) => ({
  ...template,
  id: `order_${String(11 - index).padStart(2, '0')}`,
  display_id: 1011 - index,
}));

function serveOrders(all: OrderSummary[]) {
  vi.mocked(listCustomerOrders).mockImplementation(async ({ page }) => ({
    orders: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    page,
    total: all.length,
    total_pages: Math.max(1, Math.ceil(all.length / PAGE_SIZE)),
  }));
}

async function renderPage(searchParams: Record<string, string | string[] | undefined> = {}) {
  render(await OrdersPage({ searchParams: Promise.resolve(searchParams) }));
}

describe('/account/orders', () => {
  beforeEach(() => {
    vi.mocked(requireCustomer).mockReset().mockResolvedValue(customer);
    vi.mocked(listCustomerOrders).mockReset();
  });

  it('lists 10 of 11 orders on page 1 with a real link to page 2', async () => {
    serveOrders(elevenOrders);
    await renderPage();

    expect(requireCustomer).toHaveBeenCalledWith('/account/orders');
    expect(listCustomerOrders).toHaveBeenCalledWith({ page: 1 });
    const rows = screen.getAllByRole('link', { name: /^Order #/ });
    expect(rows).toHaveLength(10);
    expect(rows[0]).toHaveAccessibleName(expect.stringContaining('Order #1011'));

    const pagination = screen.getByRole('navigation', { name: 'Pagination' });
    expect(within(pagination).getByRole('link', { name: 'Page 2' })).toHaveAttribute(
      'href',
      '/account/orders?page=2',
    );
    expect(within(pagination).getByRole('link', { name: 'Next page' })).toHaveAttribute(
      'href',
      '/account/orders?page=2',
    );
  });

  it('shows each row with number, date, status, item count and total', async () => {
    serveOrders(orderSummariesFixture);
    await renderPage();

    const row = screen.getByRole('link', { name: /Order #1007/ });
    expect(within(row).getByText('3 Oct 2026')).toBeInTheDocument();
    expect(within(row).getByText('Delivered')).toBeInTheDocument();
    expect(within(row).getByText('3 items')).toBeInTheDocument();
    expect(row.textContent).toMatch(/1,899\.00/);
  });

  it('lists the 11th order on page 2 and links back to /account/orders', async () => {
    serveOrders(elevenOrders);
    await renderPage({ page: '2' });

    expect(requireCustomer).toHaveBeenCalledWith('/account/orders?page=2');
    expect(listCustomerOrders).toHaveBeenCalledWith({ page: 2 });
    const rows = screen.getAllByRole('link', { name: /^Order #/ });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveAccessibleName(expect.stringContaining('Order #1001'));

    const pagination = screen.getByRole('navigation', { name: 'Pagination' });
    expect(within(pagination).getByRole('link', { name: 'Page 1' })).toHaveAttribute(
      'href',
      '/account/orders',
    );
    expect(within(pagination).getByRole('link', { name: 'Previous page' })).toHaveAttribute(
      'href',
      '/account/orders',
    );
  });

  it('hides pagination when everything fits on one page', async () => {
    serveOrders(orderSummariesFixture);
    await renderPage();

    expect(screen.getAllByRole('link', { name: /^Order #/ })).toHaveLength(2);
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('shows the empty state with Browse categories when there are no orders', async () => {
    serveOrders([]);
    await renderPage();

    expect(screen.getByText('You have no orders yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse categories' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('link', { name: /^Order #/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it.each([['abc'], ['0'], ['-3'], ['1.5'], ['99999999999999999999'], [['abc', '2']]])(
    'treats ?page=%j as page 1',
    async (raw) => {
      serveOrders(elevenOrders);
      await renderPage({ page: raw });

      expect(requireCustomer).toHaveBeenCalledWith('/account/orders');
      expect(listCustomerOrders).toHaveBeenCalledWith({ page: 1 });
      expect(screen.getAllByRole('link', { name: /^Order #/ })).toHaveLength(10);
    },
  );

  it('offers Go to page 1 for a page past the end', async () => {
    serveOrders(elevenOrders);
    await renderPage({ page: '5' });

    expect(requireCustomer).toHaveBeenCalledWith('/account/orders?page=5');
    expect(screen.getByRole('link', { name: 'Go to page 1' })).toHaveAttribute('href', '/account/orders');
    expect(screen.queryByText('You have no orders yet.')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Order #/ })).not.toBeInTheDocument();
  });

  it('checks the customer before reading orders, and reads nothing when the guard redirects', async () => {
    serveOrders(elevenOrders);
    await renderPage({ page: '2' });
    const guardCall = vi.mocked(requireCustomer).mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY;
    const readCall = vi.mocked(listCustomerOrders).mock.invocationCallOrder[0] ?? 0;
    expect(guardCall).toBeLessThan(readCall);

    vi.mocked(listCustomerOrders).mockClear();
    vi.mocked(requireCustomer).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
    await expect(OrdersPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_REDIRECT');
    expect(listCustomerOrders).not.toHaveBeenCalled();
  });

  it('has exactly one h1, Your orders, and the account nav with Orders current', async () => {
    serveOrders(elevenOrders);
    await renderPage();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Your orders');
    const nav = screen.getByRole('navigation', { name: 'Account' });
    expect(within(nav).getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page');
  });

  it('is titled Your orders and noindex', async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe('Your orders');
    expect(metadata.robots).toEqual({ index: false });
  });
});
