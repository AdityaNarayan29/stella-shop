import { describe, expect, it } from 'vitest';
import { formatDate } from './date';

describe('formatDate', () => {
  it('formats a Dubai daytime timestamp as day, short month and year', () => {
    expect(formatDate('2026-11-28T08:15:00.000Z')).toBe('28 Nov 2026');
  });

  it('uses Dubai time: a UTC-evening timestamp is already the next day', () => {
    expect(formatDate('2026-11-28T21:30:00.000Z')).toBe('29 Nov 2026');
  });

  it('keeps the same day just before Dubai midnight', () => {
    expect(formatDate('2026-11-28T19:59:59.000Z')).toBe('28 Nov 2026');
  });

  it('accepts timestamps with an offset', () => {
    expect(formatDate('2026-01-05T23:30:00-05:00')).toBe('6 Jan 2026');
  });

  it('uses plain spaces only', () => {
    expect(formatDate('2026-11-28T08:15:00.000Z')).toMatch(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/);
  });

  it('returns an unparsable value unchanged instead of throwing', () => {
    expect(formatDate('not a date')).toBe('not a date');
  });
});
