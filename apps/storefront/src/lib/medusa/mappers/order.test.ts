import { describe, expect, it } from 'vitest';
import granolaFixture from './__fixtures__/store-order-granola.json';
import haloFixture from './__fixtures__/store-order-halo-buds-pro.json';
import listFixture from './__fixtures__/store-orders-list.json';
import { type MedusaOrder, ORDER_FIELDS, toOrderSummary, toOrderView } from './order';

const aed = (amount: number) => ({ amount, currency_code: 'aed' });
const halo: MedusaOrder = haloFixture.order;
const granola: MedusaOrder = granolaFixture.order;

describe('ORDER_FIELDS', () => {
  it('requests every field the mapper reads, incl. the VAT-inclusive item_total', () => {
    const fields = ORDER_FIELDS.split(',');
    for (const field of ['customer_id', 'fulfillment_status', 'item_total', '*items', '*shipping_address']) {
      expect(fields).toContain(field);
    }
    expect(fields).not.toContain('item_subtotal');
  });
});

describe('toOrderView: Halo Buds Pro on sale, standard delivery', () => {
  const view = toOrderView(halo);

  it('maps totals from the VAT-inclusive fields (item_total, not item_subtotal)', () => {
    expect(view.totals.item_subtotal.amount).toBe(279.2);
    expect(view.totals).toEqual({
      item_subtotal: aed(279.2),
      shipping_total: aed(20),
      discount_total: aed(0),
      tax_total: aed(halo.tax_total ?? Number.NaN),
      total: aed(299.2),
    });
  });

  it('maps the sale line with original_unit_price from compare_at_unit_price', () => {
    expect(view.items).toEqual([
      {
        id: 'ordli_01M8FW148HPXZCC2AHGV5V8RV5',
        product_id: 'prod_01M8FVY2ED59GCXKZKYB3RKR9P',
        product_handle: 'halo-buds-pro',
        product_title: 'Halo Buds Pro',
        variant_id: 'variant_01M8FVY2FFMHZ1F130QJ495J5Y',
        variant_title: null,
        thumbnail: 'http://localhost:9000/static/1795828943305-product-halo-buds-pro-1.svg',
        quantity: 1,
        unit_price: aed(279.2),
        original_unit_price: aed(349),
        total: aed(279.2),
        max_quantity: 1,
        issue: null,
      },
    ]);
  });

  it('maps the summary fields, shipping, payment and the owner', () => {
    expect(view).toMatchObject({
      id: 'order_01M8FW148F93YXKH4BMV035DR3',
      display_id: 1,
      created_at: '2026-11-28T01:24:03.475Z',
      status: { label: 'Placed', tag: 'queued' },
      item_count: 1,
      total: aed(299.2),
      email: 'e2e+fixture@stella.test',
      shipping_method: { name: 'Standard delivery', price: aed(20) },
      payment_label: 'Pay on delivery (test)',
      customer_id: 'cus_01M8FW12P9EX4H5843N8B3W2SW',
    });
  });

  it('keeps original_unit_price null when compare_at is not above the unit price', () => {
    const [line] = halo.items ?? [];
    const notOnSale = { ...halo, items: line ? [{ ...line, compare_at_unit_price: 279.2 }] : [] };
    expect(toOrderView(notOnSale).items[0]?.original_unit_price).toBeNull();
  });
});

describe('toOrderView: date-pistachio-granola, guest', () => {
  const view = toOrderView(granola);

  it('maps a single-variant line with variant_title null and no sale price', () => {
    expect(view.items[0]).toMatchObject({
      product_handle: 'date-pistachio-granola',
      variant_title: null,
      original_unit_price: null,
      unit_price: aed(32),
      total: aed(32),
    });
  });

  it('maps payment label, shipping method and address', () => {
    expect(view.payment_label).toBe('Pay on delivery (test)');
    expect(view.shipping_method.name).toBe('Standard delivery');
    expect(view.shipping_address).toEqual({
      id: 'ordaddr_01M8FW16YKPE1WRKQ10XY93JCK',
      first_name: 'Layla',
      last_name: 'Haddad',
      phone: '+971501234567',
      address_1: 'Villa 12, Street 4',
      address_2: '',
      city: 'Dubai',
      province: 'Dubai',
      country_code: 'ae',
      postal_code: '',
    });
    expect(view.totals.item_subtotal).toEqual(aed(32));
    expect(view.totals.total).toEqual(aed(52));
  });

  it('passes customer_id through, and gives null when the order has none', () => {
    // Medusa v2 attaches a guest customer (has_account=false) to guest orders, so the recording carries an id.
    expect(view.customer_id).toBe('cus_01M8FW169HSTBHXAGVQKTZTM8T');
    const { customer_id: _ignored, ...withoutCustomer } = granola;
    expect(toOrderView(withoutCustomer).customer_id).toBeNull();
    expect(toOrderView({ ...granola, customer_id: null }).customer_id).toBeNull();
  });

  it('falls back to the provider id when there is no label', () => {
    const other = { ...granola, payment_collections: [{ payments: [{ provider_id: 'pp_other' }] }] };
    expect(toOrderView(other).payment_label).toBe('pp_other');
  });

  it('keeps a multi-variant title', () => {
    const [line] = granola.items ?? [];
    const multi = { ...granola, items: line ? [{ ...line, variant_title: 'S / Olive' }] : [] };
    expect(toOrderView(multi).items[0]?.variant_title).toBe('S / Olive');
  });
});

describe('toOrderSummary', () => {
  it('maps the GET /store/orders list: item_count sums quantities, total is the order total', () => {
    expect(listFixture.orders.map(toOrderSummary)).toEqual([
      {
        id: 'order_01M8FW15VJ2XYNPB4YJBMBZNHJ',
        display_id: 2,
        created_at: '2026-11-28T01:24:05.107Z',
        status: { label: 'Placed', tag: 'queued' },
        item_count: 3,
        total: aed(363.2),
      },
      {
        id: 'order_01M8FW148F93YXKH4BMV035DR3',
        display_id: 1,
        created_at: '2026-11-28T01:24:03.475Z',
        status: { label: 'Placed', tag: 'queued' },
        item_count: 1,
        total: aed(299.2),
      },
    ]);
  });

  it('maps both detail fixtures', () => {
    expect(toOrderSummary(halo)).toMatchObject({ item_count: 1, total: aed(299.2) });
    expect(toOrderSummary(granola)).toMatchObject({ item_count: 1, total: aed(52) });
  });

  it('applies the status table', () => {
    expect(toOrderSummary({ ...halo, status: 'canceled', fulfillment_status: 'delivered' }).status).toEqual({
      label: 'Cancelled',
      tag: 'paused',
    });
    expect(toOrderSummary({ ...halo, fulfillment_status: 'shipped' }).status.label).toBe('Shipped');
  });
});
