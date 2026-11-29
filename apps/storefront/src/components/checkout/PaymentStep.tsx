'use client';

import { Alert, Button, FormActions, RadioGroup } from '@hire-stella/ui';
import { type ActionError, type CartView, type PaymentProviderView, routes } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CheckoutErrorAlert } from '@/components/checkout/ContactStep';
import { initPayment } from '@/lib/data/checkout-actions';

interface PaymentStepProps {
  cart: CartView;
  providers: PaymentProviderView[];
}

/** Shopper-facing explanation under each payment option. */
const PROVIDER_NOTES: Readonly<Record<string, string>> = {
  pp_system_default:
    'Pay the courier in cash or by card when your order arrives. Demo store: nothing is charged.',
  pp_stripe_stripe: 'Pay now by card through Stripe. Test mode: no real money moves.',
};

/**
 * Checkout step 4 (PRD F6): choose how to pay. Initialises a payment session for the provider with initPayment
 * (re-initialised automatically when the totals change later) and moves to review.
 */
export function PaymentStep({ cart, providers }: PaymentStepProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);
  const saved = cart.payment_provider_id;
  const [choice, setChoice] = useState(
    saved && providers.some((p) => p.id === saved) ? saved : (providers[0]?.id ?? ''),
  );

  if (providers.length === 0) {
    return (
      <Alert tone="signal" title="Payment is not available right now">
        Try again in a few minutes.
      </Alert>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending || !choice) return;
    setError(null);
    startTransition(async () => {
      const result = await initPayment({ providerId: choice });
      if (result.ok) {
        router.push(routes.checkout(result.data.next_step));
        return;
      }
      setError(result.error);
    });
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {error && <CheckoutErrorAlert error={error} />}
      <RadioGroup
        name="providerId"
        label="Payment method"
        variant="cards"
        value={choice}
        onChange={setChoice}
        options={providers.map((provider) => ({
          value: provider.id,
          label: provider.label,
          description: PROVIDER_NOTES[provider.id],
        }))}
      />
      <FormActions>
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={pending}
          loading={pending}
        >
          Continue to review
        </Button>
      </FormActions>
    </form>
  );
}
