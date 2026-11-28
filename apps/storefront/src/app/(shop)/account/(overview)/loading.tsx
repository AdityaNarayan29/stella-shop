import { Skeleton } from '@hire-stella/ui';

/** Placeholder shaped like /account: greeting, email, account nav and three order rows. */
export default function AccountLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only">Loading your account</span>
      <div className="flex flex-col gap-2">
        <Skeleton width="min(16rem, 70%)" height={36} />
        <Skeleton width="min(14rem, 60%)" height={20} />
      </div>
      <div className="flex gap-2">
        <Skeleton width={96} height={40} />
        <Skeleton width={80} height={40} />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton width={160} height={24} />
        <ul className="flex flex-col gap-3">
          {[0, 1, 2].map((row) => (
            <li key={row} data-testid="account-order-skeleton">
              <Skeleton height={76} radius="var(--hs-radius-card, 12px)" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
