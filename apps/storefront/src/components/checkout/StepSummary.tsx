import { Text } from '@hire-stella/ui';
import { type CheckoutStep, routes } from '@stella-shop/contracts';
import Link from 'next/link';

export interface StepSummaryProps {
  step: CheckoutStep;
  /** Card heading, e.g. "Delivery address". */
  title: string;
  /** What was saved for the step, one line each (e.g. name, street, emirate). */
  lines: string[];
}

/**
 * Summary card for a completed checkout step (PRD F6) with an "Edit" link back to that step. The link is a
 * next/link anchor styled as a tertiary button (navigation is links); its accessible name is "Edit <step>".
 */
export function StepSummary({ step, title, lines }: StepSummaryProps) {
  return (
    <section
      aria-label={title}
      className="rounded-hs-card bg-hs-surface border-hs-border flex items-start justify-between gap-4 border p-4"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <Text as="h2" variant="h4">
          {title}
        </Text>
        {lines.map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are static text and may repeat.
          <Text key={index} variant="small" tone="muted" className="break-words">
            {line}
          </Text>
        ))}
      </div>
      <Link
        href={routes.checkout(step)}
        aria-label={`Edit ${step}`}
        className="hs-btn hs-btn--tertiary hs-btn--product shrink-0"
      >
        <span className="hs-btn__label">Edit</span>
      </Link>
    </section>
  );
}
