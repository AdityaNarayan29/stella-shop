import type { CustomerView } from '@stella-shop/contracts';
import { render, screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderFixture } from '@/components/account/__fixtures__/orders';
import { requireCustomer } from '@/lib/auth/guards';
import { getCustomerOrder } from '@/lib/data';
import OrderPage, { generateMetadata } from './page';

vi.mock('@/lib/data', () => ({ getCustomerOrder: vi.fn() }));
vi.mock('@/lib/auth/guards', () => ({ requireCustomer: vi.fn() }));
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_HTTP_ERROR_FALLBACK;404');
  }),
  redirect: vi.fn(),
}));
vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

const customer = { id: 'cus_01' } as CustomerView;
const props = (id: string) => ({ params: Promise.resolve({ id }) });

describe('/account/orders/[id]', () => {
  beforeEach(() => {
    vi.mocked(requireCustomer).mockReset().mockResolvedValue(customer);
    vi.mocked(getCustomerOrder).mockReset();
    vi.mocked(notFound).mockClear();
  });

  it('renders the order under one h1 Order #<display_id> with a link to all orders', async () => {
    vi.mocked(getCustomerOrder).mockResolvedValue(orderFixture);
    render(await OrderPage(props(orderFixture.id)));

    expect(getCustomerOrder).toHaveBeenCalledWith('order_01JDXYZ');
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Order #1042');
    expect(screen.getByRole('link', { name: 'All orders' })).toHaveAttribute('href', '/account/orders');

    // OrderDetails (E6-T5) below the heading.
    expect(screen.getByRole('heading', { level: 2, name: 'Delivery address' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Halo Buds Pro' })).toHaveAttribute('href', '/p/halo-buds-pro');
    expect(screen.getByText('layla@stella.test')).toBeInTheDocument();
  });

  it('checks the customer with its own path before reading the order', async () => {
    vi.mocked(getCustomerOrder).mockResolvedValue(orderFixture);
    await OrderPage(props('order/with space'));

    expect(requireCustomer).toHaveBeenCalledWith('/account/orders/order%2Fwith%20space');
    const guardCall = vi.mocked(requireCustomer).mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY;
    const readCall = vi.mocked(getCustomerOrder).mock.invocationCallOrder[0] ?? 0;
    expect(guardCall).toBeLessThan(readCall);
  });

  it('reads nothing when the guard redirects a signed-out visitor', async () => {
    vi.mocked(requireCustomer).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
    await expect(OrderPage(props('order_01JDXYZ'))).rejects.toThrow('NEXT_REDIRECT');
    expect(getCustomerOrder).not.toHaveBeenCalled();
  });

  it("calls notFound for an unknown id or another customer's order", async () => {
    vi.mocked(getCustomerOrder).mockResolvedValue(null);
    await expect(OrderPage(props('order_someone_else'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(notFound).toHaveBeenCalledOnce();
  });

  it('is titled Order #<display_id> and noindex', async () => {
    vi.mocked(getCustomerOrder).mockResolvedValue(orderFixture);
    const metadata = await generateMetadata(props('order_meta_found'));
    expect(metadata.title).toBe('Order #1042');
    expect(metadata.robots).toEqual({ index: false });
  });

  it('calls notFound from the metadata when the order is not found, so the response is a real 404 (#47)', async () => {
    vi.mocked(getCustomerOrder).mockResolvedValue(null);
    await expect(generateMetadata(props('order_meta_missing'))).rejects.toThrow(
      'NEXT_HTTP_ERROR_FALLBACK;404',
    );
    expect(notFound).toHaveBeenCalledOnce();
  });

  it('checks the customer in the metadata before reading the order', async () => {
    vi.mocked(getCustomerOrder).mockResolvedValue(orderFixture);
    await generateMetadata(props('order_meta_guard'));
    expect(requireCustomer).toHaveBeenCalledWith('/account/orders/order_meta_guard');
    const guardCall = vi.mocked(requireCustomer).mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY;
    const readCall = vi.mocked(getCustomerOrder).mock.invocationCallOrder[0] ?? 0;
    expect(guardCall).toBeLessThan(readCall);
  });

  it('redirects a signed-out visitor from the metadata instead of answering 404', async () => {
    vi.mocked(requireCustomer).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
    await expect(generateMetadata(props('order_meta_signed_out'))).rejects.toThrow('NEXT_REDIRECT');
    expect(getCustomerOrder).not.toHaveBeenCalled();
    expect(notFound).not.toHaveBeenCalled();
  });
});
