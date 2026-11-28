'use client';

import { Alert, Button } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { logout } from '@/lib/data/customer-actions';

/**
 * Signs the customer out through the logout Server Action, then goes home and refreshes so the header and bag
 * render signed out. Disabled with a loader while pending (no double submits).
 */
export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onClick = () => {
    setError(null);
    startTransition(async () => {
      const result = await logout();
      if (result.ok) {
        router.push(routes.home());
        router.refresh();
      } else {
        setError(result.error.message);
      }
    });
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="secondary" density="product" onClick={onClick} disabled={pending} loading={pending}>
        Sign out
      </Button>
      {error && <Alert tone="signal">{error}</Alert>}
    </div>
  );
}
