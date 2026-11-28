/**
 * Test stand-ins for the @hire-stella/ui components the product page building blocks use, reproducing the 1.0.0
 * markup (class names, roles, label wiring, clamping). See common/__fixtures__/hire-stella-ui.tsx for why the real
 * package cannot load in Vitest.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/product/__fixtures__/hire-stella-ui-product'));`
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useId, useState } from 'react';

export { Badge, Text } from '@/components/common/__fixtures__/hire-stella-ui';

function cx(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function Chip({
  selected,
  onRemove: _onRemove,
  icon,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  onRemove?: () => void;
  icon?: ReactNode;
}) {
  return (
    <span className="hs-chip-wrap">
      <button
        type={type}
        className={cx('hs-chip', selected && 'hs-chip--selected', className)}
        aria-pressed={selected}
        {...rest}
      >
        {icon && (
          <span className="hs-chip__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        {children}
      </button>
    </span>
  );
}

export function NumberInput({
  label,
  value,
  defaultValue = 0,
  onChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  className,
}: {
  label?: ReactNode;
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
    <div className={cx('hs-field', className)}>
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
    </div>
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
        // biome-ignore lint/suspicious/noArrayIndexKey: mirrors the library's own keys.
        <div key={index} className="hs-dl__row">
          <dt>{item.term}</dt>
          <dd>{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
