import { Skeleton } from '@hire-stella/ui';

/** Placeholder shaped like /account/register: heading, five fields and the button. */
export default function RegisterLoading() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12 sm:px-6" aria-busy="true">
      <span className="sr-only">Loading create account</span>
      <Skeleton width="min(16rem, 70%)" height={36} />
      <div className="flex flex-col gap-4">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="flex flex-col gap-2" data-testid="auth-field-skeleton">
            <Skeleton width={96} height={16} />
            <Skeleton height={44} />
          </div>
        ))}
        <Skeleton height={44} />
      </div>
    </div>
  );
}
