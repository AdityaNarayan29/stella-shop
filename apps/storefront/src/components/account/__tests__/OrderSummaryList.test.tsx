import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { orderSummariesFixture } from '@/components/account/__fixtures__/orders';
import { itemCountLabel, OrderSummaryList } from '@/components/account/OrderSummaryList';
import { formatMoney } from '@/lib/format/money';

vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

/** Testing Library collapses all whitespace (incl. formatMoney's no-break space) to plain spaces. */
const money = (amount: number) => formatMoney({ amount, currency_code: 'aed' }).replace(/\s/g, ' ');

describe('OrderSummaryList', () => {
  it('renders one list item with one link per order to its account order page', () => {
    render(<OrderSummaryList orders={orderSummariesFixture} />);
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getAllByRole('link')).toHaveLength(2);

    expect(screen.getByRole('link', { name: /Order #1042/ })).toHaveAttribute(
      'href',
      '/account/orders/order_01JDXYZ',
    );
    expect(screen.getByRole('link', { name: /Order #1007/ })).toHaveAttribute(
      'href',
      '/account/orders/order_01JCABC',
    );
  });

  it('shows date (Dubai time), status label, item count and total in each row', () => {
    render(<OrderSummaryList orders={orderSummariesFixture} />);

    const first = screen.getByRole('link', { name: /Order #1042/ });
    expect(within(first).getByText('29 Nov 2026')).toBeInTheDocument();
    expect(within(first).getByText('Placed')).toHaveClass('hs-status--queued');
    expect(within(first).getByText('1 item')).toBeInTheDocument();
    expect(within(first).getByText(money(279.2))).toBeInTheDocument();

    const second = screen.getByRole('link', { name: /Order #1007/ });
    expect(within(second).getByText('3 Oct 2026')).toBeInTheDocument();
    expect(within(second).getByText('Delivered')).toHaveClass('hs-status--complete');
    expect(within(second).getByText('3 items')).toBeInTheDocument();
    expect(within(second).getByText(money(1899))).toBeInTheDocument();
  });

  it('puts no button inside the row links', () => {
    render(<OrderSummaryList orders={orderSummariesFixture} />);
    for (const link of screen.getAllByRole('link')) {
      expect(within(link).queryByRole('button')).not.toBeInTheDocument();
    }
  });

  it('renders nothing for no orders (the page shows the empty state)', () => {
    const { container } = render(<OrderSummaryList orders={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('itemCountLabel', () => {
  it.each([
    [1, '1 item'],
    [0, '0 items'],
    [3, '3 items'],
  ])('labels %d as %s', (count, label) => {
    expect(itemCountLabel(count)).toBe(label);
  });
});
