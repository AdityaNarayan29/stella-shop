import { describe, expect, it } from 'vitest';
import checkoutReadyFixture from './__fixtures__/store-cart-checkout-ready.json';
import completedFixture from './__fixtures__/store-cart-completed.json';
import haloFixture from './__fixtures__/store-cart-halo-buds-pro.json';
import checkoutReadyStockFixture from './__fixtures__/store-products-stock-checkout-ready.json';
import haloStockFixture from './__fixtures__/store-products-stock-halo-buds-pro.json';
import { CART_FIELDS, STOCK_FIELDS, toCartView, toVariantStock, type VariantStockMap } from './cart';

const aed = (amount: number) => ({ amount, currency_code: 'aed' });

const HALO_VARIANT = 'variant_01M8G04ZR7QGRX18MAXZTA7AWW';
const HALO_PRODUCT = 'prod_01M8G04ZPJGBB6ENQHQQJHAHX3';
const GRANOLA_VARIANT = 'variant_01M8G0507VJ7GFSJJ9J0WM0Z6C';
const STANDARD_OPTION = 'so_01M8G04Z4V2G6TJNV7RFVE2596';
const EXPRESS_OPTION = 'so_01M8G04Z6JANXXTF9VPBGWDHS6';

const haloStock = toVariantStock(haloStockFixture);
const readyStock = toVariantStock(checkoutReadyStockFixture);

/** The checkout-ready cart with one line's quantity changed (mutating a deep copy). */
function readyCartWith(change: (cart: typeof checkoutReadyFixture.cart) => void) {
  const copy: typeof checkoutReadyFixture = structuredClone(checkoutReadyFixture);
  change(copy.cart);
  return copy;
}

function stockWith(variantId: string, available: number | null, base: VariantStockMap = readyStock) {
  const map: VariantStockMap = new Map(base);
  const current = map.get(variantId);
  if (!current) throw new Error(`no stock for ${variantId}`);
  map.set(variantId, {
    ...current,
    available,
    maxQuantity: available === null ? 10 : Math.min(10, available),
  });
  return map;
}

describe('CART_FIELDS and STOCK_FIELDS', () => {
  it('requests the VAT-inclusive totals and every relation the mapper reads', () => {
    const fields = CART_FIELDS.split(',');
    for (const field of [
      'completed_at',
      'customer_id',
      'item_total',
      'shipping_total',
      'discount_total',
      'tax_total',
      'total',
      '*items',
      '*shipping_address',
      '*shipping_methods',
      '*payment_collection.payment_sessions',
    ]) {
      expect(fields).toContain(field);
    }
    expect(fields).not.toContain('item_subtotal');
    expect(STOCK_FIELDS).toBe('id,status,variants.id,variants.manage_inventory,+variants.inventory_quantity');
  });
});

describe('toVariantStock', () => {
  it('maps managed stock with the line cap and single-variant flag', () => {
    expect(haloStock.get(HALO_VARIANT)).toEqual({
      productId: HALO_PRODUCT,
      maxQuantity: 10,
      available: 40,
      singleVariant: true,
    });
  });

  it('treats unmanaged inventory as available null with cap 10, and drops unpublished products', () => {
    const stock = toVariantStock({
      products: [
        {
          id: 'prod_a',
          status: 'published',
          variants: [
            { id: 'variant_a1', manage_inventory: false, inventory_quantity: 0 },
            { id: 'variant_a2', manage_inventory: true, inventory_quantity: 3 },
          ],
        },
        { id: 'prod_b', status: 'draft', variants: [{ id: 'variant_b1', manage_inventory: true }] },
      ],
    });
    expect(stock.get('variant_a1')).toEqual({
      productId: 'prod_a',
      maxQuantity: 10,
      available: null,
      singleVariant: false,
    });
    expect(stock.get('variant_a2')).toMatchObject({ maxQuantity: 3, available: 3 });
    expect(stock.has('variant_b1')).toBe(false);
  });

  it('returns an empty map for a malformed response', () => {
    expect(toVariantStock(null).size).toBe(0);
    expect(toVariantStock({ products: 'nope' }).size).toBe(0);
  });
});

