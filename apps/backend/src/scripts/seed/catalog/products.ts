import type { Logger, MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, Modules, ProductStatus } from '@medusajs/framework/utils';
import {
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createProductVariantsWorkflow,
  updateInventoryLevelsWorkflow,
  updateProductsWorkflow,
  updateProductVariantsWorkflow,
} from '@medusajs/medusa/core-flows';
import { leafCategory, productMetadata } from '../../seed-data';
import type { SeedProduct, SeedVariant } from '../../seed-data/types';
import { imageVersion, productImageTints, productSvg } from '../../seed-images';
import { photoVersion, seedPhotos } from '../../seed-photos';
import type { CommerceSetup } from '../commerce';
import { type BinaryFile, uploadFiles } from './upload';

const CURRENCY = 'aed';

/**
 * Medusa requires at least one option, so single-variant products get Medusa's own placeholder option (the one the
 * admin creates for products without variants); storefront mappers treat it as "no options".
 */
const DEFAULT_OPTION = { title: 'Default option', value: 'Default option value' } as const;

function productOptions(product: SeedProduct): Array<{ title: string; values: string[] }> {
  if (product.options.length === 0) {
    return [{ title: DEFAULT_OPTION.title, values: [DEFAULT_OPTION.value] }];
  }
  return product.options.map((o) => ({ title: o.title, values: [...o.values] }));
}

function variantOptions(product: SeedProduct, variant: SeedVariant): Record<string, string> {
  return product.options.length === 0
    ? { [DEFAULT_OPTION.title]: DEFAULT_OPTION.value }
    : { ...variant.options };
}

interface ExistingVariant {
  id: string;
  sku: string | null;
  title: string;
  manage_inventory: boolean;
  allow_backorder: boolean;
  price_set?: {
    prices?: Array<{ amount: number; currency_code: string; price_list_id?: string | null }>;
  } | null;
}

interface ExistingProduct {
  id: string;
  handle: string;
  metadata: Record<string, unknown> | null;
  images?: Array<{ url: string; rank: number }> | null;
  thumbnail: string | null;
  variants?: ExistingVariant[] | null;
}

interface StockRow {
  sku: string;
  stock: number;
}

export interface ProductsResult {
  /** sku → product_variant id, for every seeded variant. */
  variantIds: Map<string, string>;
  uploads: number;
}

export interface ProductRefs {
  commerce: CommerceSetup;
  categoryIds: ReadonlyMap<string, string>;
  collectionIds: ReadonlyMap<string, string>;
}

/** "128 GB / Midnight" in option order; the product title for single-variant products. */
function variantTitle(product: SeedProduct, variant: SeedVariant): string {
  const values = product.options.flatMap((o) => {
    const value = variant.options[o.title];
    return value === undefined ? [] : [value];
  });
  return values.length > 0 ? values.join(' / ') : product.title;
}

/** Generator inputs for a product's images (also hashed into metadata.image_version). */
function imagePlan(product: SeedProduct): { version: string; render: () => BinaryFile[] } {
  const photos = seedPhotos('product', product.handle);
  if (photos.length > 0) {
    return { version: photoVersion(photos), render: () => photos };
  }
  const leaf = leafCategory(product.category);
  const palette = leaf.parent.palette;
  const tints = productImageTints(product, palette);
  return {
    version: imageVersion({ kind: 'product', handle: product.handle, palette, motif: leaf.motif, tints }),
    render: () =>
      tints.map((tint, index) => ({
        filename: `product-${product.handle}-${index + 1}.svg`,
        mimeType: 'image/svg+xml',
        content: Buffer.from(
          productSvg({ handle: product.handle, categoryPalette: palette, motif: leaf.motif, tint, index }),
          'utf8',
        ),
      })),
  };
}

function collectionId(product: SeedProduct, ids: ReadonlyMap<string, string>): string | null {
  const handles = product.collections ?? [];
  if (handles.length > 1) {
    throw new Error(`seed: ${product.handle} is in ${handles.length} collections; Medusa allows one`);
  }
  const [handle] = handles;
  if (handle === undefined) {
    return null;
  }
  const id = ids.get(handle);
  if (!id) {
    throw new Error(`seed: collection "${handle}" of ${product.handle} was not seeded`);
  }
  return id;
}

function basePrice(variant: ExistingVariant): number | undefined {
  const price = variant.price_set?.prices?.find((p) => p.currency_code === CURRENCY && !p.price_list_id);
  return price === undefined ? undefined : Number(price.amount);
}

/**
 * Upserts products by handle (published, storefront sales channel, default shipping profile, leaf category,
 * collection, one AED price per variant, managed inventory without backorders) and sets stock at the seed's stock
 * location. Images are generated and uploaded only when metadata.image_version changes.
 */
