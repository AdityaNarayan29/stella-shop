import { type AddressInput, type Emirate, UAE_EMIRATES } from '@stella-shop/contracts';
import { z } from 'zod';
import { emailSchema, requiredString, uaeMobileSchema } from '@/lib/validation';

/**
 * zod rules for the checkout step actions (pure, isomorphic). Server Actions parse with these and turn failures into
 * ActionError.fieldErrors with `toFieldErrors` from @/lib/validation, keyed by the input field names.
 */

export const CHECKOUT_MESSAGES = {
  emirate: 'Choose your emirate.',
} as const;

/** Contact step: `{ email }`. */
export const checkoutEmailSchema = z.object({ email: emailSchema });

function isEmirate(value: string): value is Emirate {
  return (UAE_EMIRATES as readonly string[]).includes(value);
}

const emirateSchema = z
  .string({ error: CHECKOUT_MESSAGES.emirate })
  .trim()
  .refine(isEmirate, { error: CHECKOUT_MESSAGES.emirate })
  .transform((value) => value as Emirate);

/**
 * Address step. Parses to a contract `AddressInput`: the phone is normalised to E.164, address_2 defaults to '',
 * and country_code / postal_code are forced to the UAE values whatever the client sends.
 */
export const checkoutAddressSchema = z
  .object({
    first_name: requiredString(),
    last_name: requiredString(),
    phone: uaeMobileSchema,
    address_1: requiredString(),
    address_2: z
      .string()
      .trim()
      .optional()
      .transform((value) => value ?? ''),
    city: requiredString(),
    province: emirateSchema,
    country_code: z.unknown().optional(),
    postal_code: z.unknown().optional(),
  })
  .transform(
    (value): AddressInput => ({
      first_name: value.first_name,
      last_name: value.last_name,
      phone: value.phone,
      address_1: value.address_1,
      address_2: value.address_2,
      city: value.city,
      province: value.province,
      country_code: 'ae',
      postal_code: '',
    }),
  );

export type CheckoutEmailInput = z.input<typeof checkoutEmailSchema>;
export type CheckoutAddressFormInput = z.input<typeof checkoutAddressSchema>;
