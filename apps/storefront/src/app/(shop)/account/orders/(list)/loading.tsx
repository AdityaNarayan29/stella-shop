import { Skeleton } from '@hire-stella/ui';

const ROWS = 5;

/** Shaped like /account/orders: heading, account nav, then order rows. */
export default function OrdersLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading your orders
      </span>
      <Skeleton width={200} height={36} />
      <Skeleton width={240} height={40} />
      <ul className="flex flex-col gap-3">
        {Array.from({ length: ROWS }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows have no identity.
          <li key={index}>
            <Skeleton height={76} radius="var(--hs-radius-card)" />
          </li>
        ))}
      </ul>
    </div>
  );
}
