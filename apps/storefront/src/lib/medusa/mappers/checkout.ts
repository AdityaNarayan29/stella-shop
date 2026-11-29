import type { Money, PaymentProviderView, ShippingOptionView } from '@stella-shop/contracts';

/**
 * Mappers for the checkout reads: GET /store/shipping-options?cart_id= and GET /store/payment-providers?region_id=.
 * Pure: no server-only, no fetching. Raw responses come in as `unknown` and are narrowed field by field.
 */

/** `fields` for GET /store/shipping-options: `*type` carries label, description and code. */
export const SHIPPING_OPTION_FIELDS = 'id,name,price_type,amount,*type,*calculated_price';

/** Payment providers the storefront offers, with their shopper-facing label. Others are not shown. */
export const PAYMENT_PROVIDER_LABELS: Readonly<Record<string, string>> = {
  pp_system_default: 'Pay on delivery (test)',
  pp_stripe_stripe: 'Card (Stripe test)',
};

/** Medusa's Stripe card provider (medusa-config id 'stripe'). */
export const STRIPE_PROVIDER_ID = 'pp_stripe_stripe';

/**
 * The Stripe PaymentIntent client secret of the cart's active Stripe session, from GET /store/carts/:id with
 * `fields=*payment_collection.payment_sessions`; null when there is none.
 */
export function toStripeClientSecret(raw: unknown): string | null {
  const cart = record(record(raw).cart);
  const sessions = list(record(cart.payment_collection), 'payment_sessions').map(record);
  const session = sessions.find((s) => s.provider_id === STRIPE_PROVIDER_ID);
  const secret = record(session?.data).client_secret;
  return typeof secret === 'string' && secret !== '' ? secret : null;
}

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown): RawRecord {
  return isRecord(value) ? value : {};
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function list(value: unknown, key: string): unknown[] {
  const items = record(value)[key];
  return Array.isArray(items) ? items : [];
}

function money(amount: number): Money {
  return { amount, currency_code: 'aed' };
}

function toShippingOptionView(raw: unknown): ShippingOptionView | null {
  const option = record(raw);
  const id = str(option.id);
  if (id === '') return null;
  const type = record(option.type);
  const amount =
    numOrNull(record(option.calculated_price).calculated_amount) ?? numOrNull(option.amount) ?? 0;
  return {
    id,
    name: str(option.name),
    description: str(type.description),
    code: str(type.code),
    price: money(amount),
  };
}

/** GET /store/shipping-options?cart_id= → options for the cart, cheapest first. */
export function toShippingOptionViews(raw: unknown): ShippingOptionView[] {
  return list(raw, 'shipping_options')
    .map(toShippingOptionView)
    .filter((option): option is ShippingOptionView => option !== null)
    .sort((a, b) => a.price.amount - b.price.amount);
}

/** GET /store/payment-providers?region_id= → providers with a label in PAYMENT_PROVIDER_LABELS, in API order. */
export function toPaymentProviderViews(raw: unknown): PaymentProviderView[] {
  const views: PaymentProviderView[] = [];
  for (const item of list(raw, 'payment_providers')) {
    const id = str(record(item).id);
    const label = Object.hasOwn(PAYMENT_PROVIDER_LABELS, id) ? PAYMENT_PROVIDER_LABELS[id] : undefined;
    if (label) views.push({ id, label });
  }
  return views;
}
