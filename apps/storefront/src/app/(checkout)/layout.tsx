import { Logo, Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Minimal checkout shell (route map layout 'checkout', PRD F6): logo home link and "Back to bag", no search,
 * category menu or footer. Theme and fonts come from the root layout.
 */
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bg-hs-surface border-hs-border border-b">
        <div className="mx-auto flex max-w-[var(--hs-content-max)] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href={routes.home()}
            className="rounded-hs-button flex shrink-0 items-center gap-2 focus-visible:outline-2 focus-visible:outline-hs-signal"
          >
            <Logo variant="symbol" surface="auto" width={32} alt="" aria-hidden />
            <Text as="span" variant="h4" className="font-display whitespace-nowrap">
              Stella Shop
            </Text>
          </Link>
          <Link href={routes.cart()} className="hs-btn hs-btn--tertiary hs-btn--product">
            <span className="hs-btn__label">Back to bag</span>
          </Link>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
