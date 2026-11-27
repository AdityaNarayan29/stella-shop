import type { ActionResult } from '@stella-shop/contracts';

/** Thrown by data-layer reads that a later epic has not implemented yet (caught by error.tsx). */
export class NotImplementedError extends Error {
  constructor(functionName: string) {
    super(`${functionName} is not implemented yet.`);
    this.name = 'NotImplementedError';
  }
}

/** The contract's result for a data-layer action that a later epic has not implemented yet. */
export function notAvailableYet<T>(): ActionResult<T> {
  return { ok: false, error: { code: 'unknown', message: 'Not available yet.' } };
}
