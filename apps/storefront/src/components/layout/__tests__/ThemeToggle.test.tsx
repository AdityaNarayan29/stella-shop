import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '../ThemeToggle';

const { setTheme, refresh } = vi.hoisted(() => ({
  setTheme: vi.fn(async (theme: 'light' | 'dark') => ({ ok: true as const, data: theme })),
  refresh: vi.fn(),
}));

vi.mock('@/lib/data/theme-actions', () => ({ setTheme }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
// The real package cannot load in Node (it imports .png files); this mirrors IconButton 1.0.0's markup.
vi.mock('@hire-stella/ui', () => ({
  IconButton: ({
    label,
    icon,
    variant = 'ghost',
    size = 'md',
    ...rest
  }: {
    label: string;
    icon: React.ReactNode;
    variant?: string;
    size?: string;
  } & React.ComponentProps<'button'>) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`hs-iconbtn hs-iconbtn--${variant} hs-iconbtn--${size}`}
      {...rest}
    >
      {icon}
    </button>
  ),
}));

function renderInThemeRoot(theme: 'light' | 'dark') {
  const { container } = render(
    <div data-hs-theme={theme} data-testid="theme-root">
      <ThemeToggle theme={theme} />
    </div>,
  );
  return container.querySelector('[data-hs-theme]') as HTMLElement;
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    setTheme.mockClear();
    refresh.mockClear();
  });

  it('names the next theme', () => {
    renderInThemeRoot('light');
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
  });

  it('flips data-hs-theme synchronously on click, then saves and refreshes', async () => {
    const root = renderInThemeRoot('light');
    const button = screen.getByRole('button', { name: 'Switch to dark theme' });

    // No act/await: the attribute must change before any async work settles.
    fireEvent.click(button);
    expect(root).toHaveAttribute('data-hs-theme', 'dark');

    await act(async () => {});
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('dark');
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('switches from dark back to light', async () => {
    const root = renderInThemeRoot('dark');

    fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(root).toHaveAttribute('data-hs-theme', 'light');

    await act(async () => {});
    expect(setTheme).toHaveBeenCalledExactlyOnceWith('light');
  });
});
