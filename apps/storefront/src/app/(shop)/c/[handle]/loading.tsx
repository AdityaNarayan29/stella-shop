import { Skeleton } from '@hire-stella/ui';
import { CATALOG_DEFAULT_PAGE_SIZE } from '@stella-shop/contracts';

const FILTER_GROUPS = 4;

/** Shaped like /c/[handle]: breadcrumbs, title and count, then the filter sidebar beside a 24-card grid. */
export default function CategoryLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading products
      </span>
      <div className="flex flex-col gap-3" data-testid="header-skeleton">
        <Skeleton width="min(16rem, 70%)" height={16} />
        <Skeleton width="min(22rem, 85%)" height={36} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-8">
        <div className="hidden flex-col gap-6 lg:flex" data-testid="sidebar-skeleton">
          {Array.from({ length: FILTER_GROUPS }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholder filter groups have no identity.
            <div key={index} className="flex flex-col gap-2">
              <Skeleton width={96} height={16} />
              <Skeleton height={20} />
              <Skeleton height={20} />
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex justify-between gap-4">
            <Skeleton width={96} height={40} className="lg:invisible" />
            <Skeleton width={176} height={40} />
          </div>
          <ul
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4"
            data-testid="grid-skeleton"
            aria-hidden="true"
          >
            {Array.from({ length: CATALOG_DEFAULT_PAGE_SIZE }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholder cards have no identity.
              <li key={index} className="flex flex-col gap-2">
                <Skeleton height="auto" radius="var(--hs-radius-card)" className="aspect-square w-full" />
                <Skeleton width="80%" height={16} />
                <Skeleton width="40%" height={20} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
