'use client';

import { Chip } from '@hire-stella/ui';
import type { ProductDetail, ProductOption, ProductVariant } from '@stella-shop/contracts';
import { type KeyboardEvent, useId, useRef } from 'react';
import { pickValue, valueAvailable } from './variant-selection';

export interface VariantPickerProps {
  product: ProductDetail;
  selected: ProductVariant;
  onChange: (variant: ProductVariant) => void;
}

const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown']);
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'ArrowUp']);

/**
 * One radio group per product option. Values whose combination with the other selections is out of stock stay
 * selectable (the page then shows "Out of stock") but are struck through and announced as unavailable.
 */
export function VariantPicker({ product, selected, onChange }: VariantPickerProps) {
  if (product.options.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      {product.options.map((option) => (
        <OptionGroup
          key={option.id}
          product={product}
          option={option}
          selected={selected}
          onChange={onChange}
        />
      ))}
    </div>
  );
}

function OptionGroup({
  product,
  option,
  selected,
  onChange,
}: VariantPickerProps & { option: ProductOption }) {
  const legendId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const current = selected.options[option.title];
  const checkedIndex = option.values.indexOf(current ?? '');
  const tabbableIndex = Math.max(checkedIndex, 0);

  const choose = (value: string) => {
    if (value !== current) onChange(pickValue(product, selected, option.title, value));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = NEXT_KEYS.has(event.key) ? 1 : PREVIOUS_KEYS.has(event.key) ? -1 : 0;
    const isRtl = event.currentTarget.closest('[dir="rtl"]') !== null;
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const delta = isRtl && horizontal ? -step : step;
    if (delta === 0) return;
    event.preventDefault();
    const count = option.values.length;
    const nextIndex = (tabbableIndex + delta + count) % count;
    const nextValue = option.values[nextIndex];
    if (nextValue === undefined) return;
    choose(nextValue);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend id={legendId} className="text-hs-text mb-2 font-semibold">
        {option.title}
      </legend>
      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby={legendId}
        className="hs-chip-group flex flex-wrap gap-2"
        onKeyDown={onKeyDown}
      >
        {option.values.map((value, index) => {
          const checked = value === current;
          const available = valueAvailable(product, selected, option.title, value);
          return (
            <Chip
              key={value}
              role="radio"
              aria-checked={checked}
              aria-label={available ? undefined : `${value}, unavailable`}
              tabIndex={index === tabbableIndex ? 0 : -1}
              className={checked ? 'hs-chip--selected' : undefined}
              onClick={() => choose(value)}
            >
              <span className={available ? undefined : 'text-hs-text-muted line-through'}>{value}</span>
            </Chip>
          );
        })}
      </div>
    </fieldset>
  );
}
