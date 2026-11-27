'use server';
import 'server-only';
import type { AddToCart, RemoveLineItem, UpdateLineItem } from '@stella-shop/contracts';
import { notAvailableYet } from '@/lib/data/not-implemented';

export const addToCart: AddToCart = async () => notAvailableYet();

export const updateLineItem: UpdateLineItem = async () => notAvailableYet();

export const removeLineItem: RemoveLineItem = async () => notAvailableYet();
