import 'server-only';
import type { GetCustomerOrder, GetOrder, ListCustomerOrders } from '@stella-shop/contracts';
import { NotImplementedError } from '@/lib/data/not-implemented';

export const getOrder: GetOrder = async () => {
  throw new NotImplementedError('getOrder');
};

export const listCustomerOrders: ListCustomerOrders = async () => {
  throw new NotImplementedError('listCustomerOrders');
};

export const getCustomerOrder: GetCustomerOrder = async () => {
  throw new NotImplementedError('getCustomerOrder');
};
