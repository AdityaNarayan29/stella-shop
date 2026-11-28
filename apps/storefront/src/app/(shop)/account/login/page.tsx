import { Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/account/LoginForm';
import { redirectIfSignedIn } from '@/lib/auth/guards';
import { safeNextPath } from '@/lib/safe-next';

type SearchParams = Record<string, string | string[] | undefined>;

interface LoginPageProps {
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Sign in', robots: { index: false, follow: false } };
}

/** /account/login (PRD F9): guest-only; signs in and returns to a safe `?next=` path or /account. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  // The guard runs first: a signed-in customer goes to their account before anything renders.
  await redirectIfSignedIn();
  const next = safeNextPath((await searchParams).next) ?? undefined;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12 sm:px-6">
      <Text as="h1" variant="h2" className="font-display">
        Sign in
      </Text>
      <LoginForm next={next} />
      <Text tone="muted">
        New to Stella Shop?{' '}
        <Link
          href={routes.register(next)}
          className="font-medium text-hs-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-hs-signal"
        >
          Create account
        </Link>
      </Text>
    </div>
  );
}
