/**
 * Test stand-ins for the @hire-stella/ui components the cart area uses, on top of the shared shell stand-ins.
 * Each reproduces the 1.0.0 markup (element, role, `hs-*` classes, aria attributes) so role/label queries behave
 * like the real package.
 *
 * `Drawer` mirrors 1.0.0's `<dialog aria-labelledby>` with a header (h2 title + "Close" icon button), body and
 * optional footer. jsdom has no `showModal()`, so the stand-in reproduces what it does that tests rely on: sets
 * `open`, moves focus to the first focusable element inside the dialog, and closes on Escape (the dialog's
 * `cancel` event, which 1.0.0 turns into `onClose`).
 * Why mocks at all: see @/components/common/__fixtures__/hire-stella-ui.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart'));`
 */
import type { ButtonHTMLAttributes, ElementType, HTMLAttributes, ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';

export * from '@/components/common/__fixtures__/hire-stella-ui';

function cx(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(' ');
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  side = 'right',
  width = 440,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  side?: 'right' | 'left';
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.open = true;
      dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    } else if (!open && dialog.open) {
      dialog.open = false;
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cx('hs-drawer', `hs-drawer--${side}`)}
      style={{ width }}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div className="hs-drawer__panel">
        <header className="hs-drawer__head">
          <div>
            <h2 id={titleId} className="hs-drawer__title">
              {title}
            </h2>
            {description && <p className="hs-drawer__desc">{description}</p>}
          </div>
          <button
            type="button"
            aria-label="Close"
            className="hs-iconbtn hs-iconbtn--ghost hs-iconbtn--sm"
            onClick={onClose}
          />
        </header>
        <div className="hs-drawer__body">{children}</div>
        {footer && <footer className="hs-drawer__foot">{footer}</footer>}
      </div>
    </dialog>
  );
}

const TEXT_ELEMENT: Record<string, ElementType> = {
  displayXl: 'h1',
  displayL: 'h1',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  micro: 'span',
};

export function Text({
  variant = 'body',
  as,
  tone = 'default',
  measure: _measure,
  tabular: _tabular,
  className,
  ...rest
}: HTMLAttributes<HTMLElement> & {
  variant?: string;
  as?: ElementType;
  tone?: 'default' | 'muted' | 'subtle' | 'signal';
  measure?: boolean;
  tabular?: boolean;
}) {
  const Tag = as ?? TEXT_ELEMENT[variant] ?? 'p';
  return (
    <Tag className={cx(`hs-t-${variant}`, tone !== 'default' && `hs-t-tone-${tone}`, className)} {...rest} />
  );
}

/** `<button>` form only: the cart area navigates with next/link, never Button `href`. */
export function Button({
  variant = 'primary',
  density = 'marketing',
  arrow = 'forward',
  fullWidth,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'tertiary';
  density?: 'marketing' | 'product' | 'compact';
  arrow?: 'forward' | 'back' | 'none';
  fullWidth?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type={type === 'submit' ? 'submit' : type === 'reset' ? 'reset' : 'button'}
      className={cx(
        'hs-btn',
        `hs-btn--${variant}`,
        `hs-btn--${density}`,
        fullWidth && 'hs-btn--full',
        className,
      )}
      {...rest}
    >
      <span className="hs-btn__label">{children}</span>
      {variant === 'tertiary' && arrow === 'forward' && (
        <span className="hs-btn__arrow" aria-hidden>
          →
        </span>
      )}
    </button>
  );
}
