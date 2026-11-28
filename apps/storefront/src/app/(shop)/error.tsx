'use client';

import { Button, EmptyState } from '@hire-stella/ui';
import { CloudOff } from 'lucide-react';
import { useEffect } from 'react';

export interface ShopErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/** Shop error boundary: read functions throw for anything but not-found, and land here. */
export default function ShopError({ error, reset }: ShopErrorProps) {
  useEffect(() => {
    console.error('Shop page failed to render', { message: error.message, digest: error.digest });
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] items-center justify-center px-4 py-16">
      <EmptyState
        icon={<CloudOff strokeWidth={1.5} aria-hidden />}
        title="This page didn't load"
        description="Something went wrong on our side. Try again, and if it keeps happening, come back in a few minutes."
        action={
          <Button variant="secondary" density="product" onClick={reset}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
