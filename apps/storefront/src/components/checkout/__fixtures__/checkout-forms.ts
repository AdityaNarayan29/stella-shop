import type { Address, CartView, CustomerView, Money } from '@stella-shop/contracts';

/** Cart and customer fixtures for the contact and address checkout steps (PRD F6, F7). */

const aed = (amount: number): Money => ({ amount, currency_code: 'aed' });

/** A healthy guest bag with Halo Buds Pro and nothing saved for checkout yet. */
export const guestCart: CartView = {
  id: 'cart_checkout',
  region_id: 'reg_ae',
  email: null,
  customer_id: null,
  items: [
    {
      id: 'cali_halo',
      product_id: 'prod_halo',
      product_handle: 'halo-buds-pro',
      product_title: 'Halo Buds Pro',
      variant_id: 'variant_halo',
      variant_title: null,
      thumbnail: 'http://localhost:9000/static/halo-buds-pro-1.svg',
      quantity: 1,
      unit_price: aed(279.2),
      original_unit_price: aed(349),
      total: aed(279.2),
      max_quantity: 10,
      issue: null,
    },
  ],
  item_count: 1,
  totals: {
    item_subtotal: aed(279.2),
    shipping_total: aed(0),
    discount_total: aed(0),
    tax_total: aed(13.3),
    total: aed(279.2),
  },
  shipping_address: null,
  shipping_method: null,
  payment_provider_id: null,
  next_step: 'contact',
  has_issues: false,
};

/** The guest typed an email on an earlier visit. */
export const cartWithEmail: CartView = { ...guestCart, email: 'guest@stella.test', next_step: 'address' };

export const signedInCustomer: CustomerView = {
  id: 'cus_01',
  email: 'layla@stella.test',
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: '+971501234567',
};

/** The signed-in customer's bag: email copied from the account, no address yet. */
export const customerCart: CartView = {
  ...guestCart,
  email: signedInCustomer.email,
  customer_id: signedInCustomer.id,
  next_step: 'address',
};

export const savedAddress: Address = {
  id: 'caaddr_01',
  first_name: 'Omar',
  last_name: 'Saeed',
  phone: '+971529876543',
  address_1: 'Marina Walk 12',
  address_2: 'Tower B, 1204',
  city: 'Dubai Marina',
  province: 'Dubai',
  country_code: 'ae',
  postal_code: '',
};

/** A bag that already has a delivery address (e.g. the shopper came back to edit it). */
export const cartWithAddress: CartView = {
  ...customerCart,
  shipping_address: savedAddress,
  next_step: 'delivery',
};