export async function seedProducts(
  container: MedusaContainer,
  products: readonly SeedProduct[],
  refs: ProductRefs,
): Promise<ProductsResult> {
  const logger = container.resolve<Logger>(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: 'product',
    fields: [
      'id',
      'handle',
      'metadata',
      'thumbnail',
      'images.url',
      'images.rank',
      'variants.id',
      'variants.sku',
      'variants.title',
      'variants.manage_inventory',
      'variants.allow_backorder',
      'variants.price_set.prices.amount',
      'variants.price_set.prices.currency_code',
      'variants.price_set.prices.price_list_id',
    ],
    filters: { handle: products.map((p) => p.handle) },
  });
  const existingByHandle = new Map((data as unknown as ExistingProduct[]).map((p) => [p.handle, p]));

  let uploads = 0;
  const stock: StockRow[] = [];
  for (const product of products) {
    const categoryId = refs.categoryIds.get(product.category);
    if (!categoryId) {
      throw new Error(`seed: category "${product.category}" of ${product.handle} was not seeded`);
    }
    const existing = existingByHandle.get(product.handle);
    const images = imagePlan(product);
    const currentMeta = existing?.metadata ?? {};
    const sortedImages = [...(existing?.images ?? [])].sort((a, b) => a.rank - b.rank);
    let urls: string[] | undefined;
    if (!existing || currentMeta.image_version !== images.version || sortedImages.length === 0) {
      urls = await uploadFiles(container, images.render());
      uploads += urls.length;
    }
    const fields = {
      title: product.title,
      subtitle: product.subtitle ?? null,
      description: product.description,
      status: ProductStatus.PUBLISHED,
      shipping_profile_id: refs.commerce.shippingProfileId,
      sales_channels: [{ id: refs.commerce.salesChannelId }],
      category_ids: [categoryId],
      collection_id: collectionId(product, refs.collectionIds),
      metadata: {
        ...currentMeta,
        ...productMetadata(product),
        sort_rank: product.sort_rank,
        image_version: images.version,
      },
      ...(urls ? { images: urls.map((url) => ({ url })), thumbnail: urls[0] } : {}),
    };

    if (!existing) {
      await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              handle: product.handle,
              ...fields,
              options: productOptions(product),
              variants: product.variants.map((v) => ({
                title: variantTitle(product, v),
                sku: v.sku,
                manage_inventory: true,
                allow_backorder: false,
                options: variantOptions(product, v),
                prices: [{ currency_code: CURRENCY, amount: v.price }],
              })),
            },
          ],
        },
      });
    } else {
      await updateProductsWorkflow(container).run({
        input: { selector: { id: existing.id }, update: fields },
      });
      await upsertVariants(container, product, existing);
    }
    stock.push(...product.variants.map((v) => ({ sku: v.sku, stock: v.stock })));
  }

  const variantIds = await ensureStock(container, refs.commerce.stockLocationId, stock);
  logger.info(`seed: ${products.length} products ready (${uploads} images uploaded)`);
  return { variantIds, uploads };
}

/** Adds missing variants and fixes title, price and inventory flags on existing ones (matched by sku). */
async function upsertVariants(
  container: MedusaContainer,
  product: SeedProduct,
  existing: ExistingProduct,
): Promise<void> {
  const bySku = new Map((existing.variants ?? []).map((v) => [v.sku, v]));
  const toCreate = [];
  const toUpdate = [];
  for (const variant of product.variants) {
    const title = variantTitle(product, variant);
    const prices = [{ currency_code: CURRENCY, amount: variant.price }];
    const current = bySku.get(variant.sku);
    if (!current) {
      toCreate.push({
        product_id: existing.id,
        title,
        sku: variant.sku,
        manage_inventory: true,
        allow_backorder: false,
        options: variantOptions(product, variant),
        prices,
      });
      continue;
    }
    const same =
      current.title === title &&
      current.manage_inventory &&
      !current.allow_backorder &&
      basePrice(current) === variant.price;
    if (!same) {
      toUpdate.push({ id: current.id, title, manage_inventory: true, allow_backorder: false, prices });
    }
  }
  if (toCreate.length > 0) {
    await createProductVariantsWorkflow(container).run({ input: { product_variants: toCreate } });
  }
  if (toUpdate.length > 0) {
    await updateProductVariantsWorkflow(container).run({ input: { product_variants: toUpdate } });
  }
}

/** Sets stocked_quantity at the stock location for each sku's inventory item; returns sku → variant id. */
async function ensureStock(
  container: MedusaContainer,
  locationId: string,
  rows: readonly StockRow[],
): Promise<Map<string, string>> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const inventory = container.resolve(Modules.INVENTORY);
  const { data } = await query.graph({
    entity: 'product_variant',
    fields: ['id', 'sku', 'inventory_items.inventory_item_id'],
    filters: { sku: rows.map((r) => r.sku) },
  });
  const variants = data as unknown as Array<{
    id: string;
    sku: string;
    inventory_items?: Array<{ inventory_item_id: string }> | null;
  }>;
  const bySku = new Map(variants.map((v) => [v.sku, v]));

  const wanted = rows.map((row) => {
    const variant = bySku.get(row.sku);
    const itemId = variant?.inventory_items?.[0]?.inventory_item_id;
    if (!variant || !itemId) {
      throw new Error(`seed: variant ${row.sku} has no inventory item`);
    }
    return { itemId, stock: row.stock };
  });
  const levels = await inventory.listInventoryLevels(
    { inventory_item_id: wanted.map((w) => w.itemId), location_id: locationId },
    { take: null },
  );
  const levelByItem = new Map(levels.map((l) => [l.inventory_item_id, l]));

  const create = wanted.filter((w) => !levelByItem.has(w.itemId));
  const update = wanted.filter((w) => {
    const level = levelByItem.get(w.itemId);
    return level !== undefined && Number(level.stocked_quantity) !== w.stock;
  });
  if (create.length > 0) {
    await createInventoryLevelsWorkflow(container).run({
      input: {
        inventory_levels: create.map((w) => ({
          inventory_item_id: w.itemId,
          location_id: locationId,
          stocked_quantity: w.stock,
        })),
      },
    });
  }
  if (update.length > 0) {
    await updateInventoryLevelsWorkflow(container).run({
      input: {
        updates: update.map((w) => ({
          inventory_item_id: w.itemId,
          location_id: locationId,
          stocked_quantity: w.stock,
        })),
      },
    });
  }
  return new Map(variants.map((v) => [v.sku, v.id]));
}