describe('toCartView: Halo Buds Pro alone, on sale', () => {
  const view = toCartView(haloFixture, haloStock);

  it('maps totals from item_total (279.20), not the tax-exclusive item_subtotal (265.90)', () => {
    expect(view?.totals).toEqual({
      item_subtotal: aed(279.2),
      shipping_total: aed(0),
      discount_total: aed(0),
      tax_total: aed(haloFixture.cart.tax_total),
      total: aed(279.2),
    });
  });

  it('maps the sale line with the original price, no variant title and the stock cap', () => {
    expect(view?.items).toEqual([
      {
        id: 'cali_01M8G074HKDNNG8PK15HM7Y8C3',
        product_id: HALO_PRODUCT,
        product_handle: 'halo-buds-pro',
        product_title: 'Halo Buds Pro',
        variant_id: HALO_VARIANT,
        variant_title: null,
        thumbnail: 'http://localhost:9000/static/1795833364175-product-halo-buds-pro-1.svg',
        quantity: 1,
        unit_price: aed(279.2),
        original_unit_price: aed(349),
        total: aed(279.2),
        max_quantity: 10,
        issue: null,
      },
    ]);
  });

  it('starts checkout at contact, with no address, method or payment yet', () => {
    expect(view).toMatchObject({
      id: 'cart_01M8G074DDZZMBDAS6PFCJVS6P',
      region_id: 'reg_01M8G04YZ7NNJVT8QVGW7CT0HE',
      email: null,
      customer_id: null,
      item_count: 1,
      // Medusa's placeholder address (country only) does not count as an address.
      shipping_address: null,
      shipping_method: null,
      payment_provider_id: null,
      next_step: 'contact',
      has_issues: false,
    });
  });

  it('keeps original_unit_price null when compare_at is not above the unit price', () => {
    const notOnSale = structuredClone(haloFixture);
    for (const item of notOnSale.cart.items) item.compare_at_unit_price = 279.2;
    expect(toCartView(notOnSale, haloStock)?.items[0]?.original_unit_price).toBeNull();
  });

  it('goes to address once an email is set', () => {
    const withEmail = structuredClone(haloFixture);
    Object.assign(withEmail.cart, { email: 'e2e+fixture@stella.test' });
    expect(toCartView(withEmail, haloStock)?.next_step).toBe('address');
  });
});

describe('toCartView: checkout-ready cart', () => {
  const view = toCartView(checkoutReadyFixture, readyStock);

  it('is ready for review with contact, address, delivery and payment set', () => {
    expect(view).toMatchObject({
      email: 'e2e+fixture@stella.test',
      item_count: 3,
      shipping_address: {
        first_name: 'Layla',
        last_name: 'Haddad',
        phone: '+971501234567',
        address_1: 'Villa 12, Street 4',
        address_2: '',
        city: 'Dubai',
        province: 'Dubai',
        country_code: 'ae',
        postal_code: '',
      },
      shipping_method: { shipping_option_id: STANDARD_OPTION, name: 'Standard delivery', price: aed(20) },
      payment_provider_id: 'pp_system_default',
      next_step: 'review',
      has_issues: false,
    });
    expect(view?.totals.item_subtotal).toEqual(aed(343.2));
    expect(view?.totals.total).toEqual(aed(363.2));
    expect(
      toCartView(checkoutReadyFixture, readyStock, { shippingOptionIds: [STANDARD_OPTION] })?.next_step,
    ).toBe('review');
  });

  it('lists lines newest first (the response has them oldest first)', () => {
    expect(checkoutReadyFixture.cart.items.map((item) => item.product_title)).toEqual([
      'Date & Pistachio Granola 500 g',
      'Halo Buds Pro',
    ]);
    expect(view?.items.map((item) => item.product_title)).toEqual([
      'Halo Buds Pro',
      'Date & Pistachio Granola 500 g',
    ]);
  });

  it('goes back to delivery when the method option is no longer offered', () => {
    expect(
      toCartView(checkoutReadyFixture, readyStock, { shippingOptionIds: [EXPRESS_OPTION] })?.next_step,
    ).toBe('delivery');
  });

  it('goes back to payment when the session amount no longer matches the total', () => {
    const changed = readyCartWith((cart) => {
      cart.total = 395.2;
    });
    expect(toCartView(changed, readyStock)?.next_step).toBe('payment');
  });

  it('goes to payment when there is no pending session', () => {
    const noSession = readyCartWith((cart) => {
      cart.payment_collection.payment_sessions = [];
    });
    const mapped = toCartView(noSession, readyStock);
    expect(mapped?.next_step).toBe('payment');
    expect(mapped?.payment_provider_id).toBeNull();
  });

  it('goes to delivery without a shipping method', () => {
    const noMethod = readyCartWith((cart) => {
      cart.shipping_methods = [];
    });
    const mapped = toCartView(noMethod, readyStock);
    expect(mapped?.shipping_method).toBeNull();
    expect(mapped?.next_step).toBe('delivery');
  });
});

