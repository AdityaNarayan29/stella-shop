import type { ActionResult, AddressInput, CartView } from '@stella-shop/contracts';
import { UAE_EMIRATES } from '@stella-shop/contracts';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cartWithAddress,
  customerCart,
  guestCart,
  savedAddress,
  signedInCustomer,
} from '@/components/checkout/__fixtures__/checkout-forms';
import { AddressStep } from '@/components/checkout/AddressStep';
import { VALIDATION_MESSAGES } from '@/lib/validation';

const { setCheckoutAddress, push } = vi.hoisted(() => ({
  setCheckoutAddress: vi.fn<(input: AddressInput) => Promise<ActionResult<CartView>>>(),
  push: vi.fn(),
}));

vi.mock('@/lib/data/checkout-actions', () => ({ setCheckoutAddress }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-forms'));

const LABELS = {
  first_name: 'First name',
  last_name: 'Last name',
  phone: 'Mobile',
  province: 'Emirate',
  city: 'Area or city',
  address_1: 'Street address',
  address_2: 'Building, villa or apartment (optional)',
} as const;

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function control(name: keyof typeof LABELS) {
  return screen.getByLabelText(LABELS[name]) as HTMLInputElement | HTMLSelectElement;
}

function fill(name: keyof typeof LABELS, value: string) {
  fireEvent.change(control(name), { target: { value } });
}

function continueButton() {
  return screen.getByRole('button', { name: 'Continue to delivery' });
}

async function submit() {
  await act(async () => {
    fireEvent.click(continueButton());
  });
}

function fillGuestAddress() {
  fill('first_name', ' Sara ');
  fill('last_name', 'Khan');
  fill('phone', '0501234567');
  fill('province', 'Sharjah');
  fill('city', 'Al Majaz');
  fill('address_1', 'Corniche Street 4');
}

describe('AddressStep', () => {
  beforeEach(() => {
    setCheckoutAddress.mockReset();
    push.mockReset();
  });

  it('renders every field empty for a guest, the mobile hint, the fixed country and one primary button', () => {
    render(<AddressStep cart={guestCart} customer={null} />);
    for (const name of Object.keys(LABELS) as Array<keyof typeof LABELS>) {
      expect(control(name).value).toBe('');
    }
    expect(control('phone')).toHaveAttribute('type', 'tel');
    expect(control('phone')).toHaveAccessibleDescription('UAE mobile, like 050 123 4567');
    expect(screen.getByText('United Arab Emirates')).toBeInTheDocument();
    expect(continueButton()).toHaveClass('hs-btn--primary');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('offers exactly the 7 emirates after the placeholder', () => {
    render(<AddressStep cart={guestCart} customer={null} />);
    const options = within(control('province')).getAllByRole('option') as HTMLOptionElement[];
    expect(options[0]).toHaveTextContent('Choose your emirate');
    expect(options[0]).toHaveValue('');
    const emirates = options.filter((option) => option.value !== '').map((option) => option.value);
    expect(emirates).toEqual([...UAE_EMIRATES]);
    expect(emirates).toHaveLength(7);
  });

  it('prefills first and last name and phone from the customer when the bag has no address', () => {
    render(<AddressStep cart={customerCart} customer={signedInCustomer} />);
    expect(control('first_name').value).toBe('Layla');
    expect(control('last_name').value).toBe('Haddad');
    expect(control('phone').value).toBe('+971501234567');
    expect(control('province').value).toBe('');
    expect(control('address_1').value).toBe('');
  });

  it('prefills from the saved shipping address before the customer', () => {
    render(<AddressStep cart={cartWithAddress} customer={signedInCustomer} />);
    expect(control('first_name').value).toBe('Omar');
    expect(control('last_name').value).toBe('Saeed');
    expect(control('phone').value).toBe('+971529876543');
    expect(control('province').value).toBe('Dubai');
    expect(control('city').value).toBe('Dubai Marina');
    expect(control('address_1').value).toBe('Marina Walk 12');
    expect(control('address_2').value).toBe('Tower B, 1204');
  });

  it('blocks submit until required fields and the UAE mobile are valid', async () => {
    render(<AddressStep cart={guestCart} customer={null} />);
    await submit();
    expect(setCheckoutAddress).not.toHaveBeenCalled();
    for (const name of ['first_name', 'last_name', 'phone', 'province', 'city', 'address_1'] as const) {
      expect(control(name)).toHaveAccessibleDescription(VALIDATION_MESSAGES.required);
    }
    expect(control('address_2')).not.toHaveAttribute('aria-invalid');

    fillGuestAddress();
    fill('phone', '04 123 4567');
    await submit();
    expect(setCheckoutAddress).not.toHaveBeenCalled();
    expect(control('phone')).toHaveAccessibleDescription(VALIDATION_MESSAGES.uaeMobile);
  });

  it('submits the trimmed values with country_code ae, postal_code "" and address_2 "" when blank', async () => {
    setCheckoutAddress.mockResolvedValue({ ok: true, data: { ...guestCart, next_step: 'delivery' } });
    render(<AddressStep cart={guestCart} customer={null} />);
    fillGuestAddress();
    await submit();
    expect(setCheckoutAddress).toHaveBeenCalledExactlyOnceWith({
      first_name: 'Sara',
      last_name: 'Khan',
      phone: '0501234567',
      address_1: 'Corniche Street 4',
      address_2: '',
      city: 'Al Majaz',
      province: 'Sharjah',
      country_code: 'ae',
      postal_code: '',
    });
    expect(push).toHaveBeenCalledExactlyOnceWith('/checkout?step=delivery');
  });

  it('resubmits a saved address unchanged', async () => {
    setCheckoutAddress.mockResolvedValue({ ok: true, data: { ...cartWithAddress, next_step: 'review' } });
    render(<AddressStep cart={cartWithAddress} customer={signedInCustomer} />);
    await submit();
    const { id: _id, ...input } = savedAddress;
    expect(setCheckoutAddress).toHaveBeenCalledExactlyOnceWith(input);
    expect(push).toHaveBeenCalledExactlyOnceWith('/checkout?step=review');
  });

  it('is disabled with a loader while pending and a second click does not call the action again', async () => {
    const pending = deferred<ActionResult<CartView>>();
    setCheckoutAddress.mockReturnValue(pending.promise);
    render(<AddressStep cart={guestCart} customer={null} />);
    fillGuestAddress();

    const button = continueButton();
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Working' })).toBeInTheDocument();
    fireEvent.click(button);
    fireEvent.submit(button.closest('form') as HTMLFormElement);
    expect(setCheckoutAddress).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve({ ok: true, data: { ...guestCart, next_step: 'delivery' } });
    });
    expect(push).toHaveBeenCalledExactlyOnceWith('/checkout?step=delivery');
  });

  it('shows each validation fieldError on its field, without an alert', async () => {
    setCheckoutAddress.mockResolvedValue({
      ok: false,
      error: {
        code: 'validation',
        message: 'Check the highlighted fields.',
        fieldErrors: { phone: VALIDATION_MESSAGES.uaeMobile, city: 'Enter your area or city.' },
      },
    });
    render(<AddressStep cart={guestCart} customer={null} />);
    fillGuestAddress();
    await submit();
    expect(control('phone')).toHaveAttribute('aria-invalid', 'true');
    expect(control('phone')).toHaveAccessibleDescription(VALIDATION_MESSAGES.uaeMobile);
    expect(control('city')).toHaveAccessibleDescription('Enter your area or city.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(continueButton()).toBeEnabled();
  });

  it('shows checkout_incomplete in a signal alert with a link to the bag', async () => {
    setCheckoutAddress.mockResolvedValue({
      ok: false,
      error: {
        code: 'checkout_incomplete',
        message: 'Something in your bag needs attention. Go back to your bag to fix it.',
      },
    });
    render(<AddressStep cart={guestCart} customer={null} />);
    fillGuestAddress();
    await submit();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(alert).toHaveTextContent('Something in your bag needs attention.');
    expect(within(alert).getByRole('link', { name: 'Go to your bag' })).toHaveAttribute('href', '/cart');
    expect(push).not.toHaveBeenCalled();
  });
});
