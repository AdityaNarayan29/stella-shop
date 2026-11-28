import { EmptyState } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false },
};

/** Root 404 (unknown paths and every notFound() call). Responds with HTTP 404. */
export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-1 items-center justify-center px-4 py-16">
      <EmptyState
        icon={<SearchX strokeWidth={1.5} aria-hidden />}
        title="We can't find that page"
        description="The link may be old or mistyped. Check the address, or head back to the home page."
        action={
          <Link href={routes.home()} className="hs-btn hs-btn--secondary hs-btn--product">
            Go to the home page
          </Link>
        }
      />
    </div>
  );
}
