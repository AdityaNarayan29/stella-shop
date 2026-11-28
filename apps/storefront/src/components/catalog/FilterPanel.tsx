'use client';

import { Button, Checkbox, Input, Loader, RadioGroup } from '@hire-stella/ui';
import type { CatalogFacets, FacetValue, ListingParams } from '@stella-shop/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useOptimistic, useState, useTransition } from 'react';
import { clearFilters, hasActiveFilters, listingHref, withFilters } from '@/lib/search-params';

export interface FilterPanelProps {
  /** Listing path without a query, e.g. `/c/mobiles-tablets` or `/search`. */
  basePath: string;
  /** The parsed listing params of the current URL. */
  params: ListingParams;
  facets: CatalogFacets;
  /** Show the top-level category facet (used on /search). */
  showCategoryFacet?: boolean;
}

function priceText(value: number | undefined): string {
  return value === undefined ? '' : String(value);
}

/** Empty or not a number ≥ 0 → no bound. Order (min > max) is left to parseListingParams. */
function readPrice(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

function facetLabel(facet: FacetValue): string {
  return `${facet.label} (${facet.count})`;
}

/** Facet values plus any selected values the facet no longer lists (count 0), so they can be unticked. */
function withSelected(facets: FacetValue[], selected: string[]): FacetValue[] {
  const known = new Set(facets.map((facet) => facet.value));
  const missing = selected.filter((value) => !known.has(value));
  return [...facets, ...missing.map((value) => ({ value, label: value, count: 0 }))];
}

const legendClass = 'font-display text-hs-text mb-2 text-sm font-semibold';

/**
 * Listing filters (PRD F2/F3): brand, price range, availability and, on /search, the category facet.
 * With JavaScript every change pushes the next listing URL (page reset) without scrolling. Without JavaScript the
 * panel is a plain GET form using the URL param names, submitted by "Apply filters" (hidden once hydrated).
 * Price inputs use HireStella `Input type="number"`: 1.0.0 `NumberInput` has no `name`, no placeholder and cannot be
 * empty, so it cannot express "no bound" or submit without JavaScript.
 */
export function FilterPanel({ basePath, params, facets, showCategoryFacet = false }: FilterPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [current, setOptimistic] = useOptimistic(params);
  const [hydrated, setHydrated] = useState(false);
  const [priceMin, setPriceMin] = useState(priceText(params.price_min));
  const [priceMax, setPriceMax] = useState(priceText(params.price_max));

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Keep the price fields in step with the URL (back/forward, Clear filters).
  useEffect(() => {
    setPriceMin(priceText(params.price_min));
  }, [params.price_min]);
  useEffect(() => {
    setPriceMax(priceText(params.price_max));
  }, [params.price_max]);

  function apply(patch: Partial<ListingParams>) {
    const next = withFilters(current, patch);
    const url = listingHref(basePath, next);
    startTransition(() => {
      setOptimistic(next);
      router.push(url, { scroll: false });
    });
  }

  function toggleBrand(value: string, checked: boolean) {
    const selected = current.brand ?? [];
    const brand = checked
      ? [...selected.filter((item) => item !== value), value]
      : selected.filter((item) => item !== value);
    apply({ brand: brand.length > 0 ? brand : undefined });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply({ price_min: readPrice(priceMin), price_max: readPrice(priceMax) });
  }

  const selectedBrands = current.brand ?? [];
  const brands = withSelected(facets.brands, selectedBrands);
  const showPrice = facets.price !== null || params.price_min !== undefined || params.price_max !== undefined;
  const categories = withSelected(facets.categories, current.category ? [current.category] : []);

  return (
    <form
      method="get"
      action={basePath}
      onSubmit={handleSubmit}
      aria-busy={isPending || undefined}
      aria-label="Filters"
      className="grid gap-6"
    >
      {current.q && <input type="hidden" name="q" value={current.q} />}
      {current.collection && <input type="hidden" name="collection" value={current.collection} />}
      {!showCategoryFacet && current.category && (
        <input type="hidden" name="category" value={current.category} />
      )}
      {current.sort && <input type="hidden" name="sort" value={current.sort} />}

      {(isPending || hasActiveFilters(params)) && (
        <div className="flex min-h-6 items-center justify-between gap-2">
          {hasActiveFilters(params) ? (
            <Link
              href={listingHref(basePath, clearFilters(params))}
              scroll={false}
              className="text-hs-text text-sm font-semibold underline underline-offset-4"
            >
              Clear filters
            </Link>
          ) : (
            <span />
          )}
          {isPending && <Loader size="sm" label="Updating results" />}
        </div>
      )}

      {showCategoryFacet && (
        <RadioGroup
          name="category"
          label="Category"
          value={current.category ?? ''}
          onChange={(value) => apply({ category: value === '' ? undefined : value })}
          options={[
            { value: '', label: 'All categories' },
            ...categories.map((category) => ({ value: category.value, label: facetLabel(category) })),
          ]}
        />
      )}

      {brands.length > 0 && (
        <fieldset>
          <legend className={legendClass}>Brand</legend>
          <div className="grid gap-2">
            {brands.map((brand) => (
              <Checkbox
                key={brand.value}
                name="brand"
                value={brand.value}
                label={facetLabel(brand)}
                checked={selectedBrands.includes(brand.value)}
                onChange={(event) => toggleBrand(brand.value, event.target.checked)}
              />
            ))}
          </div>
        </fieldset>
      )}

      {showPrice && (
        <fieldset>
          <legend className={legendClass}>Price (AED)</legend>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              name="price_min"
              label="Min price"
              density="product"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder={facets.price ? String(Math.floor(facets.price.min)) : undefined}
              value={priceMin}
              onChange={(event) => setPriceMin(event.target.value)}
            />
            <Input
              type="number"
              name="price_max"
              label="Max price"
              density="product"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder={facets.price ? String(Math.ceil(facets.price.max)) : undefined}
              value={priceMax}
              onChange={(event) => setPriceMax(event.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary" density="compact" signal={false} className="mt-2">
            Apply
          </Button>
        </fieldset>
      )}

      <fieldset>
        <legend className={legendClass}>Availability</legend>
        <div className="grid gap-2">
          <Checkbox
            name="in_stock"
            value="1"
            label="In stock only"
            checked={Boolean(current.in_stock)}
            onChange={(event) => apply({ in_stock: event.target.checked ? true : undefined })}
          />
          <Checkbox
            name="on_sale"
            value="1"
            label="On sale"
            checked={Boolean(current.on_sale)}
            onChange={(event) => apply({ on_sale: event.target.checked ? true : undefined })}
          />
        </div>
      </fieldset>

      <Button
        type="submit"
        variant="secondary"
        density="product"
        signal={false}
        className={hydrated ? 'hidden' : undefined}
      >
        Apply filters
      </Button>
    </form>
  );
}
