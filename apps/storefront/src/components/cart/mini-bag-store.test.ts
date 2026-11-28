import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { miniBagCart } from '@/components/cart/__fixtures__/mini-bag';
import {
  closeMiniBag,
  getServerSnapshot,
  getSnapshot,
  openMiniBag,
  subscribe,
  useMiniBag,
} from '@/components/cart/mini-bag-store';

describe('mini-bag store', () => {
  afterEach(() => {
    closeMiniBag();
  });

  it('starts closed with no cart', () => {
    expect(getSnapshot()).toEqual({ open: false, cart: null });
  });

  it('openMiniBag opens it with the cart', () => {
    openMiniBag(miniBagCart);
    expect(getSnapshot()).toEqual({ open: true, cart: miniBagCart });
  });

  it('closeMiniBag sets open to false', () => {
    openMiniBag(miniBagCart);
    closeMiniBag();
    expect(getSnapshot().open).toBe(false);
  });

  it('returns the same snapshot object until something changes', () => {
    openMiniBag(miniBagCart);
    const first = getSnapshot();
    expect(getSnapshot()).toBe(first);
    closeMiniBag();
    expect(getSnapshot()).not.toBe(first);
  });

  it('notifies subscribers on open and close, and stops after unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    openMiniBag(miniBagCart);
    expect(listener).toHaveBeenCalledTimes(1);
    closeMiniBag();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    openMiniBag(miniBagCart);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('has a closed server snapshot, even while open on the client', () => {
    openMiniBag(miniBagCart);
    expect(getServerSnapshot()).toEqual({ open: false, cart: null });
  });

  it('useMiniBag re-renders with the current state', () => {
    const { result } = renderHook(() => useMiniBag());
    expect(result.current.open).toBe(false);

    act(() => openMiniBag(miniBagCart));
    expect(result.current).toEqual({ open: true, cart: miniBagCart });

    act(() => closeMiniBag());
    expect(result.current.open).toBe(false);
  });
});
