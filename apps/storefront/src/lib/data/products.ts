import 'server-only';
import type { GetProduct, ListRelatedProducts } from '@stella-shop/contracts';
import { NotImplementedError } from '@/lib/data/not-implemented';

export const getProduct: GetProduct = async () => {
  throw new NotImplementedError('getProduct');
};

export const listRelatedProducts: ListRelatedProducts = async () => {
  throw new NotImplementedError('listRelatedProducts');
};
