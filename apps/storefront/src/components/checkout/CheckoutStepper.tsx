import { Stepper } from '@hire-stella/ui';
import { CHECKOUT_STEPS, type CheckoutStep } from '@stella-shop/contracts';

export const CHECKOUT_STEP_LABELS: Record<CheckoutStep, string> = {
  contact: 'Contact',
  address: 'Address',
  delivery: 'Delivery',
  payment: 'Payment',
  review: 'Review',
};

export interface CheckoutStepperProps {
  /** The step on screen. */
  current: CheckoutStep;
  /** `CartView.next_step`: every step before it has valid data saved to the cart. */
  nextStep: CheckoutStep;
}

/**
 * Five-step checkout progress (PRD F6) over HireStella `Stepper`. `Stepper` derives "done" from the index of the
 * current step only, so when the shopper goes back to edit (current before nextStep) the steps already saved are
 * also marked with a visible "Completed" description; the step on screen carries `aria-current="step"`.
 */
export function CheckoutStepper({ current, nextStep }: CheckoutStepperProps) {
  const nextIndex = CHECKOUT_STEPS.indexOf(nextStep);
  const steps = CHECKOUT_STEPS.map((step, index) => ({
    label: CHECKOUT_STEP_LABELS[step],
    description: index < nextIndex ? 'Completed' : undefined,
  }));

  return (
    <nav aria-label="Checkout steps" className="overflow-x-auto">
      <Stepper steps={steps} current={CHECKOUT_STEPS.indexOf(current)} />
    </nav>
  );
}
