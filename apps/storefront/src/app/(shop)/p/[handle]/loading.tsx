import { Skeleton } from '@hire-stella/ui';

const THUMBNAILS = 3;
const OPTION_GROUPS = 2;

/** Shaped like /p/[handle]: breadcrumbs and title, then the gallery beside the purchase panel. */
export default function ProductLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        Loading product
      </span>
      <Skeleton width="min(20rem, 80%)" height={16} />
      <Skeleton width="min(28rem, 90%)" height={36} />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-3" data-testid="gallery-skeleton">
          <Skeleton height="auto" radius="var(--hs-radius-card)" className="aspect-square w-full" />
          <div className="flex gap-2">
            {Array.from({ length: THUMBNAILS }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholder thumbnails have no identity.
              <Skeleton key={index} width={64} height={64} radius="var(--hs-radius-card)" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6" data-testid="purchase-skeleton">
          <div className="flex flex-col gap-2">
            <Skeleton width={96} height={16} />
            <Skeleton width={160} height={32} />
            <Skeleton width={120} height={20} />
          </div>
          {Array.from({ length: OPTION_GROUPS }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholder option groups have no identity.
            <div key={index} className="flex flex-col gap-2">
              <Skeleton width={80} height={16} />
              <div className="flex gap-2">
                <Skeleton width={88} height={40} />
                <Skeleton width={88} height={40} />
              </div>
            </div>
          ))}
          <Skeleton width={144} height={44} />
          <Skeleton height={44} />
        </div>
      </div>
    </div>
  );
}
