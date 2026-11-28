import { E2E_BACKEND_URL, publishableKey } from './env';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  /** Bearer token (customer or admin JWT). */
  token?: string;
  /** Adds x-publishable-api-key (Store API). */
  store?: boolean;
}

/** JSON request to the backend under test. Throws with the status and body on any non-2xx answer. */
export async function backendRequest<T>(pathname: string, options: RequestOptions = {}): Promise<T> {
  const { method = options.body === undefined ? 'GET' : 'POST', body, token, store = false } = options;
  const headers: Record<string, string> = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  if (store) headers['x-publishable-api-key'] = publishableKey();

  const response = await fetch(new URL(pathname, E2E_BACKEND_URL), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${method} ${pathname} failed with ${response.status}: ${text.slice(0, 500)}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

/** Store API request (publishable key always set). */
export function storeRequest<T>(pathname: string, options: Omit<RequestOptions, 'store'> = {}): Promise<T> {
  return backendRequest<T>(pathname, { ...options, store: true });
}
