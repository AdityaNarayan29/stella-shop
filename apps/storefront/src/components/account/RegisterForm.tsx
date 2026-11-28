'use client';

import { Alert, Button, FormActions, FormSection, Input, useForm } from '@hire-stella/ui';
import { type ActionError, routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { register } from '@/lib/data/customer-actions';
import { email, PASSWORD_MIN_LENGTH, password, required, uaeMobile } from '@/lib/validation';

type RegisterValues = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
};

/** Mirrors the register action's zod schema: required names, email, password length, optional UAE mobile. */
const RULES = {
  first_name: [required()],
  last_name: [required()],
  email: [required(), email],
  password: [required(), password],
  phone: [uaeMobile],
};

const SIGN_IN_INSTEAD = 'Sign in instead.';

interface RegisterFormProps {
  /** Safe same-origin path to return to after registering (already checked with safeNextPath). */
  next?: string;
}

const linkClass =
  'font-medium text-hs-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-hs-signal';

/** The error alert; email_taken turns its "Sign in instead." into a link to sign in (keeping `next`). */
function ErrorAlert({ error, next }: { error: ActionError; next?: string }) {
  if (error.code !== 'email_taken') return <Alert tone="signal">{error.message}</Alert>;
  const lead = error.message.endsWith(SIGN_IN_INSTEAD)
    ? error.message.slice(0, -SIGN_IN_INSTEAD.length)
    : `${error.message} `;
  return (
    <Alert tone="signal">
      {lead}
      <Link href={routes.login(next)} className={linkClass}>
        Sign in instead
      </Link>
      .
    </Alert>
  );
}

/**
 * Account registration (PRD F9). Client rules mirror the server; the register Server Action runs in a transition
 * and, on success, the customer is signed in, so the page is replaced with `next` (or /account) and refreshed.
 */
export function RegisterForm({ next }: RegisterFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);

  const form = useForm<RegisterValues>({
    initial: { first_name: '', last_name: '', email: '', password: '', phone: '' },
    rules: RULES,
    onSubmit: (values) => {
      if (pending) return;
      setError(null);
      startTransition(async () => {
        const phone = values.phone.trim();
        const result = await register({
          first_name: values.first_name.trim(),
          last_name: values.last_name.trim(),
          email: values.email.trim(),
          password: values.password,
          ...(phone ? { phone } : {}),
        });
        if (result.ok) {
          router.replace(next ?? routes.account());
          router.refresh();
          return;
        }
        setError(result.error);
      });
    },
  });

  const bind = (name: keyof RegisterValues) => {
    const field = form.field(name);
    return { ...field, error: field.error ?? error?.fieldErrors?.[name] };
  };

  return (
    <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-4">
      {error && <ErrorAlert error={error} next={next} />}
      <FormSection columns={2}>
        <Input label="First name" autoComplete="given-name" {...bind('first_name')} />
        <Input label="Last name" autoComplete="family-name" {...bind('last_name')} />
      </FormSection>
      <Input label="Email" type="email" autoComplete="email" {...bind('email')} />
      <Input
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters`}
        {...bind('password')}
      />
      <Input label="Mobile (optional)" type="tel" autoComplete="tel" {...bind('phone')} />
      <FormActions>
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={pending}
          loading={pending}
        >
          Create account
        </Button>
      </FormActions>
    </form>
  );
}
