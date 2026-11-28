'use client';

import { Alert, Button, FormActions, Input, useForm } from '@hire-stella/ui';
import { type ActionError, type CartView, type CustomerView, routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { setCheckoutEmail } from '@/lib/data/checkout-actions';
import { email, required } from '@/lib/validation';

type ContactValues = { email: string };

const RULES = {
  email: [required(), email],
};

const linkClass =
  'font-medium text-hs-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-hs-signal';

/**
 * True when the error belongs in the alert: anything but a validation error whose every fieldErrors entry is shown
 * on a field of this form.
 */
export function showsInAlert(error: ActionError, fields: readonly string[]): boolean {
  if (error.code !== 'validation') return true;
  const keys = Object.keys(error.fieldErrors ?? {});
  return keys.length === 0 || keys.some((key) => !fields.includes(key));
}

/** The checkout step error alert; checkout_incomplete adds a link back to the bag. */
export function CheckoutErrorAlert({ error }: { error: ActionError }) {
  return (
    <Alert tone="signal">
      {error.message}
      {error.code === 'checkout_incomplete' && (
        <>
          {' '}
          <Link href={routes.cart()} className={linkClass}>
            Go to your bag
          </Link>
        </>
      )}
    </Alert>
  );
}

interface ContactStepProps {
  cart: CartView;
  customer: CustomerView | null;
}

/**
 * Checkout step 1 (PRD F6, F7). A guest types an email (prefilled from the bag when saved) and sees a link to sign
 * in; a signed-in customer's account email is prefilled and read-only. Saves the email with setCheckoutEmail and
 * moves to the cart's next step.
 */
export function ContactStep({ cart, customer }: ContactStepProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);

  const form = useForm<ContactValues>({
    initial: { email: customer?.email ?? cart.email ?? '' },
    rules: RULES,
    onSubmit: (values) => {
      if (pending) return;
      setError(null);
      startTransition(async () => {
        const result = await setCheckoutEmail({ email: customer?.email ?? values.email.trim() });
        if (result.ok) {
          router.push(routes.checkout(result.data.next_step));
          return;
        }
        setError(result.error);
      });
    },
  });

  const field = form.field('email');

  return (
    <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-4">
      {error && showsInAlert(error, ['email']) && <CheckoutErrorAlert error={error} />}
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        {...field}
        error={field.error ?? error?.fieldErrors?.email}
        readOnly={customer !== null}
        hint={customer ? `Signed in as ${customer.email}` : undefined}
      />
      {!customer && (
        <p className="text-sm text-hs-text-muted">
          <Link href={routes.login(routes.checkout())} className={linkClass}>
            Sign in for faster checkout
          </Link>
        </p>
      )}
      <FormActions>
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={pending}
          loading={pending}
        >
          Continue to address
        </Button>
      </FormActions>
    </form>
  );
}
