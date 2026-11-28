/**
 * Test stand-ins for the @hire-stella/ui components the account area uses, on top of the shared shell stand-ins.
 * Each reproduces the 1.0.0 markup (element, role, `hs-*` classes, aria attributes) so role/label queries behave
 * like the real package. `Text` is redefined to match 1.0.0's variant → element mapping (h2 → `<h2>`); `Button`
 * covers the `<button>` form only (the account area never passes `href`). The form stand-ins (`Field`, `Input`,
 * `useForm`, `FormSection`, `FormActions`) follow 1.0.0's `Field.tsx` and `Form.tsx`: label/hint/error wiring with
 * `aria-describedby`, and errors that show after blur or a submit attempt, never while typing a first attempt.
 * Why mocks at all: see @/components/common/__fixtures__/hire-stella-ui.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/account/__fixtures__/hire-stella-ui-account'));`
 */
import type {
  ButtonHTMLAttributes,
  ElementType,
  FormEvent,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from 'react';
import { forwardRef, useCallback, useId, useRef, useState } from 'react';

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

type FieldA11y = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean };

export function Field({
  label,
  hint,
  error,
  id,
  className,
  children,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  id?: string;
  className?: string;
  children: (a11y: FieldA11y) => ReactNode;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-err` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('hs-field', Boolean(error) && 'hs-field--error', className)}>
      {label && (
        <label className="hs-field__label" htmlFor={fieldId}>
          {label}
        </label>
      )}
      {children({ id: fieldId, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="hs-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="hs-field__error">
          <svg aria-hidden="true" width={14} height={14} />
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    density?: 'marketing' | 'product';
    iconLeft?: ReactNode;
  }
>(function Input({ label, hint, error, density = 'product', iconLeft, className, id, ...rest }, ref) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={className}>
      {(a11y) => (
        <span className={cx('hs-control', `hs-control--${density}`, Boolean(iconLeft) && 'hs-control--icon')}>
          {iconLeft && (
            <span className="hs-control__icon" aria-hidden>
              {iconLeft}
            </span>
          )}
          <input ref={ref} className="hs-control__input" {...a11y} {...rest} />
        </span>
      )}
    </Field>
  );
});

type Validator<V> = (value: unknown, values: V) => string | undefined;

/** Mirrors 1.0.0 `useForm`: same returned shape and the same "show errors after blur or submit" timing. */
export function useForm<V extends Record<string, unknown>>({
  initial,
  rules = {},
  onSubmit,
}: {
  initial: V;
  rules?: Partial<Record<keyof V, Validator<V>[]>>;
  onSubmit: (values: V) => void | Promise<void>;
}) {
  const [values, setValues] = useState<V>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof V, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const initialRef = useRef(initial);

  const validateField = useCallback(
    (name: keyof V, current: V = values): string | undefined => {
      for (const rule of rules[name] ?? []) {
        const message = rule(current[name], current);
        if (message) return message;
      }
      return undefined;
    },
    [rules, values],
  );
  const validateAll = (current: V) => {
    const found: Partial<Record<keyof V, string>> = {};
    for (const name of Object.keys(rules) as Array<keyof V>) {
      const message = validateField(name, current);
      if (message) found[name] = message;
    }
    return found;
  };
  const errors = validateAll(values);
  const visibleError = (name: keyof V) => (touched[name] || submitted ? errors[name] : undefined);
  const setValue = <K extends keyof V>(name: K, value: V[K]) =>
    setValues((previous) => ({ ...previous, [name]: value }));

  return {
    values,
    setValue,
    errors,
    field: <K extends keyof V>(name: K) => ({
      name: String(name),
      value: (values[name] ?? '') as string,
      error: visibleError(name),
      onChange: (event: { target: { value: string } }) => setValue(name, event.target.value as V[K]),
      onBlur: () => setTouched((previous) => ({ ...previous, [name]: true })),
    }),
    checkbox: <K extends keyof V>(name: K) => ({
      name: String(name),
      checked: Boolean(values[name]),
      onChange: (event: { target: { checked: boolean } }) => setValue(name, event.target.checked as V[K]),
    }),
    handleSubmit: async (event?: FormEvent) => {
      event?.preventDefault();
      setSubmitted(true);
      const first = Object.keys(validateAll(values))[0];
      if (first) {
        document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        return;
      }
      setIsSubmitting(true);
      try {
        await onSubmit(values);
      } finally {
        setIsSubmitting(false);
      }
    },
    reset: () => {
      setValues(initialRef.current);
      setTouched({});
      setSubmitted(false);
    },
    isSubmitting,
    isValid: Object.keys(errors).length === 0,
    isDirty: JSON.stringify(values) !== JSON.stringify(initialRef.current),
    summary: submitted ? (Object.entries(errors) as [string, string][]) : [],
  };
}

export function FormSection({
  title,
  description,
  columns = 1,
  className,
  children,
  ...rest
}: Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title?: ReactNode;
  description?: ReactNode;
  columns?: 1 | 2;
}) {
  return (
    <fieldset className={cx('hs-form-section', className)} {...rest}>
      {title && <legend className="hs-form-section__title">{title}</legend>}
      {description && <p className="hs-form-section__desc">{description}</p>}
      <div className={cx('hs-form-grid', columns === 2 && 'hs-form-grid--2')}>{children}</div>
    </fieldset>
  );
}

export function FormActions({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('hs-form-actions', className)} {...rest} />;
}
