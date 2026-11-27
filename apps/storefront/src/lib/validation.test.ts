import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  email,
  emailSchema,
  isEmail,
  normaliseUaeMobile,
  optionalUaeMobileSchema,
  password,
  passwordSchema,
  required,
  requiredString,
  toFieldErrors,
  uaeMobile,
  uaeMobileSchema,
  VALIDATION_MESSAGES,
} from './validation';

const VALID_EMAILS = [
  'name@example.com',
  'first.last+bag@sub.example.ae',
  '  shopper@stella.test  ',
  'A@B.CO',
];
const INVALID_EMAILS = [
  'name',
  'name@',
  '@example.com',
  'name@example',
  'name@example.c',
  'na me@example.com',
  'a@.com',
];

const VALID_MOBILES: [string, string][] = [
  ['+971501234567', '+971501234567'],
  ['+971 50 123 4567', '+971501234567'],
  ['0501234567', '+971501234567'],
  ['050 123 4567', '+971501234567'],
  ['055-987-6543', '+971559876543'],
  ['00971 58 000 1111', '+971580001111'],
  ['971521234567', '+971521234567'],
  ['521234567', '+971521234567'],
  ['(050) 123.4567', '+971501234567'],
];
const INVALID_MOBILES = [
  '042345678', // Dubai landline
  '+97142345678',
  '050123456', // one digit short
  '05012345678', // one digit long
  '+971 40 123 4567',
  '+966501234567', // Saudi
  '05O1234567', // letter O
  'abc',
];

describe('required', () => {
  it('accepts non-empty values', () => {
    expect(required()('Aisha')).toBeUndefined();
  });
  it.each(['', '   ', undefined, null, 3])('rejects %j with copy that says what to do', (value) => {
    expect(required()(value)).toBe(VALIDATION_MESSAGES.required);
  });
  it('uses a field-specific message when given', () => {
    expect(required('Enter your first name.')('')).toBe('Enter your first name.');
  });
  it('zod: requiredString trims and rejects blanks', () => {
    expect(requiredString().parse('  Al Barsha ')).toBe('Al Barsha');
    const result = requiredString('Enter your area or city.').safeParse('   ');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Enter your area or city.');
    expect(requiredString().safeParse(undefined).error?.issues[0]?.message).toBe(
      VALIDATION_MESSAGES.required,
    );
  });
});

describe('email', () => {
  it.each(VALID_EMAILS)('accepts %j', (value) => {
    expect(isEmail(value)).toBe(true);
    expect(email(value)).toBeUndefined();
    expect(emailSchema.parse(value)).toBe(value.trim());
  });
  it.each(INVALID_EMAILS)('rejects %j', (value) => {
    expect(isEmail(value)).toBe(false);
    expect(email(value)).toBe('Enter a full email address, like name@example.com.');
    expect(emailSchema.safeParse(value).error?.issues[0]?.message).toBe(VALIDATION_MESSAGES.email);
  });
  it('leaves emptiness to required()', () => {
    expect(email('')).toBeUndefined();
    expect(emailSchema.safeParse('').success).toBe(false);
  });
});

describe('UAE mobile', () => {
  it.each(VALID_MOBILES)('accepts %j and normalises it to %s', (input, e164) => {
    expect(normaliseUaeMobile(input)).toBe(e164);
    expect(uaeMobile(input)).toBeUndefined();
    expect(uaeMobileSchema.parse(input)).toBe(e164);
    expect(optionalUaeMobileSchema.parse(input)).toBe(e164);
  });
  it.each(INVALID_MOBILES)('rejects %j', (input) => {
    expect(normaliseUaeMobile(input)).toBeNull();
    expect(uaeMobile(input)).toBe('Enter a UAE mobile number, like 050 123 4567 or +971 50 123 4567.');
    expect(uaeMobileSchema.safeParse(input).error?.issues[0]?.message).toBe(VALIDATION_MESSAGES.uaeMobile);
    expect(optionalUaeMobileSchema.safeParse(input).success).toBe(false);
  });
  it('required mobile rejects empty; optional mobile turns empty into undefined', () => {
    expect(uaeMobileSchema.safeParse('').success).toBe(false);
    expect(optionalUaeMobileSchema.parse('')).toBeUndefined();
    expect(optionalUaeMobileSchema.parse('  ')).toBeUndefined();
    expect(optionalUaeMobileSchema.parse(undefined)).toBeUndefined();
  });
});

describe('password', () => {
  it.each(['12345678', 'correct horse', 'p@ssw0rd!'])('accepts %j', (value) => {
    expect(password(value)).toBeUndefined();
    expect(passwordSchema.parse(value)).toBe(value);
  });
  it.each(['', '1234567', 'short', undefined])('rejects %j', (value) => {
    expect(password(value)).toBe('Use at least 8 characters for your password.');
    expect(passwordSchema.safeParse(value).error?.issues[0]?.message).toBe(VALIDATION_MESSAGES.password);
  });
});

describe('toFieldErrors', () => {
  it('maps the first issue per field to fieldErrors', () => {
    const schema = z.object({ email: emailSchema, password: passwordSchema, phone: optionalUaeMobileSchema });
    const result = schema.safeParse({ email: 'nope', password: '123', phone: '04 234 5678' });
    expect(result.success).toBe(false);
    expect(toFieldErrors(result.error as z.ZodError)).toEqual({
      email: VALIDATION_MESSAGES.email,
      password: VALIDATION_MESSAGES.password,
      phone: VALIDATION_MESSAGES.uaeMobile,
    });
  });
});
