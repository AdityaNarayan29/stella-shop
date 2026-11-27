'use server';
import 'server-only';
import type {
  InitPayment,
  PlaceOrder,
  SetCheckoutAddress,
  SetCheckoutEmail,
  SetShippingMethod,
} from '@stella-shop/contracts';
import { notAvailableYet } from '@/lib/data/not-implemented';

export const setCheckoutEmail: SetCheckoutEmail = async () => notAvailableYet();

export const setCheckoutAddress: SetCheckoutAddress = async () => notAvailableYet();

export const setShippingMethod: SetShippingMethod = async () => notAvailableYet();

export const initPayment: InitPayment = async () => notAvailableYet();

export const placeOrder: PlaceOrder = async () => notAvailableYet();
