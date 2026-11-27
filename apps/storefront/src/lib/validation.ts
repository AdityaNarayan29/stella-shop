import { z } from 'zod';

/**
 * Shared field rules and their copy (pure, isomorphic). Client forms pass the validators to HireStella `useForm`
 * rules (they match its `Validator` signature); Server Actions use the zod schemas. Copy says how to fix the problem.
 */

export const PASSWORD_MIN_LENGTH = 8;

export const VALIDATION_MESSAGES = {
  required: 'Fill in this field.',
  email: 'Enter a full email address, like name@example.com.',
  uaeMobile: 'Enter a UAE mobile number, like 050 123 4567 or +971 50 123 4567.',
  password: `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`,
} as const;

/** Same shape as HireStella's `Validator`: returns the message to show, or undefined when the value is fine. */
export type FieldValidator = (value: unknown) => string | undefined;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;
/** UAE mobile numbers: 5 then 8 digits after the country code or the trunk 0. */
const UAE_MOBILE_LOCAL = /^5\d{8}$/;
const PHONE_SEPARATORS = /[\s\-(). ]/g;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/**
 * Normalises a UAE mobile number to E.164 ("+9715XXXXXXXX"). Accepts "+971 5X XXX XXXX", "00971…", "971…",
 * "05X XXX XXXX" and "5X XXX XXXX", with spaces, dashes, dots or brackets. Returns null when it is not one.
 */
export function normaliseUaeMobile(value: string): string | null {
  const compact = value.trim().replace(PHONE_SEPARATORS, '');
  let local: string;
  if (compact.startsWith('+971')) local = compact.slice(4);
  else if (compact.startsWith('00971')) local = compact.slice(5);
  else if (compact.startsWith('971')) local = compact.slice(3);
  else if (compact.startsWith('0')) local = compact.slice(1);
  else local = compact;
  return UAE_MOBILE_LOCAL.test(local) ? `+971${local}` : null;
}

export function required(message: string = VALIDATION_MESSAGES.required): FieldValidator {
  return (value) => (text(value) === '' ? message : undefined);
}

/** Empty values pass: combine with `required()` when the field is mandatory. */
export const email: FieldValidator = (value) => {
  const v = text(value);
  return v === '' || isEmail(v) ? undefined : VALIDATION_MESSAGES.email;
};

/** Empty values pass: combine with `required()` when the field is mandatory. */
export const uaeMobile: FieldValidator = (value) => {
  const v = text(value);
  return v === '' || normaliseUaeMobile(v) ? undefined : VALIDATION_MESSAGES.uaeMobile;
};

/** Passwords are not trimmed: spaces count as characters. Empty values fail with the same copy. */
export const password: FieldValidator = (value) =>
  typeof value === 'string' && value.length >= PASSWORD_MIN_LENGTH ? undefined : VALIDATION_MESSAGES.password;

// ---------------------------------------------------------------------------------------------------------------
// zod schemas for Server Actions

export function requiredString(message: string = VALIDATION_MESSAGES.required) {
  return z.string({ error: message }).trim().min(1, { error: message });
}

export const emailSchema = z
  .string({ error: VALIDATION_MESSAGES.email })
  .trim()
  .refine(isEmail, { error: VALIDATION_MESSAGES.email });

/** Required UAE mobile; parses to E.164. */
export const uaeMobileSchema = z.string({ error: VALIDATION_MESSAGES.uaeMobile }).transform((value, ctx) => {
  const normalised = normaliseUaeMobile(value);
  if (normalised === null) {
    ctx.addIssue({ code: 'custom', message: VALIDATION_MESSAGES.uaeMobile });
    return z.NEVER;
  }
  return normalised;
});

/** Optional UAE mobile (e.g. registration): empty or missing parses to undefined, otherwise to E.164. */
export const optionalUaeMobileSchema = z
  .string({ error: VALIDATION_MESSAGES.uaeMobile })
  .optional()
  .transform((value, ctx) => {
    if (value === undefined || value.trim() === '') return undefined;
    const normalised = normaliseUaeMobile(value);
    if (normalised === null) {
      ctx.addIssue({ code: 'custom', message: VALIDATION_MESSAGES.uaeMobile });
      return z.NEVER;
    }
    return normalised;
  });

export const passwordSchema = z
  .string({ error: VALIDATION_MESSAGES.password })
  .min(PASSWORD_MIN_LENGTH, { error: VALIDATION_MESSAGES.password });

/** Turns zod issues into ActionError.fieldErrors (first message per top-level field). */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (key === undefined) continue;
    const name = String(key);
    if (!(name in fieldErrors)) fieldErrors[name] = issue.message;
  }
  return fieldErrors;
}
