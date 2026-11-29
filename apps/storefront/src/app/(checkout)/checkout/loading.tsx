import { Skeleton } from '@hire-stella/ui';

/** Placeholder shaped like /checkout: heading, stepper, the step form and the order summary beside it. */
export default function CheckoutLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only">Loading checkout</span>
      <Skeleton width="min(10rem, 50%)" height={36} />
      <Skeleton height={48} />
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex flex-col gap-4">
          <Skeleton width={160} height={28} />
          <Skeleton height={48} />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton width={120} height={24} />
          <Skeleton height={64} />
          <Skeleton height={20} />
          <Skeleton height={20} />
        </div>
      </div>
    </div>
  );
}
