import { Skeleton } from '@hire-stella/ui';

const CARDS = 8;
const FACETS = 3;

/** Shaped like a listing: title and count, the filter sidebar from 1024 px, the sort control and a card grid. */
export default function SearchLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading products
      </span>
      <div className="flex flex-wrap items-baseline gap-3">
        <Skeleton width="min(20rem, 70%)" height={36} />
        <Skeleton width={96} height={20} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-8">
        <div className="hidden flex-col gap-6 lg:flex" data-testid="filters-skeleton">
          {Array.from({ length: FACETS }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholder facets have no identity.
            <div key={index} className="flex flex-col gap-2">
              <Skeleton width={96} height={20} />
              <Skeleton height={16} />
              <Skeleton height={16} />
              <Skeleton width="60%" height={16} />
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex justify-between gap-4 lg:justify-end">
            <Skeleton width={112} height={40} className="lg:hidden" />
            <Skeleton width={176} height={40} />
          </div>
          <ul
            className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-6"
            data-testid="grid-skeleton"
          >
            {Array.from({ length: CARDS }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholder cards have no identity.
              <li key={index} className="flex flex-col gap-2">
                <Skeleton height="auto" radius="var(--hs-radius-card)" className="aspect-square w-full" />
                <Skeleton width="80%" height={16} />
                <Skeleton width="40%" height={16} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
