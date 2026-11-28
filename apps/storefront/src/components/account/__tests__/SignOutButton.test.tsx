import type { ActionResult } from '@stella-shop/contracts';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignOutButton } from '@/components/account/SignOutButton';

const { logout, push, refresh } = vi.hoisted(() => ({
  logout: vi.fn<() => Promise<ActionResult<null>>>(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/lib/data/customer-actions', () => ({ logout }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('SignOutButton', () => {
  beforeEach(() => {
    logout.mockReset();
    push.mockReset();
    refresh.mockReset();
  });

  it('is a secondary button named "Sign out"', () => {
    render(<SignOutButton />);
    const button = screen.getByRole('button', { name: 'Sign out' });
    expect(button).toHaveClass('hs-btn--secondary');
    expect(button).toBeEnabled();
  });

  it('calls logout once, is disabled with a loader while pending, then goes home and refreshes', async () => {
    const pending = deferred<ActionResult<null>>();
    logout.mockReturnValue(pending.promise);
    render(<SignOutButton />);
    const button = screen.getByRole('button', { name: 'Sign out' });

    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Working' })).toBeInTheDocument();

    fireEvent.click(button);
    expect(logout).toHaveBeenCalledOnce();
    expect(push).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve({ ok: true, data: null });
    });

    expect(push).toHaveBeenCalledExactlyOnceWith('/');
    expect(refresh).toHaveBeenCalledOnce();
    expect(push.mock.invocationCallOrder[0]).toBeLessThan(refresh.mock.invocationCallOrder[0] ?? 0);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error message in a signal alert on failure and stays put', async () => {
    logout.mockResolvedValue({
      ok: false,
      error: { code: 'unknown', message: 'Something went wrong. Try again in a moment.' },
    });
    render(<SignOutButton />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('hs-alert--signal');
    expect(alert).toHaveTextContent('Something went wrong. Try again in a moment.');
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled();
  });

  it('calls logout once per click and clears the previous error on retry', async () => {
    logout
      .mockResolvedValueOnce({ ok: false, error: { code: 'unknown', message: 'Try again.' } })
      .mockResolvedValueOnce({ ok: true, data: null });
    render(<SignOutButton />);
    const button = screen.getByRole('button', { name: 'Sign out' });

    await act(async () => {
      fireEvent.click(button);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Try again.');

    await act(async () => {
      fireEvent.click(button);
    });
    expect(logout).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(push).toHaveBeenCalledExactlyOnceWith('/');
  });
});
