import 'server-only';
import type { StorefrontData } from '@stella-shop/contracts';
import { addToCart, getCart, removeLineItem, updateLineItem } from '@/lib/data/cart';
import { listCatalog } from '@/lib/data/catalog';
import { getCategory, listCategories } from '@/lib/data/categories';
import {
  initPayment,
  listPaymentProviders,
  listShippingOptions,
  placeOrder,
  setCheckoutAddress,
  setCheckoutEmail,
  setShippingMethod,
} from '@/lib/data/checkout';
import { listCollectionProducts, listSaleProducts } from '@/lib/data/collections';
import { getCustomer, login, logout, register } from '@/lib/data/customer';
import { getCustomerOrder, getOrder, listCustomerOrders } from '@/lib/data/orders';
import { getProduct, listRelatedProducts } from '@/lib/data/products';
import { getRegion } from '@/lib/data/regions';
import { getTheme, setTheme } from '@/lib/data/theme';

/**
 * The storefront data layer (contracts/src/storefront-data.ts). E1 owns this file; later epics only replace
 * function bodies in their area files.
 */
export const data = {
  getRegion,
  listCategories,
  getCategory,
  listCatalog,
  listCollectionProducts,
  listSaleProducts,
  getProduct,
  listRelatedProducts,
  getCart,
  addToCart,
  updateLineItem,
  removeLineItem,
  setCheckoutEmail,
  setCheckoutAddress,
  listShippingOptions,
  setShippingMethod,
  listPaymentProviders,
  initPayment,
  placeOrder,
  getOrder,
  listCustomerOrders,
  getCustomerOrder,
  getCustomer,
  login,
  register,
  logout,
  getTheme,
  setTheme,
} satisfies StorefrontData;

export {
  addToCart,
  getCart,
  getCategory,
  getCustomer,
  getCustomerOrder,
  getOrder,
  getProduct,
  getRegion,
  getTheme,
  initPayment,
  listCatalog,
  listCategories,
  listCollectionProducts,
  listCustomerOrders,
  listPaymentProviders,
  listRelatedProducts,
  listSaleProducts,
  listShippingOptions,
  login,
  logout,
  placeOrder,
  register,
  removeLineItem,
  setCheckoutAddress,
  setCheckoutEmail,
  setShippingMethod,
  setTheme,
  updateLineItem,
};
