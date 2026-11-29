'use client';

import { Alert, Button, FormActions, RadioGroup } from '@hire-stella/ui';
import { type ActionError, type CartView, routes, type ShippingOptionView } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CheckoutErrorAlert } from '@/components/checkout/ContactStep';
import { setShippingMethod } from '@/lib/data/checkout-actions';
import { formatMoney } from '@/lib/format/money';

interface DeliveryStepProps {
  cart: CartView;
  options: ShippingOptionView[];
}

/** "AED 20.00 · 2–4 days" style description for an option card. */
function optionDescription(option: ShippingOptionView): string {
  const price = option.price.amount === 0 ? 'Free' : formatMoney(option.price);
  return option.description ? `${price} · ${option.description}` : price;
}

/**
 * Checkout step 3 (PRD F6): the delivery options offered for the bag, as option cards with price and timing from
 * the Store API. Saves with setShippingMethod and moves to the cart's next step.
 */
export function DeliveryStep({ cart, options }: DeliveryStepProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);
  const saved = cart.shipping_method?.shipping_option_id;
  const [choice, setChoice] = useState(
    saved && options.some((option) => option.id === saved) ? saved : (options[0]?.id ?? ''),
  );

  if (options.length === 0) {
    return (
      <Alert tone="signal" title="No delivery options for this address">
        Check that your address is in the UAE, then try again.
      </Alert>
    );
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending || !choice) return;
    setError(null);
    startTransition(async () => {
      const result = await setShippingMethod({ shippingOptionId: choice });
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
        name="shippingOptionId"
        label="Delivery option"
        variant="cards"
        value={choice}
        onChange={setChoice}
        options={options.map((option) => ({
          value: option.id,
          label: option.name,
          description: optionDescription(option),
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
          Continue to payment
        </Button>
      </FormActions>
    </form>
  );
}
