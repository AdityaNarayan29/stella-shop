import type { ProductDetail, ProductVariant } from '@stella-shop/contracts';

/** Option title → chosen value, e.g. { Storage: '256 GB', Colour: 'Sand' }. */
export type VariantSelection = Record<string, string>;

const COLOUR_OPTION = 'Colour';

export function selectionOf(variant: ProductVariant): VariantSelection {
  return { ...variant.options };
}

/** The variant whose options match `selection` for every product option, or null. */
export function findVariant(product: ProductDetail, selection: VariantSelection): ProductVariant | null {
  return (
    product.variants.find((variant) =>
      product.options.every((option) => variant.options[option.title] === selection[option.title]),
    ) ?? null
  );
}

/**
 * The variant to select when the shopper picks `value` for `optionTitle`: the exact combination with the other
 * current selections (even when out of stock, so it can be shown as unavailable), else the first variant in seed
 * order with that value, preferring one in stock. Returns `current` when no variant has the value.
 */
export function pickValue(
  product: ProductDetail,
  current: ProductVariant,
  optionTitle: string,
  value: string,
): ProductVariant {
  const exact = findVariant(product, { ...selectionOf(current), [optionTitle]: value });
  if (exact) return exact;
  const withValue = product.variants.filter((variant) => variant.options[optionTitle] === value);
  return withValue.find((variant) => variant.in_stock) ?? withValue[0] ?? current;
}

/** True when the variant combining `value` with the other current selections exists and is in stock. */
export function valueAvailable(
  product: ProductDetail,
  current: ProductVariant,
  optionTitle: string,
  value: string,
): boolean {
  return findVariant(product, { ...selectionOf(current), [optionTitle]: value })?.in_stock ?? false;
}

function variantById(product: ProductDetail, id: string | undefined): ProductVariant | undefined {
  return id === undefined ? undefined : product.variants.find((variant) => variant.id === id);
}

/** `?variant=` when it names one of this product's variants, else the product's default variant. */
export function resolveInitialVariant(product: ProductDetail, variantParam?: string): ProductVariant {
  const variant =
    variantById(product, variantParam) ??
    variantById(product, product.default_variant_id) ??
    product.variants[0];
  if (!variant) throw new Error(`Product ${product.handle} has no variants`);
  return variant;
}

/**
 * Gallery index for a variant: generated images show the n-th colour on the n-th image, so a variant's Colour value
 * maps to the image at that value's position. 0 when there is no Colour option or no such image.
 */
export function imageIndexFor(product: ProductDetail, variant: ProductVariant): number {
  const colour = product.options.find((option) => option.title === COLOUR_OPTION);
  const value = variant.options[COLOUR_OPTION];
  if (!colour || value === undefined) return 0;
  const index = colour.values.indexOf(value);
  return index >= 0 && index < product.images.length ? index : 0;
}
