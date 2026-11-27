import 'server-only';
import Medusa from '@medusajs/js-sdk';
import { env, getPublishableKey } from '@/lib/env';

let client: Medusa | undefined;

/**
 * The server-only Medusa client. Created on first use, so `next build` does not need a publishable key for routes
 * that never call Medusa. The JWT is never stored by the SDK: pass `authHeaders()` from `./cookies` per request.
 */
export function getSdk(): Medusa {
  client ??= new Medusa({
    baseUrl: env.MEDUSA_BACKEND_URL,
    publishableKey: getPublishableKey(),
    auth: { type: 'jwt', jwtTokenStorageMethod: 'nostore' },
  });
  return client;
}

/** Lazy alias of `getSdk()`: `sdk.client.fetch(...)`, `sdk.store.cart.retrieve(...)`. */
export const sdk: Medusa = new Proxy({} as Medusa, {
  get(_target, property) {
    return Reflect.get(getSdk(), property);
  },
});
