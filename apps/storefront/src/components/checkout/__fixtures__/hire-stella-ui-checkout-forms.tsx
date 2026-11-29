/**
 * Test stand-ins for the @hire-stella/ui components the contact and address checkout steps use, on top of the
 * account stand-ins (Text, Button, Loader, Alert, Field, Input, useForm, FormSection, FormActions). `Select`
 * mirrors 1.0.0's `Field.tsx`: a Field-wrapped native `<select>` inside `hs-control`, with the same label, hint
 * and error wiring as `Input`.
 * Why mocks at all: see @/components/common/__fixtures__/hire-stella-ui.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-forms'));`
 */
import type { ReactNode, SelectHTMLAttributes } from 'react';
import { forwardRef } from 'react';
import { Field } from '@/components/account/__fixtures__/hire-stella-ui-account';

export * from '@/components/account/__fixtures__/hire-stella-ui-account';

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    density?: 'marketing' | 'product';
  }
>(function Select({ label, hint, error, density = 'product', className, id, children, ...rest }, ref) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={className}>
      {(a11y) => (
        <span className={`hs-control hs-control--${density}`}>
          <select ref={ref} className="hs-control__input" {...a11y} {...rest}>
            {children}
          </select>
        </span>
      )}
    </Field>
  );
});
