import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ShopError from '../(shop)/error';
import NotFound from '../not-found';

// The real package cannot load in Node (it imports .png files); these mirror 1.0.0's EmptyState and Button.
vi.mock('@hire-stella/ui', () => ({
  EmptyState: ({
    icon,
    title,
    description,
    action,
  }: {
    icon?: React.ReactNode;
    title: React.ReactNode;
    description?: React.ReactNode;
    action?: React.ReactNode;
  }) => (
    <div className="hs-empty">
      {icon && <span aria-hidden>{icon}</span>}
      <p className="hs-empty__title">{title}</p>
      {description && <p className="hs-empty__desc">{description}</p>}
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  ),
  Button: ({
    children,
    variant = 'primary',
    ...rest
  }: React.ComponentProps<'button'> & { variant?: string }) => (
    <button type="button" className={`hs-btn hs-btn--${variant}`} {...rest}>
      {children}
    </button>
  ),
}));

describe('shop error boundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls reset when the shopper clicks Try again', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reset = vi.fn();
    render(<ShopError error={new Error('boom')} reset={reset} />);

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it('logs the error once, not on every re-render', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = Object.assign(new Error('boom'), { digest: 'abc123' });
    const { rerender } = render(<ShopError error={error} reset={vi.fn()} />);
    rerender(<ShopError error={error} reset={vi.fn()} />);

    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0]?.[1]).toEqual({ message: 'boom', digest: 'abc123' });
  });

  it('uses a secondary button, never the primary', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ShopError error={new Error('boom')} reset={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Try again' })).toHaveClass('hs-btn--secondary');
  });
});

describe('not-found page', () => {
  it('explains the problem and links home', () => {
    render(<NotFound />);

    expect(screen.getByText("We can't find that page")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  });
});
