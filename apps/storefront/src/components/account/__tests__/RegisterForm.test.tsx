import type { ActionResult, CustomerView } from '@stella-shop/contracts';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from '@/components/account/RegisterForm';
import { VALIDATION_MESSAGES } from '@/lib/validation';

type RegisterInput = {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
};

const { register, replace, refresh } = vi.hoisted(() => ({
  register: vi.fn<(input: RegisterInput) => Promise<ActionResult<CustomerView>>>(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/lib/data/customer-actions', () => ({ register }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh, push: vi.fn() }) }));
vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

const customer: CustomerView = {
  id: 'cus_02',
  email: 'omar@stella.test',
  first_name: 'Omar',
  last_name: 'Saleh',
  phone: '+971501234567',
};

const EMAIL_TAKEN = 'An account with this email already exists. Sign in instead.';

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function input(label: string) {
  return screen.getByLabelText(label) as HTMLInputElement;
}

function fill(label: string, value: string) {
  fireEvent.change(input(label), { target: { value } });
}

function fillValid() {
  fill('First name', ' Omar ');
  fill('Last name', 'Saleh');
  fill('Email', 'omar@stella.test');
  fill('Password', 'long-enough');
}

async function submit() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
  });
}

describe('RegisterForm', () => {
  beforeEach(() => {
    register.mockReset();
    replace.mockReset();
    refresh.mockReset();
  });

  it('has the five fields with their autocomplete hints and one primary "Create account" button', () => {
    render(<RegisterForm />);
    expect(input('First name')).toHaveAttribute('autocomplete', 'given-name');
    expect(input('Last name')).toHaveAttribute('autocomplete', 'family-name');
    expect(input('Email')).toHaveAttribute('type', 'email');
    expect(input('Password')).toHaveAttribute('autocomplete', 'new-password');
    expect(input('Password')).toHaveAccessibleDescription('At least 8 characters');
    expect(input('Mobile (optional)')).toHaveAttribute('autocomplete', 'tel');
    const button = screen.getByRole('button', { name: 'Create account' });
    expect(button).toHaveClass('hs-btn--primary');
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('blocks an empty email and a 7-character password without calling register, with the validation copy', async () => {
    render(<RegisterForm />);
    fill('First name', 'Omar');
    fill('Last name', 'Saleh');
    fill('Password', 'seven77');
    await submit();

    expect(register).not.toHaveBeenCalled();
    expect(input('Email')).toHaveAccessibleDescription(VALIDATION_MESSAGES.required);
    expect(input('Password')).toHaveAccessibleDescription(VALIDATION_MESSAGES.password);
    expect(input('Password')).toHaveAttribute('aria-invalid', 'true');
  });

  it('blocks a malformed email and a non-UAE mobile', async () => {
    render(<RegisterForm />);
    fillValid();
    fill('Email', 'omar@stella');
    fill('Mobile (optional)', '12345');
    await submit();

    expect(register).not.toHaveBeenCalled();
    expect(input('Email')).toHaveAccessibleDescription(VALIDATION_MESSAGES.email);
    expect(input('Mobile (optional)')).toHaveAccessibleDescription(VALIDATION_MESSAGES.uaeMobile);
  });

  it('calls register once, disabled with a loader while pending, then goes to next and refreshes', async () => {
    const pending = deferred<ActionResult<CustomerView>>();
    register.mockReturnValue(pending.promise);
    render(<RegisterForm next="/checkout" />);
    fillValid();
    fill('Mobile (optional)', '050 123 4567');
    const button = screen.getByRole('button', { name: 'Create account' });

    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Working' })).toBeInTheDocument();
    fireEvent.click(button);

    expect(register).toHaveBeenCalledExactlyOnceWith({
      first_name: 'Omar',
      last_name: 'Saleh',
      email: 'omar@stella.test',
      password: 'long-enough',
      phone: '050 123 4567',
    });

    await act(async () => {
      pending.resolve({ ok: true, data: customer });
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/checkout');
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace.mock.invocationCallOrder[0]).toBeLessThan(refresh.mock.invocationCallOrder[0] ?? 0);
  });

  it('leaves out an empty mobile and goes to /account without next', async () => {
    register.mockResolvedValue({ ok: true, data: customer });
    render(<RegisterForm />);
    fillValid();
    await submit();

    expect(register.mock.calls[0]?.[0]).not.toHaveProperty('phone');
    expect(replace).toHaveBeenCalledExactlyOnceWith('/account');
  });

  it('shows email_taken with a "Sign in instead" link to sign in that keeps next', async () => {
    register.mockResolvedValue({ ok: false, error: { code: 'email_taken', message: EMAIL_TAKEN } });
    render(<RegisterForm next="/checkout" />);
    fillValid();
    await submit();

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(alert).toHaveTextContent(EMAIL_TAKEN);
    expect(within(alert).getByRole('link', { name: 'Sign in instead' })).toHaveAttribute(
      'href',
      '/account/login?next=%2Fcheckout',
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it('links email_taken to plain /account/login without next', async () => {
    register.mockResolvedValue({ ok: false, error: { code: 'email_taken', message: EMAIL_TAKEN } });
    render(<RegisterForm />);
    fillValid();
    await submit();
    expect(screen.getByRole('link', { name: 'Sign in instead' })).toHaveAttribute('href', '/account/login');
  });

  it('shows rate_limited copy', async () => {
    register.mockResolvedValue({
      ok: false,
      error: { code: 'rate_limited', message: 'Too many attempts. Wait a few minutes and try again.' },
    });
    render(<RegisterForm />);
    fillValid();
    await submit();

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Too many attempts. Wait a few minutes and try again.');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
  });

  it('puts server fieldErrors on their fields', async () => {
    register.mockResolvedValue({
      ok: false,
      error: {
        code: 'validation',
        message: 'Check the highlighted fields.',
        fieldErrors: { phone: VALIDATION_MESSAGES.uaeMobile },
      },
    });
    render(<RegisterForm />);
    fillValid();
    await submit();
    expect(input('Mobile (optional)')).toHaveAccessibleDescription(VALIDATION_MESSAGES.uaeMobile);
  });
});
