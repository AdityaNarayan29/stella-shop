import 'server-only';
import type { GetCart } from '@stella-shop/contracts';

export { addToCart, removeLineItem, updateLineItem } from '@/lib/data/cart-actions';

/** Stub until E5: the header shell renders an empty bag. */
export const getCart: GetCart = async () => null;
