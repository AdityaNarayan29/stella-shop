import { Skeleton } from '@hire-stella/ui';

/** Placeholder shaped like /cart: heading, three bag lines and the summary beside them from 1024 px. */
export default function CartLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only">Loading your bag</span>
      <Skeleton width="min(12rem, 60%)" height={36} />
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <ul className="flex flex-col">
          {[0, 1, 2].map((row) => (
            <li key={row} data-testid="cart-line-skeleton" className="flex gap-4 py-4">
              <Skeleton width={96} height={96} radius="var(--hs-radius-card, 12px)" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton width="min(14rem, 70%)" height={20} />
                <Skeleton width="min(8rem, 40%)" height={16} />
                <Skeleton width={144} height={40} />
              </div>
            </li>
          ))}
        </ul>
        <div data-testid="cart-summary-skeleton" className="flex flex-col gap-4">
          <Skeleton width={120} height={24} />
          <Skeleton height={20} />
          <Skeleton width="60%" height={16} />
          <Skeleton height={48} />
        </div>
      </div>
    </div>
  );
}
