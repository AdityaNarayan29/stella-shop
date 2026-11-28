import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  orderFixture,
  orderWithoutAddress2,
  regularLine,
  saleLine,
  singleVariantLine,
} from '@/components/account/__fixtures__/orders';
import { OrderDetails } from '@/components/account/OrderDetails';
import { formatMoney } from '@/lib/format/money';

vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

/** Testing Library collapses all whitespace (incl. formatMoney's no-break space) to plain spaces. */
const money = (amount: number) => formatMoney({ amount, currency_code: 'aed' }).replace(/\s/g, ' ');

function section(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 2, name });
  const region = heading.closest('section');
  if (!region) throw new Error(`No section for ${name}`);
  return region;
}

function lineItem(title: string): HTMLElement {
  const item = screen.getByRole('link', { name: title }).closest('li');
  if (!item) throw new Error(`No line for ${title}`);
  return item;
}

describe('OrderDetails', () => {
  it('renders no h1 (the page owns it)', () => {
    render(<OrderDetails order={orderFixture} />);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('shows the order number, placed date in Dubai time and status', () => {
    render(<OrderDetails order={orderFixture} />);
    const header = section('Order #1042');
    expect(within(header).getByText('#1042', { exact: false })).toBeInTheDocument();
    expect(within(header).getByText('29 Nov 2026')).toHaveAttribute('datetime', orderFixture.created_at);
    expect(within(header).getByText('Placed')).toHaveClass('hs-status', 'hs-status--queued');
  });

  it('shows contact, every address line, delivery method with price and payment', () => {
    render(<OrderDetails order={orderFixture} />);
    expect(within(section('Contact')).getByText('layla@stella.test')).toBeInTheDocument();

    const address = section('Delivery address');
    for (const line of [
      'Layla Haddad',
      'Marina Gate 2, Al Marsa Street',
      'Apartment 1804',
      'Dubai Marina',
      'Dubai',
      '+971501234567',
    ]) {
      expect(within(address).getByText(line)).toBeInTheDocument();
    }

    expect(section('Delivery method')).toHaveTextContent(`Standard delivery · ${money(25)}`);
    expect(within(section('Payment')).getByText('Pay on delivery (test)')).toBeInTheDocument();
  });

  it('omits an empty address_2', () => {
    render(<OrderDetails order={orderWithoutAddress2} />);
    const address = section('Delivery address').querySelector('address');
    expect(address?.children).toHaveLength(5);
    expect(within(section('Delivery address')).queryByText('Apartment 1804')).not.toBeInTheDocument();
  });

  it('shows each line with product link, variant, quantity, unit price and line total', () => {
    render(<OrderDetails order={orderFixture} />);
    expect(within(section('Items')).getAllByRole('listitem')).toHaveLength(3);

    for (const line of [saleLine, regularLine, singleVariantLine]) {
      const item = lineItem(line.product_title);
      expect(within(item).getByRole('link', { name: line.product_title })).toHaveAttribute(
        'href',
        `/p/${line.product_handle}`,
      );
      if (line.variant_title) expect(within(item).getByText(line.variant_title)).toBeInTheDocument();
      expect(within(item).getByText(`Quantity: ${line.quantity}`)).toBeInTheDocument();
      expect(item).toHaveTextContent(`${money(line.unit_price.amount)} each`);
      expect(item).toHaveTextContent(`Line total ${money(line.total.amount)}`);
    }
  });

  it('strikes through the original price on a sale line only', () => {
    render(<OrderDetails order={orderFixture} />);
    const original = money(349);

    const sale = lineItem('Halo Buds Pro');
    const struck = within(sale).getByText(original);
    expect(struck.tagName).toBe('S');
    expect(struck).toHaveClass('text-hs-text-muted', 'line-through');
    expect(within(sale).getByText('Original price')).toBeInTheDocument();

    for (const title of ['Marina Yoga Mat', 'Karak Co Chai Blend']) {
      const item = lineItem(title);
      expect(item.querySelector('s, .line-through')).toBeNull();
      expect(within(item).queryByText('Original price')).not.toBeInTheDocument();
    }
  });

  it('renders thumbnails with product + variant alt, explicit sizes, and unoptimized only for SVG', () => {
    render(<OrderDetails order={orderFixture} />);
    // SVG: unoptimized, so the file store URL is used as is (no /_next/image, no srcset).
    const svg = screen.getByRole('img', { name: 'Halo Buds Pro Pearl White' });
    expect(svg).toHaveAttribute('src', saleLine.thumbnail);
    expect(svg).not.toHaveAttribute('srcset');

    const png = screen.getByRole('img', { name: 'Karak Co Chai Blend' });
    expect(png).toHaveAttribute('sizes', '80px');
    expect(png.getAttribute('src')).toContain('/_next/image?url=');
    expect(png).toHaveAttribute('width', '80');

    expect(within(lineItem('Marina Yoga Mat')).queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows Items, Delivery, VAT included and Total in a description list via formatMoney', () => {
    render(<OrderDetails order={orderFixture} />);
    const totals = section('Totals');
    const rows = Array.from(totals.querySelectorAll('dl > div')).map((row) => [
      row.querySelector('dt')?.textContent,
      row.querySelector('dd')?.textContent,
    ]);
    expect(rows).toEqual([
      ['Items', formatMoney(orderFixture.totals.item_subtotal)],
      ['Delivery', formatMoney(orderFixture.totals.shipping_total)],
      ['VAT included', formatMoney(orderFixture.totals.tax_total)],
      ['Total', formatMoney(orderFixture.totals.total)],
    ]);
  });
});
