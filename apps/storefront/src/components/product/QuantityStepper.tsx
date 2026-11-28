'use client';

import { NumberInput } from '@hire-stella/ui';

export interface QuantityStepperProps {
  value: number;
  onChange: (quantity: number) => void;
  /** Most the shopper may add (the variant's max_quantity minus what is already in the bag); treated as ≥ 1. */
  max: number;
  disabled?: boolean;
}

/**
 * Quantity field for the product page, clamped to 1…max. HireStella NumberInput has no `disabled` prop, so a
 * disabled fieldset disables its buttons and input natively.
 */
export function QuantityStepper({ value, onChange, max, disabled = false }: QuantityStepperProps) {
  const upper = Math.max(1, Math.floor(max));
  const clamped = Math.min(upper, Math.max(1, value));
  return (
    <fieldset disabled={disabled} className="min-w-0 border-0 p-0">
      <NumberInput
        label="Quantity"
        value={clamped}
        min={1}
        max={upper}
        onChange={(next) => onChange(Math.min(upper, Math.max(1, Math.round(next))))}
        className="w-36"
      />
    </fieldset>
  );
}
