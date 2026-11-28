import type { ActionResult, CartView } from '@stella-shop/contracts';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aurora, haloBudsPro, variantTitled, zephyrDeskFan } from '../__fixtures__/product-detail';
import { ProductPurchase } from '../ProductPurchase';

const mocks = vi.hoisted(() => ({
  addToCart: vi.fn(),
  openMiniBag: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('@/lib/data/cart-actions', () => ({ addToCart: mocks.addToCart }));
vi.mock('@/components/cart/mini-bag-store', () => ({ openMiniBag: mocks.openMiniBag }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@hire-stella/ui', async () => {
  const product = await import('@/components/product/__fixtures__/hire-stella-ui-product');
  const account = await import('@/components/account/__fixtures__/hire-stella-ui-account');
  return { ...product, Alert: account.Alert, Button: account.Button, Loader: account.Loader };
});
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized: _unoptimized,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { src: string; fill?: boolean; unoptimized?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} {...rest} />
  ),
}));

const cart = { id: 'cart_01', item_count: 1, items: [] } as unknown as CartView;
const midnight256 = variantTitled(aurora, '256 GB / Midnight');
const sand256 = variantTitled(aurora, '256 GB / Sand');

const addButton = () => screen.getByRole('button', { name: /Add to bag|Out of stock/ });
const quantityInput = () => screen.getByRole('textbox', { name: 'Quantity' });
const mainImage = () => screen.getAllByRole('img')[0];

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('ProductPurchase', () => {
  beforeEach(() => {
    mocks.addToCart.mockReset();
    mocks.openMiniBag.mockReset();
    mocks.replace.mockReset();
  });

  it('starts on the default variant with brand, price, stock and one primary Add to bag', () => {
    render(<ProductPurchase product={aurora} initialVariantId="" />);

    expect(screen.getByText('Aurora')).toBeInTheDocument();
    expect(screen.getByText('AED 1,899.00')).toBeInTheDocument();
    expect(screen.getByText('In stock')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '128 GB' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Midnight' })).toHaveAttribute('aria-checked', 'true');
    const button = addButton();
    expect(button).toHaveTextContent('Add to bag');
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('type', 'submit');
    expect(document.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
  });

  it('preselects the variant from initialVariantId', () => {
    render(<ProductPurchase product={aurora} initialVariantId={midnight256.id} />);

    expect(screen.getByRole('radio', { name: '256 GB' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('AED 2,199.00')).toBeInTheDocument();
    expect(screen.getByText('Only 5 left')).toBeInTheDocument();
  });

  it('picking 256 GB + Midnight updates the price and replaces the URL without scrolling', () => {
    render(<ProductPurchase product={aurora} initialVariantId="" />);

    fireEvent.click(screen.getByRole('radio', { name: '256 GB' }));

    expect(screen.getByText('AED 2,199.00')).toBeInTheDocument();
    expect(screen.queryByText('AED 1,899.00')).not.toBeInTheDocument();
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/p/aurora-x5-smartphone?variant=${midnight256.id}`, {
      scroll: false,
    });
  });

  it('picking 256 GB + Sand disables the button and shows Out of stock', () => {
    render(<ProductPurchase product={aurora} initialVariantId="" />);

    fireEvent.click(screen.getByRole('radio', { name: '256 GB' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Sand, unavailable' }));

    expect(mocks.replace).toHaveBeenLastCalledWith(`/p/aurora-x5-smartphone?variant=${sand256.id}`, {
      scroll: false,
    });
    const button = addButton();
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Out of stock');
    expect(screen.queryByRole('button', { name: 'Add to bag' })).not.toBeInTheDocument();
  });

  it('moves the gallery to the image of the picked colour', () => {
    render(<ProductPurchase product={aurora} initialVariantId="" />);
    expect(mainImage()).toHaveAttribute('alt', 'Aurora X5 Smartphone, Midnight');

    fireEvent.click(screen.getByRole('radio', { name: 'Sand' }));

    expect(mainImage()).toHaveAttribute('alt', 'Aurora X5 Smartphone, Sand');
  });

  it('has no enabled Add to bag for zephyr (all variants out of stock)', () => {
    render(<ProductPurchase product={zephyrDeskFan} initialVariantId="" />);

    expect(screen.queryByRole('button', { name: 'Add to bag' })).not.toBeInTheDocument();
    expect(addButton()).toBeDisabled();
    expect(addButton()).toHaveTextContent('Out of stock');
    fireEvent.submit(addButton().closest('form') as HTMLFormElement);
    expect(mocks.addToCart).not.toHaveBeenCalled();
  });

  it('caps quantity at 5 for 256 GB / Midnight and clamps it when switching to that variant', () => {
    render(<ProductPurchase product={aurora} initialVariantId="" />);

    fireEvent.change(quantityInput(), { target: { value: '8' } });
    expect(quantityInput()).toHaveValue('8');

    fireEvent.click(screen.getByRole('radio', { name: '256 GB' }));
    expect(quantityInput()).toHaveValue('5');

    fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    expect(quantityInput()).toHaveValue('5');
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
    fireEvent.change(quantityInput(), { target: { value: '9' } });
    expect(quantityInput()).toHaveValue('5');
  });

  it('adds the selected variant and quantity, then opens the mini-bag with the returned cart and no alert', async () => {
    mocks.addToCart.mockResolvedValue({ ok: true, data: cart } satisfies ActionResult<CartView>);
    render(<ProductPurchase product={aurora} initialVariantId={midnight256.id} />);

    fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    fireEvent.click(addButton());

    await waitFor(() => expect(mocks.openMiniBag).toHaveBeenCalledWith(cart));
    expect(mocks.addToCart).toHaveBeenCalledWith({ variantId: midnight256.id, quantity: 2 });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(addButton()).toBeEnabled();
  });

  it('shows the out_of_stock message in a signal Alert and does not open the mini-bag', async () => {
    const message = 'You already have 3 in your bag; the most you can add is 2.';
    mocks.addToCart.mockResolvedValue({
      ok: false,
      error: { code: 'out_of_stock', message },
    } satisfies ActionResult<CartView>);
    render(<ProductPurchase product={aurora} initialVariantId={midnight256.id} />);

    fireEvent.click(addButton());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(message);
    expect(alert).toHaveClass('hs-alert--signal');
    expect(mocks.openMiniBag).not.toHaveBeenCalled();
  });

  it('clears an earlier alert after a successful add', async () => {
    mocks.addToCart
      .mockResolvedValueOnce({ ok: false, error: { code: 'unknown', message: 'Try again in a moment.' } })
      .mockResolvedValueOnce({ ok: true, data: cart });
    render(<ProductPurchase product={haloBudsPro} initialVariantId="" />);

    fireEvent.click(addButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in a moment.');
    await waitFor(() => expect(addButton()).toBeEnabled());

    fireEvent.click(addButton());
    await waitFor(() => expect(mocks.openMiniBag).toHaveBeenCalledWith(cart));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('disables the button with a loader while the add is pending, so it cannot submit twice', async () => {
    const pending = deferred<ActionResult<CartView>>();
    mocks.addToCart.mockReturnValue(pending.promise);
    render(<ProductPurchase product={haloBudsPro} initialVariantId="" />);

    fireEvent.click(addButton());

    await waitFor(() => expect(addButton()).toBeDisabled());
    expect(within(addButton()).getByRole('status')).toHaveClass('hs-loader');
    fireEvent.click(addButton());
    fireEvent.submit(addButton().closest('form') as HTMLFormElement);
    expect(mocks.addToCart).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve({ ok: true, data: cart });
      await pending.promise;
    });
    await waitFor(() => expect(addButton()).toBeEnabled());
    expect(mocks.openMiniBag).toHaveBeenCalledTimes(1);
  });
});
