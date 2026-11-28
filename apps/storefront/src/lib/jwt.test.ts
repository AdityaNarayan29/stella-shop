import { describe, expect, it } from 'vitest';
import { decodeJwtPayload, isJwtUsable } from '@/lib/jwt';

const b64url = (value: string) => Buffer.from(value, 'utf8').toString('base64url');
const token = (payload: unknown) =>
  `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url(JSON.stringify(payload))}.sig`;

describe('decodeJwtPayload', () => {
  it('returns the payload with actor_id from a valid token', () => {
    const payload = decodeJwtPayload(token({ actor_id: 'cus_123', actor_type: 'customer', exp: 2000000000 }));
    expect(payload).toEqual({ actor_id: 'cus_123', actor_type: 'customer', exp: 2000000000 });
    expect(payload?.actor_id).toBe('cus_123');
  });

  it('decodes UTF-8 claims and unpadded base64url', () => {
    expect(decodeJwtPayload(token({ name: 'Zoë ✓', sub: '?>' }))).toEqual({ name: 'Zoë ✓', sub: '?>' });
  });

  it.each([
    ['empty', ''],
    ['single segment', 'abc'],
    ['invalid base64 in payload', 'a.b.c'],
    ['non-base64url characters', `${b64url('{}')}.***.sig`],
    ['payload is not JSON', `${b64url('{}')}.${b64url('not json')}.sig`],
    ['payload is a JSON array', token([1, 2])],
    ['payload is JSON null', token(null)],
    ['payload is a JSON string', token('hello')],
    ['two segments', `${b64url('{}')}.${b64url('{}')}`],
    ['four segments', `${token({})}.extra`],
    ['empty header', `.${b64url('{}')}.sig`],
    ['exp is not a number', token({ exp: '2000000000' })],
    ['actor_id is not a string', token({ actor_id: 42 })],
    ['invalid UTF-8', `${b64url('{}')}.${Buffer.from([0x7b, 0xff, 0x7d]).toString('base64url')}.sig`],
  ])('returns null for %s', (_label, value) => {
    expect(() => decodeJwtPayload(value)).not.toThrow();
    expect(decodeJwtPayload(value)).toBeNull();
  });

  it('returns null rather than throwing for non-string input', () => {
    expect(decodeJwtPayload(undefined as unknown as string)).toBeNull();
  });
});

describe('isJwtUsable', () => {
  const now = 1_800_000_000;

  it('is true for an unexpired token', () => {
    expect(isJwtUsable(token({ actor_id: 'cus_1', exp: now + 60 }), now)).toBe(true);
  });

  it('is false when exp is in the past or exactly now', () => {
    expect(isJwtUsable(token({ actor_id: 'cus_1', exp: now - 1 }), now)).toBe(false);
    expect(isJwtUsable(token({ actor_id: 'cus_1', exp: now }), now)).toBe(false);
  });

  it('is false for a malformed token', () => {
    expect(isJwtUsable('a.b.c', now)).toBe(false);
    expect(isJwtUsable('', now)).toBe(false);
  });

  it('is true for a well-formed token without exp', () => {
    expect(isJwtUsable(token({ actor_id: 'cus_1' }), now)).toBe(true);
  });
});
