import 'server-only';
import type { ListPaymentProviders, ListShippingOptions } from '@stella-shop/contracts';
import { NotImplementedError } from '@/lib/data/not-implemented';

export {
  initPayment,
  placeOrder,
  setCheckoutAddress,
  setCheckoutEmail,
  setShippingMethod,
} from '@/lib/data/checkout-actions';

export const listShippingOptions: ListShippingOptions = async () => {
  throw new NotImplementedError('listShippingOptions');
};

export const listPaymentProviders: ListPaymentProviders = async () => {
  throw new NotImplementedError('listPaymentProviders');
};
