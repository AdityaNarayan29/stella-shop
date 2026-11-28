import { defineMiddlewares, validateAndTransformQuery } from '@medusajs/framework/http';
import { StoreCatalogProductsQuery } from './store/catalog/products/validators';

/**
 * Route middlewares. Medusa's own publishable-key middleware already runs for /store/*; do not add it here.
 * Keep a single `routes` array: later epics append their entries (e.g. the auth rate limiter).
 */
export default defineMiddlewares({
  routes: [
    {
      matcher: '/store/catalog/products',
      methods: ['GET'],
      middlewares: [validateAndTransformQuery(StoreCatalogProductsQuery, {})],
    },
  ],
});
