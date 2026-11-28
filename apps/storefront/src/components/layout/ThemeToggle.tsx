'use client';

import { IconButton } from '@hire-stella/ui';
import type { Theme } from '@stella-shop/contracts';
import { Moon, Sun } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type MouseEvent, useEffect, useState, useTransition } from 'react';
import { setTheme } from '@/lib/data/theme-actions';

export interface ThemeToggleProps {
  /** The theme the server rendered (from the stella_theme cookie). */
  theme: Theme;
}

export function themeToggleLabel(theme: Theme): string {
  return theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
}

/**
 * Footer theme switch. Flips `data-hs-theme` on the HireStellaTheme root synchronously (no wait for the server),
 * then stores the choice in the cookie through the setTheme Server Action and refreshes so the next server render
 * agrees.
 */
export function ThemeToggle({ theme: serverTheme }: ThemeToggleProps) {
  const router = useRouter();
  const [theme, setLocalTheme] = useState<Theme>(serverTheme);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setLocalTheme(serverTheme);
  }, [serverTheme]);

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const root = event.currentTarget.closest('[data-hs-theme]') ?? document.querySelector('[data-hs-theme]');
    root?.setAttribute('data-hs-theme', next);
    setLocalTheme(next);
    startTransition(async () => {
      await setTheme(next);
      router.refresh();
    });
  };

  return (
    <IconButton
      label={themeToggleLabel(theme)}
      icon={theme === 'dark' ? <Sun strokeWidth={1.5} aria-hidden /> : <Moon strokeWidth={1.5} aria-hidden />}
      variant="ghost"
      size="md"
      onClick={onClick}
    />
  );
}
