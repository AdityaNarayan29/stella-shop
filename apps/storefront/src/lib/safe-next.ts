/**
 * Validates a `?next=` value for post-sign-in redirects (pure, isomorphic). Only same-origin relative paths pass:
 * they start with a single '/', are not protocol-relative ('//host' or '/\host'), carry no control characters
 * (browsers strip tabs and newlines, which could turn '/\t/host' into '//host') and stay within 512 characters.
 */
export const SAFE_NEXT_MAX_LENGTH = 512;

const PROBE_ORIGIN = 'http://stella.invalid';

function hasControlCharacter(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function safeNextPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (value.length === 0 || value.length > SAFE_NEXT_MAX_LENGTH) return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  if (hasControlCharacter(value)) return null;
  try {
    if (new URL(value, PROBE_ORIGIN).origin !== PROBE_ORIGIN) return null;
  } catch {
    return null;
  }
  return value;
}
