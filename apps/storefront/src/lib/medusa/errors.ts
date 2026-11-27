import { type ActionError, type ActionErrorCode, ERROR_MAPPING } from '@stella-shop/contracts';

/**
 * The one place Medusa failures become user-facing `ActionError`s (contracts ERROR_MAPPING, first match wins).
 *
 * Accepted inputs:
 * - js-sdk `FetchError` (`{ message, status, statusText }`). The sdk drops the body's `type`, so a missing type is
 *   inferred from the status the way Medusa's own error handler does (`mapStatusCodeToErrorType`).
 * - Error-like objects with a parsed Medusa body: `{ status, body: { type, message } }`.
 * - Response-like objects (`{ ok, status, statusText }`); `Response.type` ('basic', 'cors', …) is ignored.
 * - The complete-cart envelope `{ type: 'cart', error: { type, message } }`: Medusa answers payment failures with
 *   HTTP 200 and this body, so it is read as the 400 the contract's payment row expects.
 * - Anything else: code 'unknown'.
 *
 * Every 'unknown' result logs one structured console.error carrying a request id.
 */

interface NormalisedError {
  status: number | undefined;
  type: string | undefined;
  message: string;
  name: string | undefined;
}

/** Medusa framework `mapStatusCodeToErrorType` (error-handler.js, 2.23.1). */
const TYPE_BY_STATUS: Record<number, string> = {
  400: 'invalid_data',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
};

const LOG_MESSAGE_MAX = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function isCompleteCartEnvelope(value: Record<string, unknown>): value is { error: Record<string, unknown> } {
  return value.type === 'cart' && isRecord(value.error);
}

function normalise(err: unknown): NormalisedError {
  if (!isRecord(err)) {
    return {
      status: undefined,
      type: undefined,
      message: typeof err === 'string' ? err : '',
      name: undefined,
    };
  }

  const envelope = isCompleteCartEnvelope(err)
    ? err
    : isRecord(err.body) && isCompleteCartEnvelope(err.body)
      ? err.body
      : undefined;
  if (envelope) {
    return {
      status: 400,
      type: str(envelope.error.type),
      message: str(envelope.error.message) ?? '',
      name: str(envelope.error.name),
    };
  }

  const status = typeof err.status === 'number' ? err.status : undefined;
  const isResponseLike = typeof err.ok === 'boolean' && status !== undefined;
  const body = isRecord(err.body) ? err.body : undefined;

  const type = str(body?.type) ?? (isResponseLike ? undefined : str(err.type));
  const message = str(body?.message) ?? str(err.message) ?? str(err.statusText) ?? '';

  return {
    status,
    type: type ?? (status !== undefined ? TYPE_BY_STATUS[status] : undefined),
    message,
    name: str(err.name),
  };
}

function alternatives(value: string | number): string[] {
  return String(value).split('|');
}

function statusMatches(rule: string | number, status: number | undefined): boolean {
  if (rule === '*') return true;
  return status !== undefined && alternatives(rule).includes(String(status));
}

function typeMatches(rule: string, type: string | undefined): boolean {
  if (rule === '*') return true;
  return type !== undefined && alternatives(rule).includes(type);
}

function messageMatches(rule: string | null, message: string): boolean {
  if (rule === null) return true;
  const haystack = message.toLowerCase();
  return alternatives(rule).some((needle) => haystack.includes(needle.toLowerCase()));
}

function newRequestId(): string {
  return globalThis.crypto.randomUUID();
}

function logUnknown(error: NormalisedError, requestId: string): void {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'medusa_error_unmapped',
      request_id: requestId,
      status: error.status ?? null,
      type: error.type ?? null,
      name: error.name ?? null,
      message: error.message.slice(0, LOG_MESSAGE_MAX),
    }),
  );
}

export function toActionError(err: unknown, context: { requestId?: string } = {}): ActionError {
  const error = normalise(err);
  const row = ERROR_MAPPING.find(
    (r) =>
      statusMatches(r.status, error.status) &&
      typeMatches(r.type, error.type) &&
      messageMatches(r.match, error.message),
  );
  // The contract's last row matches everything, so `row` is always set; the fallback only satisfies the type.
  const fallback = ERROR_MAPPING[ERROR_MAPPING.length - 1];
  const code: ActionErrorCode = row?.code ?? 'unknown';
  const message = row?.message ?? fallback?.message ?? '';

  if (code === 'unknown') logUnknown(error, context.requestId ?? newRequestId());
  return { code, message };
}
