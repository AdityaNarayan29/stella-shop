import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StepSummary } from '@/components/checkout/StepSummary';

vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-shell'));

describe('StepSummary', () => {
  it('shows the title and summary lines with an "Edit address" link to the address step', () => {
    render(
      <StepSummary
        step="address"
        title="Delivery address"
        lines={['Layla Haddad', 'Villa 12, Al Wasl Road', 'Jumeirah 1, Dubai', '+971 50 123 4567']}
      />,
    );

    const card = screen.getByRole('region', { name: 'Delivery address' });
    expect(screen.getByRole('heading', { name: 'Delivery address' })).toBeInTheDocument();
    expect(card).toHaveTextContent('Villa 12, Al Wasl Road');
    expect(card).toHaveTextContent('+971 50 123 4567');

    const edit = screen.getByRole('link', { name: 'Edit address' });
    expect(edit).toHaveAttribute('href', '/checkout?step=address');
    expect(edit).toHaveClass('hs-btn', 'hs-btn--tertiary');
    expect(edit.querySelector('button')).toBeNull();
  });

  it('names the link after its own step', () => {
    render(<StepSummary step="delivery" title="Delivery" lines={['Express delivery, next day']} />);

    expect(screen.getByRole('link', { name: 'Edit delivery' })).toHaveAttribute(
      'href',
      '/checkout?step=delivery',
    );
  });
});
