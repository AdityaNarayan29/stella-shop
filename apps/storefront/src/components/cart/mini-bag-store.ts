'use client';

import type { CartView } from '@stella-shop/contracts';
import { useSyncExternalStore } from 'react';

/**
 * Tiny module store for the header mini-bag (no state library, per conventions). The PDP calls
 * `openMiniBag(result.data)` after `addToCart` succeeds; `MiniBag` (rendered by `HeaderBag`) reads it with
 * `useMiniBag()`.
 */
export interface MiniBagSnapshot {
  open: boolean;
  cart: CartView | null;
}

type Listener = () => void;

const SERVER_SNAPSHOT: MiniBagSnapshot = Object.freeze({ open: false, cart: null });

let snapshot: MiniBagSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<Listener>();

function setSnapshot(next: MiniBagSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

export function openMiniBag(cart: CartView): void {
  setSnapshot({ open: true, cart });
}

/** Closes the drawer and keeps the last cart so the closing drawer does not flash empty. */
export function closeMiniBag(): void {
  if (!snapshot.open) return;
  setSnapshot({ open: false, cart: snapshot.cart });
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Same object between changes, as useSyncExternalStore requires. */
export function getSnapshot(): MiniBagSnapshot {
  return snapshot;
}

/** Always closed: the server never knows about a client-side add. */
export function getServerSnapshot(): MiniBagSnapshot {
  return SERVER_SNAPSHOT;
}

export function useMiniBag(): MiniBagSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
