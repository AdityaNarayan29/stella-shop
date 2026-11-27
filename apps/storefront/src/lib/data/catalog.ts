import 'server-only';
import type { ListCatalog } from '@stella-shop/contracts';
import { NotImplementedError } from '@/lib/data/not-implemented';

export const listCatalog: ListCatalog = async () => {
  throw new NotImplementedError('listCatalog');
};
