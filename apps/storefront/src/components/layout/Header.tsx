import { Logo, Text } from '@hire-stella/ui';
import { type CategoryNode, type CustomerView, routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { CategoriesMenu } from './CategoriesMenu';
import { HeaderAccount } from './HeaderAccount';
import { HeaderBag } from './HeaderBag';
import { SearchField } from './SearchField';

export interface HeaderProps {
  categories: CategoryNode[];
  customer: CustomerView | null;
  itemCount: number;
}

/**
 * Shop header (E1 only; see the Shell comment in contracts/src/routes.ts). Later epics change only the
 * HeaderAccount and HeaderBag slot files, never this one.
 */
export function Header({ categories, customer, itemCount }: HeaderProps) {
  return (
    <header className="bg-hs-surface border-hs-border border-b">
      <div className="mx-auto flex max-w-[var(--hs-content-max)] flex-wrap items-center gap-x-2 gap-y-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-x-6 lg:px-8">
        <Link
          href={routes.home()}
          className="rounded-hs-button flex shrink-0 items-center gap-2 focus-visible:outline-2 focus-visible:outline-hs-signal"
        >
          <Logo variant="symbol" surface="auto" width={32} alt="" aria-hidden />
          <Text as="span" variant="h4" className="font-display whitespace-nowrap">
            Stella Shop
          </Text>
        </Link>
        <CategoriesMenu categories={categories} />
        <div className="order-last w-full lg:order-none lg:max-w-xl lg:flex-1">
          <SearchField />
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <HeaderAccount customer={customer} />
          <HeaderBag itemCount={itemCount} />
        </div>
      </div>
    </header>
  );
}
