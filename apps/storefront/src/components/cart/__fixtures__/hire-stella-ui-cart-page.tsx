/**
 * Test stand-ins for the @hire-stella/ui components the bag page uses, on top of the account stand-ins (Text,
 * Button, Loader, Alert). Each reproduces the 1.0.0 markup so role/label queries behave like the real package:
 * `NumberInput` is the Field-wrapped stepper (label → input, Decrease/Increase buttons, clamps to min/max and has
 * no `min`/`max` attributes); `EmptyState` and `Skeleton` mirror their 1.0.0 elements.
 * Why mocks at all: see @/components/common/__fixtures__/hire-stella-ui.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/cart/__fixtures__/hire-stella-ui-cart-page'));`
 */
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { useId, useState } from 'react';

export * from '@/components/account/__fixtures__/hire-stella-ui-account';

export function NumberInput({
  label,
  hint,
  error,
  value,
  defaultValue = 0,
  onChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  className,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  value?: number;
  defaultValue?: number;
  onChange?: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    if (value === undefined) setInner(clamped);
    onChange?.(clamped);
  };
  return (
    <div className={['hs-field', className].filter(Boolean).join(' ')}>
      {label && (
        <label className="hs-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <span className="hs-control hs-control--product hs-number">
        <button
          type="button"
          className="hs-number__btn"
          aria-label="Decrease"
          disabled={current <= min}
          onClick={() => set(current - step)}
        />
        <input
          id={id}
          className="hs-control__input hs-number__input"
          inputMode="decimal"
          value={current}
          onChange={(event) => {
            const next = Number(event.target.value.replace(/[^\d.-]/g, ''));
            if (!Number.isNaN(next)) set(next);
          }}
        />
        <button
          type="button"
          className="hs-number__btn"
          aria-label="Increase"
          disabled={current >= max}
          onClick={() => set(current + step)}
        />
      </span>
      {hint && !error && <p className="hs-field__hint">{hint}</p>}
      {error && <p className="hs-field__error">{error}</p>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={['hs-empty', className].filter(Boolean).join(' ')}>
      {icon && (
        <span className="hs-empty__icon" aria-hidden>
          {icon}
        </span>
      )}
      <p className="hs-empty__title">{title}</p>
      {description && <p className="hs-empty__desc">{description}</p>}
      {action && <div className="hs-empty__action">{action}</div>}
    </div>
  );
}

export function Skeleton({
  width = '100%',
  height = 14,
  radius = 8,
  className,
  style,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  radius?: CSSProperties['borderRadius'];
}) {
  return (
    <span
      aria-hidden
      className={['hs-skeleton', className].filter(Boolean).join(' ')}
      style={{ width, height, borderRadius: radius, ...style }}
      {...rest}
    />
  );
}
