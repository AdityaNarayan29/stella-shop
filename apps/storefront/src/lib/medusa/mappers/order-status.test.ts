import { ORDER_STATUS_TABLE } from '@stella-shop/contracts';
import { describe, expect, it } from 'vitest';
import { mapOrderStatus } from './order-status';

const CANCELLED = { label: 'Cancelled', tag: 'paused' };
const DELIVERED = { label: 'Delivered', tag: 'complete' };
const SHIPPED = { label: 'Shipped', tag: 'active' };
const PLACED = { label: 'Placed', tag: 'queued' };

describe('mapOrderStatus', () => {
  it('only ever returns the label/tag pairs of ORDER_STATUS_TABLE', () => {
    expect(ORDER_STATUS_TABLE.map(({ label, tag }) => ({ label, tag }))).toEqual([
      CANCELLED,
      DELIVERED,
      SHIPPED,
      PLACED,
    ]);
  });

  it('row 1: status canceled → Cancelled, whatever the fulfillment status', () => {
    expect(mapOrderStatus('canceled', 'not_fulfilled')).toEqual(CANCELLED);
    expect(mapOrderStatus('canceled', 'canceled')).toEqual(CANCELLED);
    expect(mapOrderStatus('canceled', 'shipped')).toEqual(CANCELLED);
  });

  it('canceled wins over delivered (first row wins)', () => {
    expect(mapOrderStatus('canceled', 'delivered')).toEqual(CANCELLED);
  });

  it('row 2: fulfillment_status delivered → Delivered', () => {
    expect(mapOrderStatus('completed', 'delivered')).toEqual(DELIVERED);
    expect(mapOrderStatus('pending', 'delivered')).toEqual(DELIVERED);
  });

  it('row 3: shipped, partially_shipped and partially_delivered → Shipped', () => {
    expect(mapOrderStatus('pending', 'shipped')).toEqual(SHIPPED);
    expect(mapOrderStatus('pending', 'partially_shipped')).toEqual(SHIPPED);
    expect(mapOrderStatus('pending', 'partially_delivered')).toEqual(SHIPPED);
  });

  it('row 4: everything else → Placed', () => {
    expect(mapOrderStatus('pending', 'not_fulfilled')).toEqual(PLACED);
    expect(mapOrderStatus('pending', 'fulfilled')).toEqual(PLACED);
    expect(mapOrderStatus('pending', 'partially_fulfilled')).toEqual(PLACED);
    expect(mapOrderStatus('completed', 'canceled')).toEqual(PLACED);
    expect(mapOrderStatus('requires_action', 'not_fulfilled')).toEqual(PLACED);
  });

  it('unknown strings fall through to Placed', () => {
    expect(mapOrderStatus('something_new', 'teleported')).toEqual(PLACED);
    expect(mapOrderStatus('', '')).toEqual(PLACED);
    expect(mapOrderStatus('CANCELED', 'DELIVERED')).toEqual(PLACED);
  });
});
