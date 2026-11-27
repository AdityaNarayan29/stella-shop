import { type HeaderAccountProps, routes } from '@stella-shop/contracts';
import { UserRound } from 'lucide-react';
import Link from 'next/link';

/**
 * Header slot (props fixed in contracts/src/routes.ts). A link, never an IconButton: IconButton is a `<button>`
 * with no href in @hire-stella/ui 1.0.0. E6 owns this file after E1.
 */
export function HeaderAccount({ customer }: HeaderAccountProps) {
  const href = customer ? routes.account() : routes.login();
  const label = customer ? 'Your account' : 'Sign in';

  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="hs-iconbtn hs-iconbtn--ghost hs-iconbtn--md"
    >
      <UserRound strokeWidth={1.5} aria-hidden />
    </Link>
  );
}
