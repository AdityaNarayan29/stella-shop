import type { ActionResult, CartView, LineItemView } from '@stella-shop/contracts';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  exceedsStockLine,
  haloBudsCart,
  haloBudsLine,
  outOfStockLine,
  unavailableLine,
  yogaMatLine,
} from '@/components/cart/__fixtures__/cart-page';
import { CART_LINE_IMAGE_SIZES, CartLineItem } from '@/components/cart/CartLineItem';

const { updateLineItem, removeLineItem } = vi.hoisted(() => ({
  updateLineItem: vi.fn<(input: { lineId: string; quantity: number }) => Promise<ActionResult<CartView>>>(),
  removeLineItem: vi.fn<(input: { lineId: string }) => Promise<ActionResult<CartView>>>(),
}));

vi.mock('@/lib/data/cart-actions', () => ({ updateLineItem, removeLineItem, addToCart: vi.fn() }));
vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart-page'));
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    sizes,
    unoptimized,
    fill: _fill,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { src: string; unoptimized?: boolean; fill?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} sizes={sizes} data-unoptimized={String(Boolean(unoptimized))} {...rest} />
  ),
}));

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function renderLine(line: LineItemView) {
  return render(
    <ul>
      <CartLineItem line={line} />
    </ul>,
  );
}

const ok: ActionResult<CartView> = { ok: true, data: haloBudsCart };

describe('CartLineItem', () => {
  beforeEach(() => {
    updateLineItem.mockReset().mockResolvedValue(ok);
    removeLineItem.mockReset().mockResolvedValue(ok);
  });

  it('renders thumbnail, title link to the variant, variant title, unit price, quantity and line total', () => {
    renderLine(yogaMatLine);

    const image = screen.getByRole('img', { name: 'Marina Yoga Mat Sea Blue' });
    expect(image).toHaveAttribute('src', yogaMatLine.thumbnail);
    expect(image).toHaveAttribute('sizes', CART_LINE_IMAGE_SIZES);
    expect(image).toHaveAttribute('data-unoptimized', 'true');

    expect(screen.getByRole('link', { name: 'Marina Yoga Mat' })).toHaveAttribute(
      'href',
      '/p/marina-yoga-mat?variant=variant_mat_sea_blue',
    );
    expect(screen.getByText('Sea Blue')).toBeInTheDocument();
    expect(screen.getByText(/Unit price/).parentElement).toHaveTextContent('AED 99.00');
    expect(screen.getByText(/Line total/).parentElement).toHaveTextContent('AED 198.00');
    expect(screen.getByRole('textbox', { name: 'Quantity for Marina Yoga Mat' })).toHaveValue('2');
    expect(screen.getByRole('button', { name: 'Remove Marina Yoga Mat' })).toHaveClass('hs-btn--tertiary');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('omits the variant title when it is null and strikes the original price on sale', () => {
    const { container } = renderLine(haloBudsLine);

    expect(screen.getByRole('img', { name: 'Halo Buds Pro' })).toBeInTheDocument();
    expect(container.querySelectorAll('.hs-t-small.hs-t-tone-muted')).toHaveLength(0);
    expect(screen.getByText(/Unit price/).parentElement).toHaveTextContent('AED 279.20');
    const original = screen.getByText('AED 349.00');
    expect(original).toHaveClass('line-through');
    expect(screen.getByText(/Line total/).parentElement).toHaveTextContent('AED 279.20');
  });

  it('calls updateLineItem with the line id and the new quantity', async () => {
    renderLine(yogaMatLine);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    });
    expect(updateLineItem).toHaveBeenCalledExactlyOnceWith({ lineId: 'cali_mat', quantity: 3 });

    await act(async () => {
      fireEvent.change(screen.getByRole('textbox', { name: 'Quantity for Marina Yoga Mat' }), {
        target: { value: '1' },
      });
    });
    expect(updateLineItem).toHaveBeenLastCalledWith({ lineId: 'cali_mat', quantity: 1 });
  });

  it('never goes below 1: Decrease is disabled at 1 and typing 0 does not call updateLineItem', async () => {
    renderLine(haloBudsLine);
    expect(screen.getByRole('button', { name: 'Decrease' })).toBeDisabled();

    await act(async () => {
      fireEvent.change(screen.getByRole('textbox', { name: 'Quantity for Halo Buds Pro' }), {
        target: { value: '0' },
      });
    });
    expect(updateLineItem).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Quantity for Halo Buds Pro' })).toHaveValue('1');
  });

  it('caps the quantity at min(10, max_quantity)', async () => {
    renderLine({ ...yogaMatLine, quantity: 3 });
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();

    await act(async () => {
      fireEvent.change(screen.getByRole('textbox', { name: 'Quantity for Marina Yoga Mat' }), {
        target: { value: '25' },
      });
    });
    expect(updateLineItem).not.toHaveBeenCalled();
  });

  it('calls removeLineItem with the line id', async () => {
    renderLine(yogaMatLine);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Remove Marina Yoga Mat' }));
    });
    expect(removeLineItem).toHaveBeenCalledExactlyOnceWith({ lineId: 'cali_mat' });
  });

  it('disables the controls and shows a loader while pending', async () => {
    const pending = deferred<ActionResult<CartView>>();
    removeLineItem.mockReturnValue(pending.promise);
    renderLine(yogaMatLine);
    const remove = screen.getByRole('button', { name: 'Remove Marina Yoga Mat' });

    fireEvent.click(remove);
    expect(remove).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Quantity for Marina Yoga Mat' })).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Updating Marina Yoga Mat' })).toBeInTheDocument();

    await act(async () => {
      pending.resolve(ok);
    });
    expect(screen.queryByRole('status', { name: 'Updating Marina Yoga Mat' })).not.toBeInTheDocument();
  });

  it('shows the error message on that line and restores the quantity when the update fails', async () => {
    updateLineItem.mockResolvedValue({
      ok: false,
      error: { code: 'out_of_stock', message: 'Only 3 left. Lower the quantity to continue.' },
    });
    renderLine(yogaMatLine);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(alert).toHaveTextContent('Only 3 left. Lower the quantity to continue.');
    expect(screen.getByRole('textbox', { name: 'Quantity for Marina Yoga Mat' })).toHaveValue('2');
  });

  it('shows the error message when remove fails', async () => {
    removeLineItem.mockResolvedValue({
      ok: false,
      error: { code: 'unknown', message: 'Something went wrong. Try again in a moment.' },
    });
    renderLine(yogaMatLine);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Remove Marina Yoga Mat' }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong. Try again in a moment.');
  });

  it.each([
    [outOfStockLine, 'This item is out of stock. Remove it to continue.'],
    [exceedsStockLine, 'Only 2 left. Lower the quantity to continue.'],
    [unavailableLine, 'This item is no longer available. Remove it to continue.'],
  ])('shows the signal alert for issue %#', (line, copy) => {
    renderLine(line);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(within(alert).getByText(copy)).toBeInTheDocument();
  });

  it('keeps max at 1 for an out-of-stock line so the quantity stays valid', () => {
    renderLine(outOfStockLine);
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
  });
});
