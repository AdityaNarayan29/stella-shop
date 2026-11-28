import 'server-only';
import { headers } from 'next/headers';
import { env } from '@/lib/env';

/**
 * Platform-set client IP headers, most trusted first. A raw `x-forwarded-for` is never read: any client can send it,
 * and the backend rate limiter keys sign-in attempts by this IP.
 */
const CLIENT_IP_HEADERS = ['x-vercel-forwarded-for', 'x-real-ip'] as const;

export const CLIENT_IP_HEADER = 'x-stella-client-ip';
export const PROXY_SECRET_HEADER = 'x-stella-proxy-secret';

/** The shopper's IP as the hosting platform reports it (first value, trimmed), or null when none is known. */
export async function getClientIp(): Promise<string | null> {
  const store = await headers();
  for (const name of CLIENT_IP_HEADERS) {
    const first = store.get(name)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return null;
}

/**
 * Headers for `/auth/customer/emailpass*` calls: the client IP plus the shared proxy secret that lets the backend
 * trust it. Both or neither: without a platform client IP the backend falls back to the socket IP.
 */
export async function clientIpHeaders(): Promise<Record<string, string>> {
  const ip = await getClientIp();
  if (ip === null) return {};
  return { [CLIENT_IP_HEADER]: ip, [PROXY_SECRET_HEADER]: env.STOREFRONT_PROXY_SECRET };
}
