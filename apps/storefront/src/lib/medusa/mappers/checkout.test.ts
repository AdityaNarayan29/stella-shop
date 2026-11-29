import { describe, expect, it } from 'vitest';
import paymentProvidersFixture from '@/lib/medusa/mappers/__fixtures__/store-payment-providers.json';
import shippingOptionsFixture from '@/lib/medusa/mappers/__fixtures__/store-shipping-options.json';
import { toPaymentProviderViews, toShippingOptionViews, toStripeClientSecret } from './checkout';

describe('toShippingOptionViews', () => {
  it('maps the recorded options to Standard then Express with AED prices', () => {
    expect(toShippingOptionViews(shippingOptionsFixture)).toEqual([
      {
        id: expect.stringMatching(/^so_/),
        name: 'Standard delivery',
        description: '2–4 days',
        code: 'standard',
        price: { amount: 20, currency_code: 'aed' },
      },
      {
        id: expect.stringMatching(/^so_/),
        name: 'Express delivery',
        description: 'Next day',
        code: 'express',
        price: { amount: 35, currency_code: 'aed' },
      },
    ]);
  });

  it('sorts by price ascending whatever the API order', () => {
    const reversed = { shipping_options: [...shippingOptionsFixture.shipping_options].reverse() };
    expect(toShippingOptionViews(reversed).map((option) => option.code)).toEqual(['standard', 'express']);
  });

  it('prefers calculated_price.calculated_amount and falls back to amount', () => {
    const views = toShippingOptionViews({
      shipping_options: [
        { id: 'so_a', name: 'A', amount: 50, calculated_price: { calculated_amount: 10 }, type: {} },
        { id: 'so_b', name: 'B', amount: 15, type: { code: 'b', description: 'Soon' } },
      ],
    });
    expect(views.map((view) => [view.id, view.price.amount])).toEqual([
      ['so_a', 10],
      ['so_b', 15],
    ]);
    expect(views[1]).toMatchObject({ code: 'b', description: 'Soon' });
  });

  it('returns [] for an unexpected response', () => {
    expect(toShippingOptionViews(null)).toEqual([]);
    expect(toShippingOptionViews({ shipping_options: [null, { name: 'No id' }] })).toEqual([]);
  });
});

describe('toPaymentProviderViews', () => {
  it('maps the recorded providers to the pay-on-delivery label', () => {
    expect(toPaymentProviderViews(paymentProvidersFixture)).toEqual([
      { id: 'pp_system_default', label: 'Pay on delivery (test)' },
    ]);
  });

  it('drops providers without a label', () => {
    expect(
      toPaymentProviderViews({
        payment_providers: [{ id: 'pp_paypal_paypal' }, { id: 'pp_system_default' }, { id: 'toString' }],
      }),
    ).toEqual([{ id: 'pp_system_default', label: 'Pay on delivery (test)' }]);
  });

  it('labels the Stripe card provider', () => {
    expect(toPaymentProviderViews({ payment_providers: [{ id: 'pp_stripe_stripe' }] })).toEqual([
      { id: 'pp_stripe_stripe', label: 'Card (Stripe test)' },
    ]);
  });
});

describe('toStripeClientSecret', () => {
  const cartWith = (sessions: unknown[]) => ({
    cart: { id: 'cart_1', payment_collection: { payment_sessions: sessions } },
  });

  it('reads the client secret of the Stripe session', () => {
    expect(
      toStripeClientSecret(
        cartWith([
          { provider_id: 'pp_system_default', data: {} },
          { provider_id: 'pp_stripe_stripe', data: { client_secret: 'pi_1_secret_2' } },
        ]),
      ),
    ).toBe('pi_1_secret_2');
  });

  it('is null without a Stripe session or a secret', () => {
    expect(toStripeClientSecret(cartWith([{ provider_id: 'pp_system_default', data: {} }]))).toBeNull();
    expect(toStripeClientSecret(cartWith([{ provider_id: 'pp_stripe_stripe', data: {} }]))).toBeNull();
    expect(toStripeClientSecret({ cart: { id: 'cart_1', payment_collection: null } })).toBeNull();
  });
});
