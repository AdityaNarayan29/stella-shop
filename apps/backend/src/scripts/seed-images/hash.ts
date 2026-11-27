import { createHash } from 'node:crypto';

/** FNV-1a 32-bit hash: stable across runs and platforms, for deriving image parameters from a handle. */
export function hash32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A number in [0, 1) derived from `input`; the seeded stand-in for Math.random(). */
export function unit(input: string): number {
  return hash32(input) / 0x100000000;
}

/** JSON with object keys sorted at every level, so equal inputs always serialise the same way. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}
