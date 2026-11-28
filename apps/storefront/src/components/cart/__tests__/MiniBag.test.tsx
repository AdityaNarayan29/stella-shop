import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  auroraLine,
  chaiLine,
  miniBagCart,
  miniBagCartWithIssues,
} from '@/components/cart/__fixtures__/mini-bag';
import { MiniBag } from '@/components/cart/MiniBag';
import { closeMiniBag, getSnapshot, openMiniBag } from '@/components/cart/mini-bag-store';
import { formatMoney } from '@/lib/format/money';

vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart'));

function openWith(cart = miniBagCart) {
  act(() => openMiniBag(cart));
  return screen.getByRole('dialog', { name: 'Added to your bag' });
}

describe('MiniBag', () => {
  afterEach(() => {
    act(() => closeMiniBag());
    document.documentElement.removeAttribute('dir');
  });

  it('is not open initially', () => {
    render(<MiniBag />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens after openMiniBag with each line and the subtotal', () => {
    render(<MiniBag />);
    const dialog = openWith();

    const items = within(within(dialog).getByRole('list', { name: 'Items in your bag' })).getAllByRole(
      'listitem',
    );
    expect(items).toHaveLength(2);

    const [aurora, chai] = items;
    expect(aurora).toHaveTextContent('Aurora X5 Smartphone');
    expect(aurora).toHaveTextContent('256 GB / Midnight');
    expect(aurora).toHaveTextContent('Qty 2');
    // textContent, not toHaveTextContent: formatMoney uses a no-break space that the matcher normalizes away.
    expect(aurora?.textContent).toContain(formatMoney(auroraLine.total));
    expect(within(aurora as HTMLElement).getByRole('img')).toHaveAttribute(
      'alt',
      'Aurora X5 Smartphone 256 GB / Midnight',
    );

    expect(chai).toHaveTextContent('Karak Co. Chai Blend');
    expect(chai).toHaveTextContent('Qty 1');
    expect(chai?.textContent).toContain(formatMoney(chaiLine.total));
    expect(within(chai as HTMLElement).queryByText('null')).not.toBeInTheDocument();
    expect(within(chai as HTMLElement).queryByRole('img')).not.toBeInTheDocument();

    expect(within(dialog).getByText('VAT incl.')).toBeInTheDocument();
    expect(formatMoney(miniBagCart.totals.item_subtotal)).toBe('AED\u00a03,837.50');
    const subtotal = within(dialog).getByText((_, element) => element?.textContent === 'AED\u00a03,837.50');
    expect(subtotal.previousElementSibling).toHaveTextContent('Subtotal VAT incl.');
  });

  it('shows no toast or status message', () => {
    render(<MiniBag />);
    openWith();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('moves focus into the drawer on open', () => {
    render(<MiniBag />);
    const dialog = openWith();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('"View bag" is a secondary-styled link to /cart with no button inside', () => {
    render(<MiniBag />);
    const dialog = openWith();

    const link = within(dialog).getByRole('link', { name: 'View bag' });
    expect(link).toHaveAttribute('href', '/cart');
    expect(link).toHaveClass('hs-btn', 'hs-btn--secondary');
    expect(link.querySelector('button')).toBeNull();
    expect(dialog.querySelector('button a')).toBeNull();
  });

  it('"Go to checkout" is the only primary, a link to /checkout next to "View bag"', () => {
    render(<MiniBag />);
    const dialog = openWith();

    const checkout = within(dialog).getByRole('link', { name: 'Go to checkout' });
    expect(checkout).toHaveAttribute('href', '/checkout');
    expect(checkout).toHaveClass('hs-btn', 'hs-btn--primary', 'hs-btn--product', 'hs-btn--full');
    expect(checkout.querySelector('button')).toBeNull();
    expect(within(dialog).getByRole('link', { name: 'View bag' })).toHaveAttribute('href', '/cart');
    expect(dialog.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
    expect(
      within(dialog).queryByText('Fix the items in your bag to go to checkout.'),
    ).not.toBeInTheDocument();
  });

  it('clicking "Go to checkout" closes the mini-bag', () => {
    render(<MiniBag />);
    const dialog = openWith();

    fireEvent.click(within(dialog).getByRole('link', { name: 'Go to checkout' }));

    expect(getSnapshot().open).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('with has_issues hides "Go to checkout" and asks to fix the bag', () => {
    render(<MiniBag />);
    const dialog = openWith(miniBagCartWithIssues);

    expect(within(dialog).queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument();
    expect(within(dialog).getByText('Fix the items in your bag to go to checkout.')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'View bag' })).toHaveAttribute('href', '/cart');
    expect(dialog.querySelector('.hs-btn--primary')).toBeNull();
  });

  it('"Continue shopping" is a tertiary button that closes the drawer', () => {
    render(<MiniBag />);
    const dialog = openWith();

    const button = within(dialog).getByRole('button', { name: 'Continue shopping' });
    expect(button).toHaveClass('hs-btn--tertiary');
    fireEvent.click(button);

    expect(getSnapshot().open).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes with the close control', () => {
    render(<MiniBag />);
    const dialog = openWith();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(getSnapshot().open).toBe(false);
  });

  it('closes with Escape', () => {
    render(<MiniBag />);
    const dialog = openWith();

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(getSnapshot().open).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens from the right for ltr', () => {
    render(<MiniBag />);
    expect(openWith()).toHaveClass('hs-drawer--right');
  });

  it('opens from the left for rtl', () => {
    document.documentElement.dir = 'rtl';
    render(<MiniBag />);
    expect(openWith()).toHaveClass('hs-drawer--left');
  });
});
