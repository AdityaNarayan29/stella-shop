import { medusaIntegrationTestRunner } from '@medusajs/test-utils';
import { SEED_COMMERCE } from '../../src/lib/contracts-runtime';
import { seedForTest, type TestSeed } from '../../src/scripts/seed/test-helpers';

jest.setTimeout(120 * 1000);

const ADDRESS = {
  first_name: 'Layla',
  last_name: 'Haddad',
  address_1: 'Villa 12, Street 4',
  city: 'Dubai',
  country_code: 'ae',
  phone: '+971500000000',
};

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe('Store API checkout on the seeded commerce setup', () => {
      let seeded: TestSeed;
      let headers: { headers: Record<string, string> };

      beforeEach(async () => {
        seeded = await seedForTest(getContainer(), { withFixtureProduct: true });
        headers = { headers: { 'x-publishable-api-key': seeded.commerce.publishableKeyToken } };
      });

      it('completes a cart into an order', async () => {
        const product = seeded.product;
        if (!product) {
          throw new Error('fixture product missing');
        }

        const created = await api.post('/store/carts', { region_id: seeded.commerce.regionId }, headers);
        expect(created.status).toBe(200);
        const cartId: string = created.data.cart.id;
        expect(created.data.cart.currency_code).toBe('aed');

        const withItem = await api.post(
          `/store/carts/${cartId}/line-items`,
          { variant_id: product.variantId, quantity: 1 },
          headers,
        );
        expect(withItem.data.cart.items).toHaveLength(1);

        const withAddress = await api.post(
          `/store/carts/${cartId}`,
          { email: 'checkout-test@stella.test', shipping_address: ADDRESS, billing_address: ADDRESS },
          headers,
        );
        expect(withAddress.data.cart.shipping_address.country_code).toBe('ae');

        const options = await api.get(`/store/shipping-options?cart_id=${cartId}`, headers);
        const shippingOptions: Array<{ id: string; type: { code: string } }> = options.data.shipping_options;
        expect(shippingOptions).toHaveLength(2);
        expect(shippingOptions.map((option) => option.type.code).sort()).toEqual(['express', 'standard']);

        // Delivery prices are VAT inclusive (issue #10): shipping_total is the flat AED price, never price + 5%.
        const priceOf = (code: string): number => {
          const seeded = SEED_COMMERCE.shipping_options.find((option) => option.type.code === code);
          if (!seeded) {
            throw new Error(`seed shipping option ${code} missing`);
          }
          return seeded.price_aed;
        };
        expect(priceOf('standard')).toBe(20);
        expect(priceOf('express')).toBe(35);

        const choose = async (code: string) => {
          const option = shippingOptions.find((candidate) => candidate.type.code === code);
          if (!option) {
            throw new Error(`${code} shipping option missing`);
          }
          const response = await api.post(
            `/store/carts/${cartId}/shipping-methods`,
            { option_id: option.id },
            headers,
          );
          return response.data.cart;
        };

        const withExpress = await choose('express');
        expect(withExpress.shipping_methods).toHaveLength(1);
        expect(withExpress.shipping_methods[0].amount).toBe(35);
        expect(withExpress.shipping_total).toBe(35);
        expect(withExpress.total).toBeCloseTo(withExpress.item_total + 35, 2);

        const withStandard = await choose('standard');
        expect(withStandard.shipping_methods).toHaveLength(1);
        expect(withStandard.shipping_methods[0].amount).toBe(priceOf('standard'));
        expect(withStandard.shipping_total).toBe(20);
        expect(withStandard.item_total).toBe(product.price);
        expect(withStandard.total).toBeCloseTo(withStandard.item_total + 20, 2);

        const collection = await api.post('/store/payment-collections', { cart_id: cartId }, headers);
        const collectionId: string = collection.data.payment_collection.id;
        const session = await api.post(
          `/store/payment-collections/${collectionId}/payment-sessions`,
          { provider_id: 'pp_system_default' },
          headers,
        );
        expect(session.data.payment_collection.payment_sessions).toHaveLength(1);

        const completed = await api.post(`/store/carts/${cartId}/complete`, {}, headers);
        expect(completed.status).toBe(200);
        expect(completed.data.type).toBe('order');
        expect(completed.data.order.email).toBe('checkout-test@stella.test');
        expect(completed.data.order.currency_code).toBe('aed');
      });
    });
  },
});
