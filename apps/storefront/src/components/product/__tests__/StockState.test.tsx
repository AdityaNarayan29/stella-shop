import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aurora, haloBudsPro, variantTitled, zephyrDeskFan } from '../__fixtures__/product-detail';
import { StockState } from '../StockState';

function expectIconWithText(text: string) {
  const label = screen.getByText(text);
  const icon = label.parentElement?.querySelector('svg');
  expect(icon).toHaveAttribute('aria-hidden', 'true');
  expect(icon).toHaveAttribute('stroke-width', '1.5');
}

describe('StockState', () => {
  it('shows "Only 5 left" for aurora 256 GB / Midnight', () => {
    render(<StockState variant={variantTitled(aurora, '256 GB / Midnight')} />);
    expectIconWithText('Only 5 left');
  });

  it('shows "Out of stock" for zephyr-desk-fan', () => {
    render(<StockState variant={variantTitled(zephyrDeskFan, 'White')} />);
    expectIconWithText('Out of stock');
  });

  it('shows "In stock" at 10 or more (or unmanaged stock)', () => {
    render(<StockState variant={variantTitled(haloBudsPro, 'Default')} />);
    expectIconWithText('In stock');
  });

  it('shows "Only 1 left" at the lowest stock', () => {
    render(<StockState variant={{ in_stock: true, max_quantity: 1 }} />);
    expect(screen.getByText('Only 1 left')).toBeInTheDocument();
  });
});
