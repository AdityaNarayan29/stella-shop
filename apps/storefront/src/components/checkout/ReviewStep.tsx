'use client';

import { Alert, Button, FormActions, Text } from '@hire-stella/ui';
import { type ActionError, routes } from '@stella-shop/contracts';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe, type StripeElementsOptions } from '@stripe/stripe-js';
import { useRouter } from 'next/navigation';
import { type FormEvent, useMemo, useRef, useState, useTransition } from 'react';
import { CheckoutErrorAlert } from '@/components/checkout/ContactStep';
import { placeOrder } from '@/lib/data/place-order-action';

export interface StripePayment {
  publishableKey: string;
  clientSecret: string;
}

interface ReviewStepProps {
  /** Present when the shopper chose card payment: the card form is shown and confirmed before the order. */
  stripe?: StripePayment | null;
  /** The shopper chose card payment but the session could not be read: ask them to choose payment again. */
  cardUnavailable?: boolean;
}

/** One Stripe.js instance per publishable key for the page's lifetime (Stripe's recommendation). */
const stripeInstances = new Map<string, Promise<Stripe | null>>();
function stripeFor(publishableKey: string): Promise<Stripe | null> {
  let instance = stripeInstances.get(publishableKey);
  if (!instance) {
    instance = loadStripe(publishableKey);
    stripeInstances.set(publishableKey, instance);
  }
  return instance;
}

/** Stripe's form runs in an iframe that cannot read our CSS, so pass the HireStella tokens as values. */
function appearance(): StripeElementsOptions['appearance'] {
  if (typeof window === 'undefined') return { theme: 'stripe' };
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim() || undefined;
  return {
    theme: 'stripe',
    variables: {
      colorPrimary: token('--hs-signal'),
      colorText: token('--hs-text'),
      colorBackground: token('--hs-surface'),
      borderRadius: token('--hs-radius-input'),
    },
  };
}

/**
 * Places the order through placeOrder after an optional pre-step (card confirmation). The button is disabled while
 * pending and a ref guards double clicks, so one click is one order; on success the shopper lands on the private
 * confirmation page.
 */
function usePlaceOrder(before?: () => Promise<ActionError | null>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);
  const submitting = useRef(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    startTransition(async () => {
      const blocked = before ? await before() : null;
      if (blocked) {
        submitting.current = false;
        setError(blocked);
        return;
      }
      const result = await placeOrder();
      if (result.ok) {
        router.replace(routes.orderConfirmed(result.data.orderId));
        return;
      }
      submitting.current = false;
      setError(result.error);
    });
  };

  return { pending, error, submit };
}

function PlaceOrderButton({ pending, disabled = false }: { pending: boolean; disabled?: boolean }) {
  return (
    <FormActions>
      <Button
        type="submit"
        variant="primary"
        density="product"
        fullWidth
        disabled={pending || disabled}
        loading={pending}
      >
        Place order
      </Button>
    </FormActions>
  );
}

function PayOnDeliveryReview() {
  const { pending, error, submit } = usePlaceOrder();
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {error && <CheckoutErrorAlert error={error} />}
      <Text variant="small" tone="muted">
        By placing your order you agree to pay the total shown when it is delivered.
      </Text>
      <PlaceOrderButton pending={pending} />
    </form>
  );
}

/** Card details in Stripe's Payment Element; confirms the PaymentIntent (3-D Secure if needed) before placing. */
function CardReview() {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);

  const { pending, error, submit } = usePlaceOrder(async () => {
    if (!stripe || !elements)
      return { code: 'payment_failed', message: 'The card form is still loading. Try again.' };
    const { error: formError } = await elements.submit();
    if (formError)
      return { code: 'payment_failed', message: formError.message ?? 'Check your card details.' };
    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: `${window.location.origin}${routes.checkout('review')}` },
    });
    if (confirmError) {
      return {
        code: 'payment_failed',
        message: confirmError.message ?? 'Your card was not accepted. Try another card.',
      };
    }
    if (paymentIntent && !['requires_capture', 'succeeded', 'processing'].includes(paymentIntent.status)) {
      return { code: 'payment_failed', message: 'Your card was not accepted. Try another card.' };
    }
    return null;
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {error && <CheckoutErrorAlert error={error} />}
      <PaymentElement onReady={() => setReady(true)} options={{ layout: 'tabs' }} />
      <Text variant="small" tone="muted">
        Test mode: use card 4242 4242 4242 4242, any future date and any CVC. No real money moves.
      </Text>
      <PlaceOrderButton pending={pending} disabled={!ready} />
    </form>
  );
}

/**
 * Checkout step 5 (PRD F6): the saved steps are summarised above this by the page; this places the order, after
 * confirming the card with Stripe when the shopper chose card payment.
 */
export function ReviewStep({ stripe, cardUnavailable = false }: ReviewStepProps) {
  const options = useMemo<StripeElementsOptions | null>(
    () => (stripe ? { clientSecret: stripe.clientSecret, appearance: appearance() } : null),
    [stripe],
  );

  if (cardUnavailable) {
    return (
      <Alert tone="signal" title="Card payment is not ready">
        Go back to payment and choose your payment method again.
      </Alert>
    );
  }
  if (stripe && options) {
    return (
      <Elements stripe={stripeFor(stripe.publishableKey)} options={options}>
        <CardReview />
      </Elements>
    );
  }
  return <PayOnDeliveryReview />;
}
