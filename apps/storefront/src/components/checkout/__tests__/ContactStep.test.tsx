import type { ActionResult, CartView } from '@stella-shop/contracts';
import { routes } from '@stella-shop/contracts';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cartWithEmail,
  customerCart,
  guestCart,
  signedInCustomer,
} from '@/components/checkout/__fixtures__/checkout-forms';
import { ContactStep } from '@/components/checkout/ContactStep';
import { VALIDATION_MESSAGES } from '@/lib/validation';

const { setCheckoutEmail, push } = vi.hoisted(() => ({
  setCheckoutEmail: vi.fn<(input: { email: string }) => Promise<ActionResult<CartView>>>(),
  push: vi.fn(),
}));

vi.mock('@/lib/data/checkout-actions', () => ({ setCheckoutEmail }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-forms'));

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function emailInput() {
  return screen.getByLabelText('Email') as HTMLInputElement;
}

function continueButton() {
  return screen.getByRole('button', { name: 'Continue to address' });
}

async function submit() {
  await act(async () => {
    fireEvent.click(continueButton());
  });
}

describe('ContactStep', () => {
  beforeEach(() => {
    setCheckoutEmail.mockReset();
    push.mockReset();
  });

  it('shows a guest an empty email field and the sign-in link back to /checkout', () => {
    render(<ContactStep cart={guestCart} customer={null} />);
    expect(emailInput().value).toBe('');
    expect(emailInput()).not.toHaveAttribute('readonly');
    const link = screen.getByRole('link', { name: 'Sign in for faster checkout' });
    expect(link).toHaveAttribute('href', routes.login('/checkout'));
    expect(link).toHaveAttribute('href', '/account/login?next=%2Fcheckout');
    const button = continueButton();
    expect(button).toHaveClass('hs-btn--primary');
    expect(button).toHaveAttribute('type', 'submit');
  });

  it('prefills a guest with the email saved on the bag', () => {
    render(<ContactStep cart={cartWithEmail} customer={null} />);
    expect(emailInput().value).toBe('guest@stella.test');
  });

  it('blocks submit on an incomplete email with the validation copy', async () => {
    render(<ContactStep cart={guestCart} customer={null} />);
    await submit();
    expect(setCheckoutEmail).not.toHaveBeenCalled();
    expect(emailInput()).toHaveAccessibleDescription(VALIDATION_MESSAGES.required);

    fireEvent.change(emailInput(), { target: { value: 'name@' } });
    await submit();
    expect(setCheckoutEmail).not.toHaveBeenCalled();
    expect(emailInput()).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput()).toHaveAccessibleDescription('Enter a full email address, like name@example.com.');
  });

  it('shows a signed-in customer the account email read-only, with a hint and no sign-in link', () => {
    render(<ContactStep cart={guestCart} customer={signedInCustomer} />);
    expect(emailInput().value).toBe('layla@stella.test');
    expect(emailInput()).toHaveAttribute('readonly');
    expect(emailInput()).toHaveAccessibleDescription('Signed in as layla@stella.test');
    expect(screen.queryByRole('link', { name: 'Sign in for faster checkout' })).not.toBeInTheDocument();
  });

  it('saves the trimmed email once, is disabled with a loader while pending, then goes to next_step', async () => {
    const pending = deferred<ActionResult<CartView>>();
    setCheckoutEmail.mockReturnValue(pending.promise);
    render(<ContactStep cart={guestCart} customer={null} />);
    fireEvent.change(emailInput(), { target: { value: ' guest@stella.test ' } });

    const button = continueButton();
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Working' })).toBeInTheDocument();
    fireEvent.click(button);
    fireEvent.submit(button.closest('form') as HTMLFormElement);
    expect(setCheckoutEmail).toHaveBeenCalledExactlyOnceWith({ email: 'guest@stella.test' });
    expect(push).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve({ ok: true, data: { ...guestCart, email: 'guest@stella.test', next_step: 'address' } });
    });
    expect(push).toHaveBeenCalledExactlyOnceWith('/checkout?step=address');
  });

  it('submits the account email for a signed-in customer', async () => {
    setCheckoutEmail.mockResolvedValue({ ok: true, data: { ...customerCart, next_step: 'delivery' } });
    render(<ContactStep cart={customerCart} customer={signedInCustomer} />);
    await submit();
    expect(setCheckoutEmail).toHaveBeenCalledExactlyOnceWith({ email: 'layla@stella.test' });
    expect(push).toHaveBeenCalledExactlyOnceWith('/checkout?step=delivery');
  });

  it('puts a validation fieldError on the email field without an alert', async () => {
    setCheckoutEmail.mockResolvedValue({
      ok: false,
      error: {
        code: 'validation',
        message: 'Check the highlighted fields.',
        fieldErrors: { email: VALIDATION_MESSAGES.email },
      },
    });
    render(<ContactStep cart={guestCart} customer={null} />);
    fireEvent.change(emailInput(), { target: { value: 'guest@stella.test' } });
    await submit();
    expect(emailInput()).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput()).toHaveAccessibleDescription(VALIDATION_MESSAGES.email);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(continueButton()).toBeEnabled();
  });

  it('shows checkout_incomplete in a signal alert with a link to the bag', async () => {
    setCheckoutEmail.mockResolvedValue({
      ok: false,
      error: {
        code: 'checkout_incomplete',
        message: 'Something in your bag needs attention. Go back to your bag to fix it.',
      },
    });
    render(<ContactStep cart={guestCart} customer={null} />);
    fireEvent.change(emailInput(), { target: { value: 'guest@stella.test' } });
    await submit();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(alert).toHaveTextContent('Something in your bag needs attention. Go back to your bag to fix it.');
    expect(screen.getByRole('link', { name: 'Go to your bag' })).toHaveAttribute('href', '/cart');
    expect(push).not.toHaveBeenCalled();
  });

  it('shows other errors in a signal alert without a bag link, and clears it on the next submit', async () => {
    setCheckoutEmail
      .mockResolvedValueOnce({ ok: false, error: { code: 'unknown', message: 'Try again.' } })
      .mockResolvedValueOnce({ ok: true, data: { ...guestCart, next_step: 'address' } });
    render(<ContactStep cart={guestCart} customer={null} />);
    fireEvent.change(emailInput(), { target: { value: 'guest@stella.test' } });
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent('Try again.');
    expect(screen.queryByRole('link', { name: 'Go to your bag' })).not.toBeInTheDocument();

    await submit();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(push).toHaveBeenCalledExactlyOnceWith('/checkout?step=address');
  });
});
