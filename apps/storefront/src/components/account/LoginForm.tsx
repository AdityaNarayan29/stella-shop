'use client';

import { Alert, Button, FormActions, Input, useForm } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { login } from '@/lib/data/customer-actions';
import { email, required } from '@/lib/validation';

type LoginValues = { email: string; password: string };

const RULES = {
  email: [required(), email],
  password: [required()],
};

interface LoginFormProps {
  /** Safe same-origin path to return to after signing in (already checked with safeNextPath). */
  next?: string;
}

/**
 * Email + password sign-in (PRD F9). Calls the login Server Action in a transition; on success replaces the page
 * with `next` (or /account) and refreshes so the header renders signed in. Wrong credentials clear the password.
 */
export function LoginForm({ next }: LoginFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const form = useForm<LoginValues>({
    initial: { email: '', password: '' },
    rules: RULES,
    onSubmit: (values) => {
      if (pending) return;
      setError(null);
      setFieldErrors({});
      startTransition(async () => {
        const result = await login({ email: values.email.trim(), password: values.password });
        if (result.ok) {
          router.replace(next ?? routes.account());
          router.refresh();
          return;
        }
        setError(result.error.message);
        setFieldErrors(result.error.fieldErrors ?? {});
        if (result.error.code === 'invalid_credentials') form.setValue('password', '');
      });
    },
  });

  const bind = (name: keyof LoginValues) => {
    const field = form.field(name);
    return { ...field, error: field.error ?? fieldErrors[name] };
  };

  return (
    <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-4">
      {error && <Alert tone="signal">{error}</Alert>}
      <Input label="Email" type="email" autoComplete="email" {...bind('email')} />
      <Input label="Password" type="password" autoComplete="current-password" {...bind('password')} />
      <FormActions>
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={pending}
          loading={pending}
        >
          Sign in
        </Button>
      </FormActions>
    </form>
  );
}
