/**
 * Data and @hire-stella/ui stand-ins for the FilterPanel / FilterDrawer tests.
 *
 * The stand-ins reproduce 1.0.0 markup (element, role, `hs-*` classes) so role/label queries behave like the real
 * package; see @/components/common/__fixtures__/hire-stella-ui for why the package is mocked at all.
 * Use: `vi.mock('@hire-stella/ui', async () => (await import('../__fixtures__/filter-panel')).filterPanelUi);`
 */
import type { CatalogFacets } from '@stella-shop/contracts';
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { createElement, forwardRef, useId, useState } from 'react';
import { Input, Loader } from '@/components/account/__fixtures__/hire-stella-ui-account';
import { Drawer } from '@/components/cart/__fixtures__/hire-stella-ui-cart';
import { Badge } from '@/components/common/__fixtures__/hire-stella-ui';

export const BASE_PATH = '/c/mobiles-tablets';

export const facets: CatalogFacets = {
  brands: [
    { value: 'A', label: 'Aurora', count: 12 },
    { value: 'B', label: 'Brisa', count: 4 },
    { value: 'C', label: 'Cobalt', count: 1 },
  ],
  price: { min: 49.5, max: 4299.9 },
  categories: [
    { value: 'mobiles-tablets', label: 'Mobiles & Tablets', count: 28 },
    { value: 'home-kitchen', label: 'Home & Kitchen', count: 9 },
  ],
};

export const emptyFacets: CatalogFacets = { brands: [], price: null, categories: [] };

function cx(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(' ');
}

/** Mirrors 1.0.0 Checkbox: `label.hs-check` wrapping the native checkbox, a decorative box and the label text. */
const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; description?: ReactNode }
>(function Checkbox({ label, description, className, ...rest }, ref) {
  return createElement(
    'label',
    { className: cx('hs-check', className) },
    createElement('input', { ref, type: 'checkbox', className: 'hs-check__input', ...rest }),
    createElement('span', { className: 'hs-check__box', 'aria-hidden': true }),
    createElement(
      'span',
      { className: 'hs-check__text' },
      createElement('span', { className: 'hs-check__label' }, label),
      description ? createElement('span', { className: 'hs-check__desc' }, description) : null,
    ),
  );
});

/** Mirrors 1.0.0 RadioGroup: `div[role=radiogroup]` with native radios sharing `name`. */
function RadioGroup({
  name,
  label,
  options,
  value,
  defaultValue,
  onChange,
  variant = 'list',
  className,
  ...rest
}: Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  name?: string;
  label?: ReactNode;
  options: Array<{ value: string; label: ReactNode; disabled?: boolean }>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  variant?: 'list' | 'cards';
}) {
  const generated = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  return createElement(
    'div',
    {
      role: 'radiogroup',
      'aria-label': typeof label === 'string' ? label : undefined,
      className: cx('hs-radio-group', `hs-radio-group--${variant}`, className),
      ...rest,
    },
    label ? createElement('span', { className: 'hs-field__label' }, label) : null,
    createElement(
      'div',
      { className: 'hs-radio-group__items' },
      options.map((option) =>
        createElement(
          'label',
          { key: option.value, className: cx('hs-radio', current === option.value && 'hs-radio--checked') },
          createElement('input', {
            type: 'radio',
            className: 'hs-check__input',
            name: name ?? generated,
            value: option.value,
            checked: current === option.value,
            disabled: option.disabled,
            onChange: () => {
              if (value === undefined) setInner(option.value);
              onChange?.(option.value);
            },
          }),
          createElement('span', { className: 'hs-radio__dot', 'aria-hidden': true }),
          createElement('span', { className: 'hs-check__label' }, option.label),
        ),
      ),
    ),
  );
}

/** Mirrors 1.0.0 Button (`<button>` form): `hs-btn` classes, optional icon and label spans. */
function Button({
  variant = 'primary',
  density = 'marketing',
  signal: _signal,
  arrow: _arrow,
  loading: _loading,
  fullWidth,
  iconLeft,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'tertiary';
  density?: 'marketing' | 'product' | 'compact';
  signal?: boolean;
  arrow?: 'forward' | 'back' | 'none';
  loading?: boolean;
  fullWidth?: boolean;
  iconLeft?: ReactNode;
  children: ReactNode;
}) {
  return createElement(
    'button',
    {
      type: type === 'submit' ? 'submit' : type === 'reset' ? 'reset' : 'button',
      className: cx(
        'hs-btn',
        `hs-btn--${variant}`,
        `hs-btn--${density}`,
        fullWidth && 'hs-btn--full',
        className,
      ),
      ...rest,
    },
    iconLeft ? createElement('span', { className: 'hs-btn__icon' }, iconLeft) : null,
    createElement('span', { className: 'hs-btn__label' }, children),
  );
}

export const filterPanelUi = { Badge, Button, Checkbox, Drawer, Input, Loader, RadioGroup };