describe('toCartView: line stock issues', () => {
  const issueOf = (cartView: ReturnType<typeof toCartView>, variantId: string) =>
    cartView?.items.find((item) => item.variant_id === variantId);

  it('marks a line whose variant is not in the stock response as unavailable with max 0', () => {
    const stock: VariantStockMap = new Map(readyStock);
    stock.delete(GRANOLA_VARIANT);
    const view = toCartView(checkoutReadyFixture, stock);
    expect(issueOf(view, GRANOLA_VARIANT)).toMatchObject({ issue: 'unavailable', max_quantity: 0 });
    expect(issueOf(view, HALO_VARIANT)?.issue).toBeNull();
    expect(view?.has_issues).toBe(true);
  });

  it('marks a line with no stock left as out_of_stock', () => {
    const view = toCartView(checkoutReadyFixture, stockWith(HALO_VARIANT, 0));
    expect(issueOf(view, HALO_VARIANT)).toMatchObject({ issue: 'out_of_stock', max_quantity: 0 });
    expect(view?.has_issues).toBe(true);
  });

  it('marks a line above the stock as exceeds_stock, capped at the stock', () => {
    const three = readyCartWith((cart) => {
      const granola = cart.items.find((item) => item.variant_id === GRANOLA_VARIANT);
      if (granola) granola.quantity = 3;
    });
    const view = toCartView(three, stockWith(GRANOLA_VARIANT, 2));
    expect(issueOf(view, GRANOLA_VARIANT)).toMatchObject({
      quantity: 3,
      issue: 'exceeds_stock',
      max_quantity: 2,
    });
    expect(view?.item_count).toBe(4);
    expect(view?.has_issues).toBe(true);
  });

  it('caps an unmanaged variant at 10 with no issue', () => {
    const view = toCartView(checkoutReadyFixture, stockWith(GRANOLA_VARIANT, null));
    expect(issueOf(view, GRANOLA_VARIANT)).toMatchObject({ issue: null, max_quantity: 10 });
    expect(view?.has_issues).toBe(false);
  });

  it('keeps the variant title of a multi-variant product', () => {
    const multi: VariantStockMap = new Map(readyStock);
    const halo = multi.get(HALO_VARIANT);
    if (halo) multi.set(HALO_VARIANT, { ...halo, singleVariant: false });
    expect(issueOf(toCartView(checkoutReadyFixture, multi), HALO_VARIANT)?.variant_title).toBe(
      'Halo Buds Pro',
    );
  });
});

describe('toCartView: completed or invalid carts', () => {
  it('returns null for a completed cart', () => {
    expect(completedFixture.cart.completed_at).not.toBeNull();
    expect(toCartView(completedFixture, readyStock)).toBeNull();
  });

  it('returns null for a response without a cart', () => {
    expect(toCartView(null, readyStock)).toBeNull();
    expect(toCartView({ cart: null }, readyStock)).toBeNull();
  });
});
