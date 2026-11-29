import { Text } from '@hire-stella/ui';
import { type CartView, CHECKOUT_STEPS, type CheckoutStep, routes } from '@stella-shop/contracts';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { AddressStep } from '@/components/checkout/AddressStep';
import { CheckoutOrderSummary } from '@/components/checkout/CheckoutOrderSummary';
import { CHECKOUT_STEP_LABELS, CheckoutStepper } from '@/components/checkout/CheckoutStepper';
import { ContactStep } from '@/components/checkout/ContactStep';
import { DeliveryStep } from '@/components/checkout/DeliveryStep';
import { PaymentStep } from '@/components/checkout/PaymentStep';
import { ReviewStep } from '@/components/checkout/ReviewStep';
import { StepSummary } from '@/components/checkout/StepSummary';
import { getCustomer, listPaymentProviders, listShippingOptions } from '@/lib/data';
import { getCheckoutCart, getStripePayment } from '@/lib/data/checkout-queries';
import { formatMoney } from '@/lib/format/money';
import { PAYMENT_PROVIDER_LABELS, STRIPE_PROVIDER_ID } from '@/lib/medusa/mappers/checkout';

interface CheckoutPageProps {
  searchParams: Promise<{ step?: string | string[] }>;
}

const loadCart = cache(() => getCheckoutCart());

function isStep(value: unknown): value is CheckoutStep {
  return typeof value === 'string' && (CHECKOUT_STEPS as readonly string[]).includes(value);
}

/**
 * The step to show: the requested one if every step before it is saved, otherwise the cart's next step. An empty
 * bag or a bag with problem lines goes back to /cart (PRD F6).
 */
async function resolveStep(searchParams: CheckoutPageProps['searchParams']): Promise<{
  cart: CartView;
  step: CheckoutStep;
}> {
  const cart = await loadCart();
  if (!cart || cart.items.length === 0 || cart.has_issues) redirect(routes.cart());
  const requested = (await searchParams).step;
  const next = cart.next_step;
  if (!isStep(requested)) redirect(routes.checkout(next));
  if (CHECKOUT_STEPS.indexOf(requested) > CHECKOUT_STEPS.indexOf(next)) redirect(routes.checkout(next));
  return { cart, step: requested };
}

/** Resolves before streaming starts, so the guards above are real HTTP redirects. */
export async function generateMetadata({ searchParams }: CheckoutPageProps): Promise<Metadata> {
  const { step } = await resolveStep(searchParams);
  return { title: `Checkout: ${CHECKOUT_STEP_LABELS[step]}`, robots: { index: false, follow: false } };
}

/** One summary card per saved step before the one on screen. */
function summaries(cart: CartView, step: CheckoutStep) {
  const before = CHECKOUT_STEPS.slice(0, CHECKOUT_STEPS.indexOf(step));
  const address = cart.shipping_address;
  const cards: Record<CheckoutStep, { title: string; lines: string[] } | null> = {
    contact: cart.email ? { title: 'Contact', lines: [cart.email] } : null,
    address: address
      ? {
          title: 'Delivery address',
          lines: [
            `${address.first_name} ${address.last_name}`,
            [address.address_1, address.address_2].filter(Boolean).join(', '),
            `${address.city}, ${address.province}`,
            address.phone,
          ],
        }
      : null,
    delivery: cart.shipping_method
      ? {
          title: 'Delivery',
          lines: [`${cart.shipping_method.name} · ${formatMoney(cart.shipping_method.price)}`],
        }
      : null,
    payment: cart.payment_provider_id
      ? {
          title: 'Payment',
          lines: [PAYMENT_PROVIDER_LABELS[cart.payment_provider_id] ?? 'Payment method chosen'],
        }
      : null,
    review: null,
  };
  return before.flatMap((s) => {
    const card = cards[s];
    return card ? [{ step: s, ...card }] : [];
  });
}

/** PRD F6/F7: five-step checkout. Each step saves to the Medusa cart; the cart's next_step drives routing. */
export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const { cart, step } = await resolveStep(searchParams);
  const customer = await getCustomer();
  const paysByCard = cart.payment_provider_id === STRIPE_PROVIDER_ID;
  const [shippingOptions, providers, stripe] = await Promise.all([
    step === 'delivery' ? listShippingOptions() : Promise.resolve([]),
    step === 'payment' ? listPaymentProviders() : Promise.resolve([]),
    step === 'review' && paysByCard ? getStripePayment() : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <Text as="h1" variant="h2" className="font-display">
        Checkout
      </Text>
      <CheckoutStepper current={step} nextStep={cart.next_step} />
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {summaries(cart, step).map((card) => (
            <StepSummary key={card.step} step={card.step} title={card.title} lines={card.lines} />
          ))}
          <section
            aria-labelledby="checkout-step-heading"
            className="rounded-hs-card bg-hs-surface border-hs-border flex flex-col gap-4 border p-4 sm:p-6"
          >
            <Text as="h2" variant="h3" id="checkout-step-heading">
              {CHECKOUT_STEP_LABELS[step]}
            </Text>
            {step === 'contact' && <ContactStep cart={cart} customer={customer} />}
            {step === 'address' && <AddressStep cart={cart} customer={customer} />}
            {step === 'delivery' && <DeliveryStep cart={cart} options={shippingOptions} />}
            {step === 'payment' && <PaymentStep cart={cart} providers={providers} />}
            {step === 'review' && <ReviewStep stripe={stripe} cardUnavailable={paysByCard && !stripe} />}
          </section>
        </div>
        <CheckoutOrderSummary cart={cart} />
      </div>
    </div>
  );
}
