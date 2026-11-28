import type { ProductVariant } from '@stella-shop/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { aurora, haloBudsPro, variantTitled } from '../__fixtures__/product-detail';
import { VariantPicker } from '../VariantPicker';

vi.mock('@hire-stella/ui', () => import('@/components/product/__fixtures__/hire-stella-ui-product'));

const sand128 = variantTitled(aurora, '128 GB / Sand');

function Controlled({ initial }: { initial: ProductVariant }) {
  const [selected, setSelected] = useState(initial);
  return (
    <>
      <VariantPicker product={aurora} selected={selected} onChange={setSelected} />
      <output>{selected.title}</output>
    </>
  );
}

describe('VariantPicker', () => {
  it('renders one labelled radio group per option inside a fieldset with a visible legend', () => {
    render(<VariantPicker product={aurora} selected={sand128} onChange={() => {}} />);

    expect(screen.getByRole('radiogroup', { name: 'Storage' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Colour' })).toBeInTheDocument();
    expect(screen.getAllByRole('group').map((group) => group.tagName)).toEqual(['FIELDSET', 'FIELDSET']);
    expect(screen.getByText('Storage', { selector: 'legend' })).toBeVisible();
  });

  it('checks the selected values', () => {
    render(<VariantPicker product={aurora} selected={sand128} onChange={() => {}} />);

    const storage = screen.getByRole('radiogroup', { name: 'Storage' });
    expect(within(storage).getByRole('radio', { name: '128 GB' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Sand' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Midnight' })).toHaveAttribute('aria-checked', 'false');
  });

  it('marks 256 GB unavailable while Sand is selected, but keeps it selectable', () => {
    const onChange = vi.fn();
    render(<VariantPicker product={aurora} selected={sand128} onChange={onChange} />);

    const unavailable = screen.getByRole('radio', { name: '256 GB, unavailable' });
    expect(screen.getByText('256 GB')).toHaveClass('line-through', 'text-hs-text-muted');
    expect(unavailable).toBeEnabled();

    fireEvent.click(unavailable);
    expect(onChange).toHaveBeenCalledWith(variantTitled(aurora, '256 GB / Sand'));
  });

  it('shows 256 GB as available with Midnight selected', () => {
    render(
      <VariantPicker
        product={aurora}
        selected={variantTitled(aurora, '128 GB / Midnight')}
        onChange={() => {}}
      />,
    );

    expect(screen.getByRole('radio', { name: '256 GB' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /unavailable/ })).not.toBeInTheDocument();
  });

  it('moves selection and focus with arrow keys, wrapping around', () => {
    render(<Controlled initial={sand128} />);

    const storage = screen.getByRole('radiogroup', { name: 'Storage' });
    const first = within(storage).getByRole('radio', { name: '128 GB' });
    expect(first).toHaveAttribute('tabindex', '0');
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('256 GB / Sand');
    const second = within(storage).getByRole('radio', { name: '256 GB, unavailable' });
    expect(second).toHaveAttribute('aria-checked', 'true');
    expect(second).toHaveFocus();
    expect(first).toHaveAttribute('tabindex', '-1');

    fireEvent.keyDown(second, { key: 'ArrowDown' });
    expect(screen.getByRole('status')).toHaveTextContent('128 GB / Sand');

    fireEvent.keyDown(within(storage).getByRole('radio', { name: '128 GB' }), { key: 'ArrowLeft' });
    expect(screen.getByRole('status')).toHaveTextContent('256 GB / Sand');

    const colour = screen.getByRole('radiogroup', { name: 'Colour' });
    fireEvent.keyDown(within(colour).getByRole('radio', { name: 'Sand, unavailable' }), { key: 'ArrowUp' });
    expect(screen.getByRole('status')).toHaveTextContent('256 GB / Midnight');
    expect(within(colour).getByRole('radio', { name: 'Midnight' })).toHaveFocus();
  });

  it('does not call onChange when the checked value is clicked again', () => {
    const onChange = vi.fn();
    render(<VariantPicker product={aurora} selected={sand128} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Sand' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders nothing for a product without options', () => {
    const { container } = render(
      <VariantPicker
        product={haloBudsPro}
        selected={variantTitled(haloBudsPro, 'Default')}
        onChange={() => {}}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
