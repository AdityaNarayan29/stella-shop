import type { Region } from '@stella-shop/contracts';

/** The subset of Medusa's StoreRegion (GET /store/regions) the storefront reads. */
export interface MedusaRegion {
  id: string;
  name: string;
  currency_code: string;
  countries?: { iso_2?: string | null }[] | null;
}

const UAE_COUNTRY = 'ae';
const UAE_CURRENCY = 'aed';

function countryCodes(region: MedusaRegion): string[] {
  return (region.countries ?? [])
    .map((country) => country.iso_2?.toLowerCase())
    .filter((code): code is string => Boolean(code));
}

/** Picks the UAE region (AED, includes "ae") from a regions list and maps it; null when the seed has not run. */
export function toUaeRegion(regions: MedusaRegion[]): Region | null {
  const region = regions.find(
    (candidate) =>
      candidate.currency_code.toLowerCase() === UAE_CURRENCY && countryCodes(candidate).includes(UAE_COUNTRY),
  );
  if (!region) return null;
  return {
    id: region.id,
    name: region.name,
    currency_code: UAE_CURRENCY,
    country_codes: countryCodes(region),
    tax_inclusive: true,
  };
}
