import type { MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, PriceListStatus, PriceListType } from '@medusajs/framework/utils';
import {
  batchPriceListPricesWorkflow,
  createPriceListsWorkflow,
  updatePriceListsWorkflow,
} from '@medusajs/medusa/core-flows';
import type { SeedPriceList } from '../../seed-data';

const CURRENCY = 'aed';

interface ExistingList {
  id: string;
  title: string;
  type: string;
  status: string;
  prices?: Array<{ id: string; amount: number; currency_code: string; price_set_id: string }> | null;
}

/**
 * Upserts the "Weekend deals" sale price list by title: active, type sale, one AED price per discounted variant.
 * Prices are created, updated or removed so the list matches seed-data exactly.
 */
export async function seedSalePriceList(
  container: MedusaContainer,
  list: SeedPriceList,
  variantIds: ReadonlyMap<string, string>,
): Promise<string> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const wanted = list.prices.map((p) => {
    const variantId = variantIds.get(p.sku);
    if (!variantId) {
      throw new Error(`seed: sale price for unknown variant ${p.sku}`);
    }
    return { variant_id: variantId, amount: p.amount, currency_code: CURRENCY };
  });

  const { data } = await query.graph({
    entity: 'price_list',
    fields: [
      'id',
      'title',
      'type',
      'status',
      'prices.id',
      'prices.amount',
      'prices.currency_code',
      'prices.price_set_id',
    ],
    filters: { title: list.title },
  });
  const existing = (data as unknown as ExistingList[])[0];

  if (!existing) {
    const { result } = await createPriceListsWorkflow(container).run({
      input: {
        price_lists_data: [
          {
            title: list.title,
            description: 'Sale prices for the weekend',
            status: PriceListStatus.ACTIVE,
            prices: wanted,
          },
        ],
      },
    });
    const created = result[0];
    if (!created) {
      throw new Error('seed: could not create the sale price list');
    }
    if (created.type !== PriceListType.SALE) {
      throw new Error(`seed: price list "${list.title}" was created as ${created.type}, expected sale`);
    }
    return created.id;
  }

  if (existing.type !== PriceListType.SALE) {
    throw new Error(`seed: price list "${list.title}" exists with type ${existing.type}; expected sale`);
  }
  if (existing.status !== PriceListStatus.ACTIVE) {
    await updatePriceListsWorkflow(container).run({
      input: { price_lists_data: [{ id: existing.id, status: PriceListStatus.ACTIVE }] },
    });
  }

  // Price list prices live on the variant's price set; map price_set_id → variant id to compare.
  const { data: variants } = await query.graph({
    entity: 'product_variant',
    fields: ['id', 'price_set.id'],
    filters: { id: [...new Set([...variantIds.values()])] },
  });
  const variantBySet = new Map(
    (variants as unknown as Array<{ id: string; price_set?: { id: string } | null }>).flatMap((v) =>
      v.price_set ? [[v.price_set.id, v.id] as const] : [],
    ),
  );
  const current = new Map<string, { id: string; amount: number }>();
  const remove: string[] = [];
  for (const price of existing.prices ?? []) {
    const variantId = variantBySet.get(price.price_set_id);
    if (!variantId || price.currency_code !== CURRENCY || current.has(variantId)) {
      remove.push(price.id);
      continue;
    }
    current.set(variantId, { id: price.id, amount: Number(price.amount) });
  }
  const wantedIds = new Set(wanted.map((w) => w.variant_id));
  for (const [variantId, price] of current) {
    if (!wantedIds.has(variantId)) {
      remove.push(price.id);
    }
  }
  const create = wanted.filter((w) => !current.has(w.variant_id));
  const update = wanted.flatMap((w) => {
    const price = current.get(w.variant_id);
    return price && price.amount !== w.amount ? [{ id: price.id, ...w }] : [];
  });
  if (create.length + update.length + remove.length > 0) {
    await batchPriceListPricesWorkflow(container).run({
      input: { data: { id: existing.id, create, update, delete: remove } },
    });
  }
  return existing.id;
}
