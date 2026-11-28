import { Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/account/RegisterForm';
import { redirectIfSignedIn } from '@/lib/auth/guards';
import { safeNextPath } from '@/lib/safe-next';

type SearchParams = Record<string, string | string[] | undefined>;

interface RegisterPageProps {
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Create account', robots: { index: false, follow: false } };
}

/** /account/register (PRD F9): guest-only; creates the account, signs in and returns to `?next=` or /account. */
export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  // The guard runs first: a signed-in customer goes to their account before anything renders.
  await redirectIfSignedIn();
  const next = safeNextPath((await searchParams).next) ?? undefined;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12 sm:px-6">
      <Text as="h1" variant="h2" className="font-display">
        Create your account
      </Text>
      <RegisterForm next={next} />
      <Text tone="muted">
        Already have an account?{' '}
        <Link
          href={routes.login(next)}
          className="font-medium text-hs-text underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-hs-signal"
        >
          Sign in
        </Link>
      </Text>
    </div>
  );
}
