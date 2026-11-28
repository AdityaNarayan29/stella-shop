import { DescriptionList } from '@hire-stella/ui';
import type { ProductSpec } from '@stella-shop/contracts';

export interface ProductSpecsProps {
  specs: ProductSpec[];
}

/** Product specifications as a description list; renders nothing when there are none. */
export function ProductSpecs({ specs }: ProductSpecsProps) {
  if (specs.length === 0) return null;
  return <DescriptionList items={specs.map((spec) => ({ term: spec.label, detail: spec.value }))} />;
}
