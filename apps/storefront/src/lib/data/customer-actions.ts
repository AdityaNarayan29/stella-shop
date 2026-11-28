'use server';
import 'server-only';
import {
  type ActionError,
  type ActionErrorCode,
  type ActionResult,
  type CustomerView,
  ERROR_MAPPING,
  type Login,
  type Logout,
  type Register,
} from '@stella-shop/contracts';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { decodeJwtPayload } from '@/lib/jwt';
import { clientIpHeaders } from '@/lib/medusa/client-ip';
import {
  deleteAuthToken,
  deleteCartId,
  deleteLastOrderId,
  getCartId,
  setAuthToken,
} from '@/lib/medusa/cookies';
import { toActionError } from '@/lib/medusa/errors';
import { type MedusaCustomer, toCustomerView } from '@/lib/medusa/mappers/customer';
import { sdk } from '@/lib/medusa/sdk';
import {
  emailSchema,
  optionalUaeMobileSchema,
  passwordSchema,
  requiredString,
  toFieldErrors,
  VALIDATION_MESSAGES,
} from '@/lib/validation';

const AUTH_LOGIN_PATH = '/auth/customer/emailpass';
const AUTH_REGISTER_PATH = '/auth/customer/emailpass/register';
/** Medusa 2.23.1 answers a register for a known email with 401 and this message (see the identity-exists fixture). */
const IDENTITY_EXISTS_MESSAGE = 'identity with email already exists';

const loginSchema = z.object({
  email: emailSchema,
  // Not trimmed and no minimum length: older passwords must still sign in.
  password: z.string({ error: VALIDATION_MESSAGES.required }).min(1, { error: VALIDATION_MESSAGES.required }),
});

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  first_name: requiredString(),
  last_name: requiredString(),
  phone: optionalUaeMobileSchema,
});

type Profile = z.infer<typeof registerSchema>;

type Step<T> = { ok: true; data: T } | { ok: false; error: ActionError };

/** The contract copy for a code (first ERROR_MAPPING row with that code). */
function contractError(code: ActionErrorCode): ActionError {
  const row = ERROR_MAPPING.find((r) => r.code === code);
  return { code, message: row?.message ?? '' };
}

function validationError(error: z.ZodError): ActionError {
  return { ...contractError('validation'), fieldErrors: toFieldErrors(error) };
}

function fail<T>(error: ActionError): ActionResult<T> {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function bearer(token: string): { authorization: string } {
  return { authorization: `Bearer ${token}` };
}

/** True when a register call failed because the auth identity already exists. */
function isIdentityExists(err: unknown, mapped: ActionError): boolean {
  if (mapped.code === 'email_taken') return true;
  const message = isRecord(err) && typeof err.message === 'string' ? err.message : '';
  return isRecord(err) && err.status === 401 && message.toLowerCase().includes(IDENTITY_EXISTS_MESSAGE);
}

/** POSTs to an emailpass auth route with the client IP headers; resolves to the token or throws. */
async function postAuth(path: string, body: { email: string; password: string }): Promise<string> {
  const response = await sdk.client.fetch<unknown>(path, {
    method: 'POST',
    body,
    headers: await clientIpHeaders(),
  });
  const token = isRecord(response) ? response.token : undefined;
  if (typeof token !== 'string' || token === '') throw new Error(`${path} answered without a token.`);
  return token;
}

async function authenticate(email: string, password: string): Promise<Step<string>> {
  try {
    return { ok: true, data: await postAuth(AUTH_LOGIN_PATH, { email, password }) };
  } catch (err) {
    return { ok: false, error: toActionError(err) };
  }
}

async function createCustomer(token: string, profile: Profile): Promise<Step<null>> {
  try {
    await sdk.client.fetch('/store/customers', {
      method: 'POST',
      headers: bearer(token),
      body: {
        email: profile.email,
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone,
      },
    });
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: toActionError(err) };
  }
}

async function fetchCustomer(token: string): Promise<Step<CustomerView>> {
  try {
    const { customer } = await sdk.client.fetch<{ customer: MedusaCustomer }>('/store/customers/me', {
      headers: bearer(token),
      cache: 'no-store',
    });
    return { ok: true, data: toCustomerView(customer) };
  } catch (err) {
    return { ok: false, error: toActionError(err) };
  }
}

/**
 * Moves the current bag to the signed-in customer. Never fails sign-in: a missing or completed cart drops the cookie,
 * anything else is ignored (toActionError logs unmapped failures).
 */
async function transferCart(token: string): Promise<void> {
  const cartId = await getCartId();
  if (!cartId) return;
  try {
    await sdk.client.fetch(`/store/carts/${encodeURIComponent(cartId)}/customer`, {
      method: 'POST',
      headers: bearer(token),
    });
  } catch (err) {
    const { code } = toActionError(err);
    if (code === 'cart_missing' || code === 'not_found') await deleteCartId();
  }
}

/**
 * Signs in with email + password: token, customer, then (only once both succeeded) the session cookie, the cart
 * transfer and the layout revalidation for the header.
 */
async function signIn(email: string, password: string): Promise<ActionResult<CustomerView>> {
  const auth = await authenticate(email, password);
  if (!auth.ok) return fail(auth.error);
  const customer = await fetchCustomer(auth.data);
  if (!customer.ok) return fail(customer.error);
  await setAuthToken(auth.data);
  await transferCart(auth.data);
  revalidatePath('/', 'layout');
  return { ok: true, data: customer.data };
}

/**
 * The identity exists. Either a real account (wrong password, or a token with an actor) → email_taken, or a register
 * that failed after creating the identity (token without actor_id) → create the customer and sign in.
 */
async function recoverRegistration(profile: Profile): Promise<ActionResult<CustomerView>> {
  const auth = await authenticate(profile.email, profile.password);
  if (!auth.ok) {
    return fail(auth.error.code === 'invalid_credentials' ? contractError('email_taken') : auth.error);
  }
  if (decodeJwtPayload(auth.data)?.actor_id) return fail(contractError('email_taken'));
  const created = await createCustomer(auth.data, profile);
  if (!created.ok) return fail(created.error);
  return signIn(profile.email, profile.password);
}

export const login: Login = async (input) => {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail(validationError(parsed.error));
  return signIn(parsed.data.email, parsed.data.password);
};

export const register: Register = async (input) => {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return fail(validationError(parsed.error));
  const profile = parsed.data;

  let registrationToken: string;
  try {
    registrationToken = await postAuth(AUTH_REGISTER_PATH, {
      email: profile.email,
      password: profile.password,
    });
  } catch (err) {
    const error = toActionError(err);
    if (isIdentityExists(err, error)) return recoverRegistration(profile);
    return fail(error);
  }

  const created = await createCustomer(registrationToken, profile);
  if (!created.ok) return fail(created.error);
  return signIn(profile.email, profile.password);
};

/** Signs out and empties the bag on this browser. No redirect here: SignOutButton navigates. */
export const logout: Logout = async () => {
  await deleteAuthToken();
  await deleteCartId();
  await deleteLastOrderId();
  revalidatePath('/', 'layout');
  return { ok: true, data: null };
};
