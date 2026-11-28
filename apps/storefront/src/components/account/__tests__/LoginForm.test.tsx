import type { ActionResult, CustomerView } from '@stella-shop/contracts';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/components/account/LoginForm';
import { VALIDATION_MESSAGES } from '@/lib/validation';

const { login, replace, refresh } = vi.hoisted(() => ({
  login: vi.fn<(input: { email: string; password: string }) => Promise<ActionResult<CustomerView>>>(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/lib/data/customer-actions', () => ({ login }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh, push: vi.fn() }) }));
vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

const customer: CustomerView = {
  id: 'cus_01',
  email: 'layla@stella.test',
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: null,
};

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function emailInput() {
  return screen.getByLabelText('Email') as HTMLInputElement;
}

function passwordInput() {
  return screen.getByLabelText('Password') as HTMLInputElement;
}

async function submit() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  });
}

describe('LoginForm', () => {
  beforeEach(() => {
    login.mockReset();
    replace.mockReset();
    refresh.mockReset();
  });

  it('has an email and a current-password field and one primary "Sign in" button', () => {
    render(<LoginForm />);
    expect(emailInput()).toHaveAttribute('type', 'email');
    expect(emailInput()).toHaveAttribute('autocomplete', 'email');
    expect(passwordInput()).toHaveAttribute('type', 'password');
    expect(passwordInput()).toHaveAttribute('autocomplete', 'current-password');
    const button = screen.getByRole('button', { name: 'Sign in' });
    expect(button).toHaveClass('hs-btn--primary');
    expect(button).toHaveAttribute('type', 'submit');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('calls login once, is disabled with a loader while pending, then goes to next and refreshes', async () => {
    const pending = deferred<ActionResult<CustomerView>>();
    login.mockReturnValue(pending.promise);
    render(<LoginForm next="/checkout" />);
    fill('Email', ' layla@stella.test ');
    fill('Password', 'secret-pass');
    const button = screen.getByRole('button', { name: 'Sign in' });

    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Working' })).toBeInTheDocument();
    fireEvent.click(button);
    fireEvent.submit(button.closest('form') as HTMLFormElement);

    expect(login).toHaveBeenCalledExactlyOnceWith({ email: 'layla@stella.test', password: 'secret-pass' });
    expect(replace).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve({ ok: true, data: customer });
    });

    expect(replace).toHaveBeenCalledExactlyOnceWith('/checkout');
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace.mock.invocationCallOrder[0]).toBeLessThan(refresh.mock.invocationCallOrder[0] ?? 0);
  });

  it('goes to /account when there is no next path', async () => {
    login.mockResolvedValue({ ok: true, data: customer });
    render(<LoginForm />);
    fill('Email', 'layla@stella.test');
    fill('Password', 'secret-pass');
    await submit();
    expect(replace).toHaveBeenCalledExactlyOnceWith('/account');
  });

  it('shows invalid_credentials in a signal alert, empties the password and keeps the email', async () => {
    login.mockResolvedValue({
      ok: false,
      error: { code: 'invalid_credentials', message: 'Email or password is incorrect.' },
    });
    render(<LoginForm />);
    fill('Email', 'layla@stella.test');
    fill('Password', 'wrong-pass');
    await submit();

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(alert).toHaveTextContent('Email or password is incorrect.');
    expect(passwordInput().value).toBe('');
    expect(emailInput().value).toBe('layla@stella.test');
    expect(replace).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('keeps the password for other errors, e.g. rate_limited', async () => {
    login.mockResolvedValue({
      ok: false,
      error: { code: 'rate_limited', message: 'Too many attempts. Wait a few minutes and try again.' },
    });
    render(<LoginForm />);
    fill('Email', 'layla@stella.test');
    fill('Password', 'secret-pass');
    await submit();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Too many attempts. Wait a few minutes and try again.',
    );
    expect(passwordInput().value).toBe('secret-pass');
  });

  it('puts server fieldErrors on their fields', async () => {
    login.mockResolvedValue({
      ok: false,
      error: {
        code: 'validation',
        message: 'Check the highlighted fields.',
        fieldErrors: { email: VALIDATION_MESSAGES.email },
      },
    });
    render(<LoginForm />);
    fill('Email', 'layla@stella.test');
    fill('Password', 'secret-pass');
    await submit();

    expect(emailInput()).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput()).toHaveAccessibleDescription(VALIDATION_MESSAGES.email);
  });

  it('blocks an empty or malformed email without calling login, showing the validation copy', async () => {
    render(<LoginForm />);
    await submit();
    expect(login).not.toHaveBeenCalled();
    expect(emailInput()).toHaveAccessibleDescription(VALIDATION_MESSAGES.required);
    expect(passwordInput()).toHaveAccessibleDescription(VALIDATION_MESSAGES.required);

    fill('Email', 'layla@');
    fill('Password', 'secret-pass');
    await submit();
    expect(login).not.toHaveBeenCalled();
    expect(emailInput()).toHaveAccessibleDescription(VALIDATION_MESSAGES.email);
  });

  it('clears the previous error when submitting again', async () => {
    login
      .mockResolvedValueOnce({ ok: false, error: { code: 'unknown', message: 'Try again.' } })
      .mockResolvedValueOnce({ ok: true, data: customer });
    render(<LoginForm />);
    fill('Email', 'layla@stella.test');
    fill('Password', 'secret-pass');
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent('Try again.');

    await submit();
    expect(login).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledExactlyOnceWith('/account');
  });
});
