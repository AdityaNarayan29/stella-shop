/**
 * Test stand-ins for the @hire-stella/ui components the account area uses, on top of the shared shell stand-ins.
 * Each reproduces the 1.0.0 markup (element, role, `hs-*` classes, aria attributes) so role/label queries behave
 * like the real package. `Text` is redefined to match 1.0.0's variant → element mapping (h2 → `<h2>`); `Button`
 * covers the `<button>` form only (the account area never passes `href`).
 * Why mocks at all: see @/components/common/__fixtures__/hire-stella-ui.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));`
 */
import type { ButtonHTMLAttributes, ElementType, HTMLAttributes, ReactNode } from 'react';

export * from '@/components/common/__fixtures__/hire-stella-ui';

function cx(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(' ');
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

export function Loader({
  size = 'md',
  tone = 'signal',
  label = 'Loading',
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'signal' | 'current';
  label?: string;
}) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cx('hs-loader', `hs-loader--${size}`, `hs-loader--${tone}`, className)}
      {...rest}
    >
      <span />
      <span />
      <span />
    </span>
  );
}

export function Button({
  variant = 'primary',
  density = 'marketing',
  loading,
  fullWidth,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'tertiary';
  density?: 'marketing' | 'product' | 'compact';
  loading?: boolean;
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
        loading && 'hs-btn--loading',
        className,
      )}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && (
        <span className="hs-btn__loader">
          <Loader size="sm" tone="current" label="Working" />
        </span>
      )}
      <span className="hs-btn__label">{children}</span>
    </button>
  );
}

const STATUS_LABEL = {
  active: 'Working',
  handoff: 'Human handoff',
  complete: 'Complete',
  queued: 'Queued',
  paused: 'Paused',
  attention: 'Needs a person',
} as const;

export function StatusTag({
  status,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { status: keyof typeof STATUS_LABEL; children?: ReactNode }) {
  return (
    <span className={cx('hs-status', `hs-status--${status}`, className)} {...rest}>
      <span className="hs-status__icon" aria-hidden />
      {children ?? STATUS_LABEL[status]}
    </span>
  );
}

export function DescriptionList({
  items,
  columns = 1,
  className,
}: {
  items: Array<{ term: ReactNode; detail: ReactNode }>;
  columns?: 1 | 2;
  className?: string;
}) {
  return (
    <dl className={cx('hs-dl', columns === 2 && 'hs-dl--2', className)}>
      {items.map((item, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: mirrors the library, which keys rows by index.
        <div key={index} className="hs-dl__row">
          <dt>{item.term}</dt>
          <dd>{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Alert({
  tone = 'info',
  title,
  className,
  children,
  ...rest
}: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  tone?: 'info' | 'signal' | 'handoff' | 'success';
  title?: ReactNode;
}) {
  return (
    <div
      role={tone === 'signal' ? 'alert' : 'status'}
      className={cx('hs-alert', `hs-alert--${tone}`, className)}
      {...rest}
    >
      <span className="hs-alert__icon" aria-hidden />
      <div className="hs-alert__body">
        {title && <p className="hs-alert__title">{title}</p>}
        {children && <div className="hs-alert__text">{children}</div>}
      </div>
    </div>
  );
}
