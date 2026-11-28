import { describe, expect, it } from 'vitest';
import { checkLineCap, checkUpdateCap, LINE_QUANTITY_LIMIT, lineCap } from './line-cap';

describe('lineCap', () => {
  it('is min(10, stock), 0 for no stock and 10 when not managed', () => {
    expect(lineCap(5)).toBe(5);
    expect(lineCap(40)).toBe(LINE_QUANTITY_LIMIT);
    expect(lineCap(0)).toBe(0);
    expect(lineCap(-2)).toBe(0);
    expect(lineCap(null)).toBe(10);
  });
});

describe('checkLineCap', () => {
  it('refuses an add past the stock with how many can still be added', () => {
    expect(checkLineCap({ existingQuantity: 3, adding: 3, available: 5 })).toEqual({
      ok: false,
      message: 'You already have 3 in your bag; the most you can add is 2.',
    });
  });

  it('says the line is full when nothing more can be added', () => {
    expect(checkLineCap({ existingQuantity: 5, adding: 1, available: 5 })).toEqual({
      ok: false,
      message: 'You already have the most we can sell of this item.',
    });
  });

  it('refuses any add to a variant with no stock', () => {
    const outOfStock = { ok: false, message: 'This option is out of stock. Choose another option.' };
    expect(checkLineCap({ existingQuantity: 0, adding: 1, available: 0 })).toEqual(outOfStock);
    expect(checkLineCap({ existingQuantity: 2, adding: 1, available: -1 })).toEqual(outOfStock);
  });

  it('caps a variant without managed stock at 10', () => {
    expect(checkLineCap({ existingQuantity: 8, adding: 3, available: null })).toEqual({
      ok: false,
      message: 'You already have 8 in your bag; the most you can add is 2.',
    });
    expect(checkLineCap({ existingQuantity: 8, adding: 2, available: null })).toEqual({ ok: true });
  });

  it('caps plentiful stock at 10 per line', () => {
    expect(checkLineCap({ existingQuantity: 6, adding: 5, available: 40 })).toEqual({
      ok: false,
      message: 'You already have 6 in your bag; the most you can add is 4.',
    });
  });

  it('allows an add up to the stock', () => {
    expect(checkLineCap({ existingQuantity: 0, adding: 5, available: 5 })).toEqual({ ok: true });
    expect(checkLineCap({ existingQuantity: 2, adding: 3, available: 5 })).toEqual({ ok: true });
  });
});

describe('checkUpdateCap', () => {
  it('refuses a quantity above the line max with the max in the copy', () => {
    expect(checkUpdateCap({ quantity: 3, maxQuantity: 2 })).toEqual({
      ok: false,
      message: 'Only 2 available. Choose 2 or fewer.',
    });
  });

  it('allows a quantity up to the line max', () => {
    expect(checkUpdateCap({ quantity: 2, maxQuantity: 2 })).toEqual({ ok: true });
    expect(checkUpdateCap({ quantity: 1, maxQuantity: 10 })).toEqual({ ok: true });
  });
});
