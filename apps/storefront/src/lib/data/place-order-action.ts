'use server';
import 'server-only';
import type { PlaceOrder } from '@stella-shop/contracts';
import { notAvailableYet } from '@/lib/data/not-implemented';

export const placeOrder: PlaceOrder = async () => notAvailableYet();
