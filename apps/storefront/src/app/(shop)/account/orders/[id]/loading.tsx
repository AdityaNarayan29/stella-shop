import { Skeleton } from '@hire-stella/ui';

const LINES = 3;

/** Shaped like /account/orders/[id]: back link, heading, order details sections and item lines. */
export default function OrderLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading your order
      </span>
      <Skeleton width={96} height={20} />
      <Skeleton width={220} height={36} />
      <div className="grid gap-8 sm:grid-cols-2">
        <Skeleton lines={2} />
        <Skeleton lines={4} />
        <Skeleton lines={1} />
        <Skeleton lines={1} />
      </div>
      <ul className="flex flex-col gap-4">
        {Array.from({ length: LINES }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows have no identity.
          <li key={index} className="flex gap-4">
            <Skeleton width={80} height={80} radius="var(--hs-radius-card)" />
            <div className="flex-1">
              <Skeleton lines={3} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
