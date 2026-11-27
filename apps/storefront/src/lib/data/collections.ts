import 'server-only';
import type { ListCollectionProducts, ListSaleProducts } from '@stella-shop/contracts';
import { NotImplementedError } from '@/lib/data/not-implemented';

export const listCollectionProducts: ListCollectionProducts = async () => {
  throw new NotImplementedError('listCollectionProducts');
};

export const listSaleProducts: ListSaleProducts = async () => {
  throw new NotImplementedError('listSaleProducts');
};
