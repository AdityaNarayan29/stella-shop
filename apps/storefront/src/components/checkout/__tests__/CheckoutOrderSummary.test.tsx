import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { deliveryChosenCart, noDeliveryCart } from '@/components/checkout/__fixtures__/checkout-shell';
import { CheckoutOrderSummary } from '@/components/checkout/CheckoutOrderSummary';

vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-shell'));

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { src: string; unoptimized?: boolean; fill?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} data-unoptimized={String(Boolean(unoptimized))} {...rest} />
  ),
}));

/** The value cell (`dd`) next to a totals label (`dt`). */
function totalsValue(scope: HTMLElement, label: string): string {
  const term = within(scope).getByText(label, { selector: 'span' }).closest('dt');
  return (term?.nextElementSibling?.textContent ?? '').replace(/\s+/g, ' ');
}

describe('CheckoutOrderSummary', () => {
  it('shows subtotal, delivery, VAT included and total formatted as AED in the desktop aside', () => {
    render(<CheckoutOrderSummary cart={deliveryChosenCart} />);

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(aside).toHaveClass('lg:sticky');
    expect(totalsValue(aside, 'Subtotal')).toBe('AED 477.20');
    expect(totalsValue(aside, 'Delivery')).toBe('AED 20.00');
    expect(totalsValue(aside, 'VAT included')).toBe('AED 23.68');
    expect(totalsValue(aside, 'Total')).toBe('AED 497.20');
  });

  it('shows each line with thumbnail, title, variant, quantity and line total', () => {
    render(<CheckoutOrderSummary cart={deliveryChosenCart} />);

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    const lines = within(within(aside).getByRole('list', { name: 'Items in your order' })).getAllByRole(
      'listitem',
    );
    expect(lines).toHaveLength(2);

    const [mat, buds] = lines;
    expect(
      within(mat as HTMLElement).getByRole('img', { name: 'Marina Yoga Mat, Sea Blue' }),
    ).toHaveAttribute('data-unoptimized', 'true');
    expect(mat).toHaveTextContent('Sea Blue');
    expect(mat).toHaveTextContent('Qty 2');
    expect(mat).toHaveTextContent('Line total AED 198.00');
    expect(within(buds as HTMLElement).getByRole('img', { name: 'Halo Buds Pro' })).toBeInTheDocument();
    expect(buds).toHaveTextContent('Qty 1');
    expect(buds).toHaveTextContent('AED 279.20');
  });

  it('says "Choose a delivery option" when no shipping method is set', () => {
    render(<CheckoutOrderSummary cart={noDeliveryCart} />);

    const aside = screen.getByRole('complementary', { name: 'Order summary' });
    expect(totalsValue(aside, 'Delivery')).toBe('Choose a delivery option');
    expect(totalsValue(aside, 'Total')).toBe('AED 477.20');
  });

  it('on mobile, a collapsed accordion names the total and reveals the lines by role when opened', () => {
    render(<CheckoutOrderSummary cart={deliveryChosenCart} />);

    const trigger = screen.getByRole('button', { name: /^Show order summary \(AED\s497\.20\)$/ });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger.closest('.lg\\:hidden')).not.toBeNull();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const panelId = trigger.getAttribute('aria-controls') ?? '';
    const panel = document.getElementById(panelId);
    expect(panel).not.toBeNull();
    const list = within(panel as HTMLElement).getByRole('list', { name: 'Items in your order' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(totalsValue(panel as HTMLElement, 'Total')).toBe('AED 497.20');
  });
});
