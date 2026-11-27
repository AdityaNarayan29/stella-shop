import 'server-only';
import { CACHE_TAGS, CATALOG_REVALIDATE_SECONDS, type GetRegion } from '@stella-shop/contracts';
import { type MedusaRegion, toUaeRegion } from '@/lib/medusa/mappers/region';
import { sdk } from '@/lib/medusa/sdk';

export const getRegion: GetRegion = async () => {
  const { regions } = await sdk.client.fetch<{ regions: MedusaRegion[] }>('/store/regions', {
    query: { fields: 'id,name,currency_code,*countries', limit: 50 },
    next: { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [CACHE_TAGS.region] },
  });
  const region = toUaeRegion(regions ?? []);
  if (!region) {
    throw new Error('The UAE region (AED, country "ae") is missing in Medusa. Run `make seed` to create it.');
  }
  return region;
};
