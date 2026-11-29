'use client';

import { Button, FormActions, Text } from '@hire-stella/ui';
import { type ActionError, routes } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { CheckoutErrorAlert } from '@/components/checkout/ContactStep';
import { placeOrder } from '@/lib/data/place-order-action';

/**
 * Checkout step 5 (PRD F6): the saved steps are summarised above this by the page; this places the order. The
 * button is disabled while pending and a ref guards double clicks, so one click is one order. On success the
 * shopper lands on the private confirmation page.
 */
export function ReviewStep() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);
  const submitting = useRef(false);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    startTransition(async () => {
      const result = await placeOrder();
      if (result.ok) {
        router.replace(routes.orderConfirmed(result.data.orderId));
        return;
      }
      submitting.current = false;
      setError(result.error);
    });
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {error && <CheckoutErrorAlert error={error} />}
      <Text variant="small" tone="muted">
        By placing your order you agree to pay the total shown when it is delivered.
      </Text>
      <FormActions>
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={pending}
          loading={pending}
        >
          Place order
        </Button>
      </FormActions>
    </form>
  );
}
