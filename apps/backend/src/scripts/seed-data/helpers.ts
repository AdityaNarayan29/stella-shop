import type { SeedVariant } from './types';

/** Option values of one variant, keyed by option title. */
export type VariantValues = Record<string, string>;

/** A constant, or a value computed from the variant's option values and its position in the matrix. */
export type PerVariant<T> = T | ((values: VariantValues, index: number) => T);

export interface MatrixOption {
  title: string;
  values: readonly string[];
  /** SKU code per value, in the same order; defaults to the value upper-cased with non-alphanumerics removed. */
  codes?: readonly string[];
}

export interface MatrixInput {
  /** SKU stem; each variant's SKU is the stem plus one code per option, joined with "-". */
  skuPrefix: string;
  /** Options in display order; the first option varies slowest. Empty = a single variant with options {}. */
  options: readonly MatrixOption[];
  price: PerVariant<number>;
  stock: PerVariant<number>;
}

function resolve<T>(value: PerVariant<T>, values: VariantValues, index: number): T {
  return typeof value === 'function' ? (value as (v: VariantValues, i: number) => T)(values, index) : value;
}

function defaultCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]+/g, '');
}

/**
 * Builds the cartesian product of `options` as SeedVariants, deterministically (no randomness): same input, same
 * output. Throws if two variants would get the same SKU, or if `codes` does not match `values`.
 */
export function matrixVariants({ skuPrefix, options, price, stock }: MatrixInput): SeedVariant[] {
  let rows: Array<{ values: VariantValues; codes: string[] }> = [{ values: {}, codes: [] }];
  for (const option of options) {
    if (option.codes && option.codes.length !== option.values.length) {
      throw new Error(
        `matrixVariants: option ${option.title} has ${option.values.length} values but codes differ`,
      );
    }
    rows = rows.flatMap((row) =>
      option.values.map((value, i) => ({
        values: { ...row.values, [option.title]: value },
        codes: [...row.codes, option.codes?.[i] ?? defaultCode(value)],
      })),
    );
  }

  const variants = rows.map((row, index) => ({
    options: row.values,
    sku: [skuPrefix, ...row.codes].join('-'),
    price: resolve(price, row.values, index),
    stock: resolve(stock, row.values, index),
  }));

  const skus = new Set(variants.map((v) => v.sku));
  if (skus.size !== variants.length) {
    throw new Error(`matrixVariants: duplicate SKUs under ${skuPrefix}; pass distinct codes`);
  }
  return variants;
}
