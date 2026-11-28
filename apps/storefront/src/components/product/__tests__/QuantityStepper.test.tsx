import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from '../QuantityStepper';

vi.mock('@hire-stella/ui', () => import('@/components/product/__fixtures__/hire-stella-ui-product'));

function Controlled({ max, initial = 1 }: { max: number; initial?: number }) {
  const [value, setValue] = useState(initial);
  return <QuantityStepper value={value} onChange={setValue} max={max} />;
}

describe('QuantityStepper', () => {
  it('is labelled "Quantity" and never exceeds max', () => {
    render(<Controlled max={5} />);

    const input = screen.getByLabelText('Quantity');
    const increase = screen.getByRole('button', { name: 'Increase' });
    for (let i = 0; i < 8; i += 1) fireEvent.click(increase);
    expect(input).toHaveValue('5');
    expect(increase).toBeDisabled();

    fireEvent.change(input, { target: { value: '9' } });
    expect(input).toHaveValue('5');
  });

  it('never goes below 1', () => {
    render(<Controlled max={5} />);
    expect(screen.getByRole('button', { name: 'Decrease' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '0' } });
    expect(screen.getByLabelText('Quantity')).toHaveValue('1');
  });

  it('clamps a value above max and treats max below 1 as 1', () => {
    const { rerender } = render(<QuantityStepper value={8} onChange={() => {}} max={5} />);
    expect(screen.getByLabelText('Quantity')).toHaveValue('5');
    rerender(<QuantityStepper value={1} onChange={() => {}} max={0} />);
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
  });

  it('disables the input and buttons when disabled', () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={2} onChange={onChange} max={5} disabled />);

    expect(screen.getByLabelText('Quantity')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease' })).toBeDisabled();
  });
});
