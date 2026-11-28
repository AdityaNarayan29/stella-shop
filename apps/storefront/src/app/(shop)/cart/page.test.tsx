import type { CartView } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyCart, haloBudsCart, problemCart, twoLineCart } from '@/components/cart/__fixtures__/cart-page';
import CartLoading from './loading';
import CartPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({
  getCart: vi.fn<() => Promise<CartView | null>>(),
}));

vi.mock('@/lib/data', () => ({ getCart: mocks.getCart }));
vi.mock('@/lib/data/cart-actions', () => ({
  updateLineItem: vi.fn(),
  removeLineItem: vi.fn(),
  addToCart: vi.fn(),
}));
vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart-page'));
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized: _u,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    fill?: boolean;
    unoptimized?: boolean;
  }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} {...rest} />
  ),
}));

async function renderPage() {
  return render(await CartPage());
}

describe('/cart', () => {
  beforeEach(() => {
    mocks.getCart.mockReset();
  });

  it.each([
    ['no cart', null],
    ['an empty cart', emptyCart],
  ])('shows the empty state with a Browse categories link for %s', async (_label, cart) => {
    mocks.getCart.mockResolvedValue(cart);
    const { container } = await renderPage();

    expect(screen.getByText('Your bag is empty.')).toBeInTheDocument();
    const browse = screen.getByRole('link', { name: 'Browse categories' });
    expect(browse).toHaveAttribute('href', '/');
    expect(browse).toHaveClass('hs-btn--secondary');
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    expect(container.querySelectorAll('.hs-btn--primary')).toHaveLength(0);
  });

  it('lists the lines in the given order with their details, and the summary', async () => {
    mocks.getCart.mockResolvedValue(twoLineCart);
    await renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Your bag' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const list = screen.getByRole('list', { name: 'Items in your bag' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const [mat, buds] = items as [HTMLElement, HTMLElement];

    expect(within(mat).getByRole('link', { name: 'Marina Yoga Mat' })).toHaveAttribute(
      'href',
      '/p/marina-yoga-mat?variant=variant_mat_sea_blue',
    );
    expect(within(mat).getByText('Sea Blue')).toBeInTheDocument();
    expect(within(mat).getByText(/Unit price/).parentElement).toHaveTextContent('AED 99.00');
    expect(within(mat).getByRole('textbox', { name: 'Quantity for Marina Yoga Mat' })).toHaveValue('2');
    expect(within(mat).getByText(/Line total/).parentElement).toHaveTextContent('AED 198.00');

    expect(within(buds).getByRole('link', { name: 'Halo Buds Pro' })).toHaveAttribute(
      'href',
      '/p/halo-buds-pro?variant=variant_halo',
    );
    expect(within(buds).queryByText('Sea Blue')).not.toBeInTheDocument();
    expect(within(buds).getByText(/Unit price/).parentElement).toHaveTextContent('AED 279.20');
    expect(within(buds).getByRole('textbox', { name: 'Quantity for Halo Buds Pro' })).toHaveValue('1');

    expect(screen.getByText('Subtotal (VAT incl.)').closest('div')).toHaveTextContent('AED 477.20');
  });

  it('shows the subtotal from totals.item_subtotal and an enabled Go to checkout link', async () => {
    mocks.getCart.mockResolvedValue(haloBudsCart);
    const { container } = await renderPage();

    expect(screen.getByText('Subtotal (VAT incl.)').closest('div')).toHaveTextContent('AED 279.20');
    expect(screen.getByText('Delivery calculated at checkout')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('href', '/checkout');
    expect(screen.queryByRole('button', { name: 'Go to checkout' })).not.toBeInTheDocument();
    expect(container.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
  });

  it('with a problem line, shows its alert and disables Go to checkout with the reason', async () => {
    mocks.getCart.mockResolvedValue(problemCart);
    const { container } = await renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent('This item is out of stock. Remove it to continue.');
    const button = screen.getByRole('button', { name: 'Go to checkout' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Fix the items marked above to go to checkout.');
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    expect(container.querySelector('a[href="/checkout"]')).toBeNull();
    expect(container.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
  });

  it('sets the title and noindex metadata', async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toEqual({ absolute: 'Your bag | Stella Shop' });
    expect(metadata.robots).toMatchObject({ index: false });
  });
});

describe('/cart loading', () => {
  it('renders skeletons for three lines and the summary', () => {
    render(<CartLoading />);
    expect(screen.getAllByTestId('cart-line-skeleton')).toHaveLength(3);
    expect(screen.getByTestId('cart-summary-skeleton')).toBeInTheDocument();
  });
});
