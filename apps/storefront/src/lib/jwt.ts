/**
 * Edge-safe JWT payload reading. No signature check: the backend verifies the token on every request; this is only
 * for cheap routing decisions (the /account proxy guard) and reading claims such as `actor_id` in server code.
 * Pure and isomorphic (atob + TextDecoder only, no Node APIs). Never throws.
 */
export type JwtPayload = { exp?: number; actor_id?: string; [k: string]: unknown };

const BASE64URL = /^[A-Za-z0-9_-]+$/;

function decodeBase64Url(segment: string): string | null {
  if (!BASE64URL.test(segment) || segment.length % 4 === 1) return null;
  const base64 = segment
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(segment.length / 4) * 4, '=');
  try {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Decodes the payload (middle segment) of a compact JWT. Null when the token or its claims are malformed. */
export function decodeJwtPayload(token: string): JwtPayload | null {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) return null;
  const json = decodeBase64Url(parts[1]);
  if (json === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const payload = parsed as Record<string, unknown>;
  if ('exp' in payload && (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp))) return null;
  if ('actor_id' in payload && typeof payload.actor_id !== 'string') return null;
  return payload as JwtPayload;
}

/** True when the token decodes and has not expired (`exp` is a Unix time in seconds and must be after now). */
export function isJwtUsable(token: string, nowSeconds: number): boolean {
  const payload = decodeJwtPayload(token);
  if (payload === null) return false;
  return payload.exp === undefined || payload.exp > nowSeconds;
}
