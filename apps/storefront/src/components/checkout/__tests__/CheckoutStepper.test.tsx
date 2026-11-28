import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutStepper } from '@/components/checkout/CheckoutStepper';

vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-shell'));

function stepItems() {
  const nav = screen.getByRole('navigation', { name: 'Checkout steps' });
  return within(nav).getAllByRole('listitem');
}

describe('CheckoutStepper', () => {
  it('lists the five steps in order', () => {
    render(<CheckoutStepper current="contact" nextStep="contact" />);

    expect(stepItems().map((item) => item.querySelector('.hs-step__label')?.textContent)).toEqual([
      'Contact',
      'Address',
      'Delivery',
      'Payment',
      'Review',
    ]);
  });

  it('with nextStep delivery and current contact, marks Contact and Address complete and Contact current', () => {
    render(<CheckoutStepper current="contact" nextStep="delivery" />);

    const [contact, address, delivery, payment, review] = stepItems();
    expect(contact).toHaveAttribute('aria-current', 'step');
    expect(contact).toHaveTextContent('Completed');
    expect(address).toHaveTextContent('Completed');
    expect(address).not.toHaveAttribute('aria-current');
    for (const item of [delivery, payment, review]) {
      expect(item).not.toHaveTextContent('Completed');
      expect(item).not.toHaveAttribute('aria-current');
    }
  });

  it('on review with everything saved, the first four steps are complete and Review is current', () => {
    render(<CheckoutStepper current="review" nextStep="review" />);

    const items = stepItems();
    expect(items.slice(0, 4).every((item) => item.textContent?.includes('Completed'))).toBe(true);
    expect(items[4]).toHaveAttribute('aria-current', 'step');
    expect(items[4]).not.toHaveTextContent('Completed');
  });
});
