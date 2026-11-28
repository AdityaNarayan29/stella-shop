import { describe, expect, it } from 'vitest';
import { SAFE_NEXT_MAX_LENGTH, safeNextPath } from '@/lib/safe-next';

describe('safeNextPath', () => {
  it.each(['/checkout', '/account/orders?page=2', '/', '/p/halo-buds-pro#reviews', '/search?q=a%2F%2Fb'])(
    'accepts the same-origin path %s unchanged',
    (value) => {
      expect(safeNextPath(value)).toBe(value);
    },
  );

  it.each([
    ['an absolute URL', 'https://evil.test'],
    ['a protocol-relative URL', '//evil.test'],
    ['a backslash protocol-relative URL', '/\\evil.test'],
    ['a relative path without a leading slash', 'checkout'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a tab that browsers strip into //', '/\t/evil.test'],
    ['a newline', '/account\n'],
    ['an empty string', ''],
    ['a path over the length limit', `/${'a'.repeat(SAFE_NEXT_MAX_LENGTH)}`],
  ])('rejects %s', (_label, value) => {
    expect(safeNextPath(value)).toBeNull();
  });

  it('accepts a path of exactly the maximum length', () => {
    const value = `/${'a'.repeat(SAFE_NEXT_MAX_LENGTH - 1)}`;
    expect(safeNextPath(value)).toBe(value);
  });

  it.each([undefined, null, 42, ['/checkout'], { path: '/checkout' }])(
    'rejects the non-string %j',
    (value) => {
      expect(safeNextPath(value)).toBeNull();
    },
  );
});
