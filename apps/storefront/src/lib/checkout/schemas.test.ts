import { describe, expect, it } from 'vitest';
import { toFieldErrors, VALIDATION_MESSAGES } from '@/lib/validation';
import { checkoutAddressSchema, checkoutEmailSchema } from './schemas';

const validAddress = {
  first_name: 'Layla',
  last_name: 'Haddad',
  phone: '0501234567',
  address_1: 'Marina Walk 12',
  city: 'Dubai Marina',
  province: 'Dubai',
};

function fieldErrorsOf(input: unknown): Record<string, string> {
  const result = checkoutAddressSchema.safeParse(input);
  if (result.success) throw new Error('expected the address to be rejected');
  return toFieldErrors(result.error);
}

describe('checkoutAddressSchema', () => {
  it("accepts '05…', normalises the phone and fills the UAE defaults", () => {
    expect(checkoutAddressSchema.parse(validAddress)).toEqual({
      first_name: 'Layla',
      last_name: 'Haddad',
      phone: '+971501234567',
      address_1: 'Marina Walk 12',
      address_2: '',
      city: 'Dubai Marina',
      province: 'Dubai',
      country_code: 'ae',
      postal_code: '',
    });
  });

  it("normalises '+971 5X …' and forces country_code and postal_code whatever the client sends", () => {
    const parsed = checkoutAddressSchema.parse({
      ...validAddress,
      phone: '+971 55 765 4321',
      address_2: ' Villa 4 ',
      country_code: 'gb',
      postal_code: 'SW1A 1AA',
    });
    expect(parsed).toMatchObject({
      phone: '+971557654321',
      address_2: 'Villa 4',
      country_code: 'ae',
      postal_code: '',
    });
  });

  it('accepts every emirate', () => {
    for (const province of [
      'Abu Dhabi',
      'Dubai',
      'Sharjah',
      'Ajman',
      'Umm Al Quwain',
      'Ras Al Khaimah',
      'Fujairah',
    ]) {
      expect(checkoutAddressSchema.safeParse({ ...validAddress, province }).success).toBe(true);
    }
  });

  it('rejects an emirate outside UAE_EMIRATES', () => {
    expect(fieldErrorsOf({ ...validAddress, province: 'Muscat' })).toEqual({
      province: 'Choose your emirate.',
    });
    expect(fieldErrorsOf({ ...validAddress, province: undefined })).toEqual({
      province: 'Choose your emirate.',
    });
  });

  it('rejects an empty first name', () => {
    expect(fieldErrorsOf({ ...validAddress, first_name: '   ' })).toEqual({
      first_name: VALIDATION_MESSAGES.required,
    });
  });

  it('rejects a non-UAE phone', () => {
    expect(fieldErrorsOf({ ...validAddress, phone: '+44 7700 900123' })).toEqual({
      phone: VALIDATION_MESSAGES.uaeMobile,
    });
  });

  it('reports every missing required field under its AddressInput key', () => {
    expect(fieldErrorsOf({})).toEqual({
      first_name: VALIDATION_MESSAGES.required,
      last_name: VALIDATION_MESSAGES.required,
      phone: VALIDATION_MESSAGES.uaeMobile,
      address_1: VALIDATION_MESSAGES.required,
      city: VALIDATION_MESSAGES.required,
      province: 'Choose your emirate.',
    });
  });
});

describe('checkoutEmailSchema', () => {
  it('accepts and trims a full email address', () => {
    expect(checkoutEmailSchema.parse({ email: ' layla@stella.test ' })).toEqual({
      email: 'layla@stella.test',
    });
  });

  it("rejects 'name@' with the email copy", () => {
    const result = checkoutEmailSchema.safeParse({ email: 'name@' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error)).toEqual({
        email: 'Enter a full email address, like name@example.com.',
      });
    }
  });
});
