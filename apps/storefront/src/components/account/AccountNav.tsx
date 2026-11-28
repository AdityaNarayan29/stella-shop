import { routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { SignOutButton } from '@/components/account/SignOutButton';

export type AccountNavItem = 'overview' | 'orders';

export interface AccountNavProps {
  current: AccountNavItem;
}

const ITEMS: Array<{ key: AccountNavItem; label: string; href: string }> = [
  { key: 'overview', label: 'Overview', href: routes.account() },
  { key: 'orders', label: 'Orders', href: routes.orders() },
];

/** Account section navigation: links (never buttons) plus the sign-out button beside them, not inside. */
export function AccountNav({ current }: AccountNavProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label="Account">
        <ul className="flex gap-2">
          {ITEMS.map((item) => {
            const active = item.key === current;
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'rounded-hs-button bg-hs-surface-2 text-hs-text inline-flex px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-hs-signal'
                      : 'rounded-hs-button text-hs-text-muted hover:text-hs-text inline-flex px-4 py-2 focus-visible:outline-2 focus-visible:outline-hs-signal'
                  }
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <SignOutButton />
    </div>
  );
}
