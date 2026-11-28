/**
 * Test stand-ins for the @hire-stella/ui components the shell uses, reproducing the 1.0.0 markup (class names,
 * roles, `<dialog>` drawer, `type="search"` input).
 *
 * Why: vitest.config.ts externalizes node_modules, and the package's ESM entry imports .png/.svg logo files that
 * Node cannot load, so importing the real package fails in unit tests. Once the config inlines it
 * (`test.server.deps.inline: ['@hire-stella/ui']`), these mocks can be dropped.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));`
 */
import type { HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { forwardRef, useEffect, useRef } from 'react';

function cx(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function Logo({
  variant = 'lockup',
  surface = 'auto',
  width,
  alt = 'HireStella',
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & {
  variant?: 'lockup' | 'symbol';
  surface?: 'dark' | 'light' | 'auto';
  width?: number;
  alt?: string;
}) {
  return (
    <span className={cx('hs-logo', className)} data-variant={variant} data-surface={surface} {...rest}>
      {/* biome-ignore lint/performance/noImgElement: test stand-in for the library's own <img>. */}
      <img src="/logo.svg" alt={alt} width={width} />
    </span>
  );
}

export function Text({
  as: Tag = 'p',
  variant = 'body',
  tone,
  className,
  ...rest
}: HTMLAttributes<HTMLElement> & { as?: 'p' | 'span' | 'h1' | 'h2'; variant?: string; tone?: string }) {
  return (
    <Tag className={cx('hs-text', `hs-text--${variant}`, tone && `hs-text--${tone}`, className)} {...rest} />
  );
}

export function Badge({
  tone = 'neutral',
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { tone?: 'neutral' | 'signal' | 'handoff' | 'outline' }) {
  return <span className={cx('hs-badge', `hs-badge--${tone}`, className)} {...rest} />;
}

export function Eyebrow({
  marker,
  tone = 'muted',
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { marker?: boolean; tone?: 'muted' | 'signal' }) {
  return (
    <span className={cx('hs-eyebrow', `hs-eyebrow--${tone}`, className)} {...rest}>
      {marker && <svg aria-hidden="true" width={8} height={8} />}
      {children}
    </span>
  );
}

export const Card = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement> & {
    interactive?: boolean;
    selected?: boolean;
    recommended?: boolean | string;
    padding?: 'sm' | 'md' | 'lg';
    material?: 'glass' | 'solid';
  }
>(function Card(
  { interactive, selected, recommended, padding = 'md', material = 'glass', className, children, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cx(
        'hs-card',
        material === 'glass' ? 'hs-glass' : 'hs-card--solid',
        `hs-panel--pad-${padding}`,
        interactive && 'hs-card--interactive',
        (selected || Boolean(recommended)) && 'hs-card--selected',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
});

export const SearchField = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { shortcut?: string; onClear?: () => void }
>(function SearchField({ shortcut: _shortcut, onClear: _onClear, className, ...rest }, ref) {
  return (
    <span className={cx('hs-control', 'hs-search', className)}>
      <input ref={ref} type="search" className="hs-control__input" {...rest} />
    </span>
  );
});

export function Drawer({
  open,
  onClose,
  title,
  children,
  side = 'right',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  side?: 'right' | 'left';
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.open = open;
  }, [open]);
  return (
    <dialog ref={ref} className={cx('hs-drawer', `hs-drawer--${side}`)} onClose={onClose}>
      <h2>{title}</h2>
      <button
        type="button"
        aria-label="Close"
        className="hs-iconbtn hs-iconbtn--ghost hs-iconbtn--sm"
        onClick={onClose}
      />
      <div className="hs-drawer__body">{children}</div>
    </dialog>
  );
}
