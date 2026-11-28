/**
 * Test stand-ins for the @hire-stella/ui components the checkout shell uses, on top of the account stand-ins
 * (Text, Button, Logo, ...). `Stepper` and `Accordion` reproduce the 1.0.0 markup from `Display.tsx`: the stepper
 * is an `<ol class="hs-stepper">` whose items are `hs-step--done|current|todo` by index against `current`, with
 * `aria-current="step"` on the current one; the accordion is an `<h3>`-wrapped toggle button with `aria-expanded`
 * and `aria-controls` pointing at a `role="region"` panel that is `hidden` while closed.
 * Why mocks at all: see @/components/common/__fixtures__/hire-stella-ui.
 * Use: `vi.mock('@hire-stella/ui', () => import('@/components/checkout/__fixtures__/hire-stella-ui-checkout-shell'));`
 */
import type { ReactNode } from 'react';
import { useId, useState } from 'react';

export * from '@/components/account/__fixtures__/hire-stella-ui-account';

function cx(...values: Array<string | false | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function Stepper({
  steps,
  current,
  orientation = 'horizontal',
}: {
  steps: Array<{ label: ReactNode; description?: ReactNode }>;
  current: number;
  orientation?: 'horizontal' | 'vertical';
}) {
  return (
    <ol className={cx('hs-stepper', `hs-stepper--${orientation}`)}>
      {steps.map((step, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: mirrors the library, which keys steps by index.
            key={index}
            className={cx('hs-step', `hs-step--${state}`)}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="hs-step__num" aria-hidden>
              {state === 'done' ? '✓' : index + 1}
            </span>
            <span className="hs-step__text">
              <span className="hs-step__label">{step.label}</span>
              {step.description && <span className="hs-step__desc">{step.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Accordion({
  items,
  multiple = false,
  defaultOpen = [],
  className,
}: {
  items: Array<{ id: string; title: ReactNode; content: ReactNode }>;
  multiple?: boolean;
  defaultOpen?: string[];
  className?: string;
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const base = useId();
  const toggle = (id: string) =>
    setOpen((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : multiple ? [...prev, id] : [id]));
  return (
    <div className={cx('hs-accordion', className)}>
      {items.map((item) => {
        const isOpen = open.includes(item.id);
        return (
          <div key={item.id} className={cx('hs-accordion__item', isOpen && 'hs-accordion__item--open')}>
            <h3 className="hs-accordion__h">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${base}-${item.id}`}
                className="hs-accordion__trigger"
                onClick={() => toggle(item.id)}
              >
                <span>{item.title}</span>
              </button>
            </h3>
            {/* biome-ignore lint/a11y/useSemanticElements: reproduces the library's 1.0.0 markup. */}
            <div id={`${base}-${item.id}`} role="region" className="hs-accordion__panel" hidden={!isOpen}>
              <div className="hs-accordion__inner">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
