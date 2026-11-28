import {
  type Breadcrumb,
  type CategoryNode,
  type Money,
  type ProductDetail,
  type ProductImage,
  type ProductOption,
  type ProductSpec,
  type ProductVariant,
  routes,
} from '@stella-shop/contracts';
import { findCategory } from '@/lib/medusa/mappers/category';

/**
 * Mapper for GET /store/products?handle=<h>&region_id=<id>&fields=PRODUCT_FIELDS → ProductDetail. Pure: no
 * server-only, no fetching.
 *
 * Medusa 2.23.1 note: the store route's field allowlist only returns `{ id }` for `categories.parent_category`, so
 * the parent's name and handle come from the category tree (listCategories) passed as the second argument.
 */
export const PRODUCT_FIELDS = [
  'id',
  'handle',
  'title',
  'subtitle',
  'description',
  'thumbnail',
  'metadata',
  '*variants',
  '*variants.calculated_price',
  '+variants.inventory_quantity',
  'variants.manage_inventory',
  '*variants.options',
  '*options',
  '*options.values',
  '*images',
  '*categories',
  '*categories.parent_category',
].join(',');

/** Bag line cap per contracts (domain.ts ProductVariant.max_quantity). */
const MAX_LINE_QUANTITY = 10;
const CURRENCY_CODE = 'aed';
const HOME_LABEL = 'Home';

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown): RawRecord {
  return isRecord(value) ? value : {};
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function money(amount: number): Money {
  return { amount, currency_code: CURRENCY_CODE };
}

/** Stable sort by variant_rank, then created_at; ties keep the response order. */
function inSeedOrder(variants: RawRecord[]): RawRecord[] {
  return variants
    .map((variant, index) => ({ variant, index }))
    .sort((a, b) => {
      const rank = (finite(a.variant.variant_rank) ?? 0) - (finite(b.variant.variant_rank) ?? 0);
      if (rank !== 0) return rank;
      const created = str(a.variant.created_at).localeCompare(str(b.variant.created_at));
      return created !== 0 ? created : a.index - b.index;
    })
    .map(({ variant }) => variant);
}

/** [option title, value] pairs of a variant, in the variant's own order. */
function variantOptionPairs(variant: RawRecord, titlesById: Map<string, string>): [string, string][] {
  const pairs: [string, string][] = [];
  for (const raw of list(variant.options)) {
    const value = record(raw);
    const option = record(value.option);
    const title = str(option.title) || titlesById.get(str(value.option_id) || str(option.id)) || '';
    if (title && typeof value.value === 'string') pairs.push([title, value.value]);
  }
  return pairs;
}

interface MappedVariant {
  view: ProductVariant;
  pairs: [string, string][];
}

function toVariant(variant: RawRecord, titlesById: Map<string, string>, single: boolean): MappedVariant {
  const priceSet = record(variant.calculated_price);
  const calculated = finite(priceSet.calculated_amount) ?? 0;
  const original = finite(priceSet.original_amount);
  // Same rule as apps/backend/src/lib/catalog/map.ts: on sale only when original > calculated.
  const saleOriginal = original != null && calculated < original ? original : null;

  const managed = variant.manage_inventory !== false;
  const stock = finite(variant.inventory_quantity) ?? 0;
  const maxQuantity = managed ? Math.min(MAX_LINE_QUANTITY, Math.max(0, stock)) : MAX_LINE_QUANTITY;

  const pairs = single ? [] : variantOptionPairs(variant, titlesById);
  return {
    pairs,
    view: {
      id: str(variant.id),
      title: str(variant.title),
      sku: strOrNull(variant.sku),
      options: Object.fromEntries(pairs),
      price: money(calculated),
      original_price: saleOriginal != null ? money(saleOriginal) : null,
      on_sale: saleOriginal != null,
      discount_percent: saleOriginal != null ? Math.round((1 - calculated / saleOriginal) * 100) : null,
      in_stock: maxQuantity > 0,
      max_quantity: maxQuantity,
    },
  };
}

/** Option titles and values by first appearance across variants in seed order; unused options follow. */
function toOptions(rawOptions: RawRecord[], variants: MappedVariant[]): ProductOption[] {
  const byTitle = new Map<string, { id: string; values: string[] }>();
  for (const { pairs } of variants) {
    for (const [title, value] of pairs) {
      const id = str(rawOptions.find((option) => option.title === title)?.id);
      const entry = byTitle.get(title) ?? { id, values: [] };
      if (!entry.values.includes(value)) entry.values.push(value);
      byTitle.set(title, entry);
    }
  }
  return [...byTitle].map(([title, { id, values }]) => ({ id, title, values }));
}

function toSpecs(raw: unknown): ProductSpec[] {
  return list(raw).flatMap((entry) => {
    const spec = record(entry);
    const label = strOrNull(spec.label);
    const value = strOrNull(spec.value);
    return label && value ? [{ label, value }] : [];
  });
}

function toImages(rawImages: unknown, thumbnail: string | null, title: string): ProductImage[] {
  const alt = (index: number) => (index === 0 ? title : `${title}, image ${index + 1}`);
  const images = list(rawImages)
    .map(record)
    .filter((image) => strOrNull(image.url))
    .map((image, index) => ({ image, index }))
    .sort((a, b) => (finite(a.image.rank) ?? 0) - (finite(b.image.rank) ?? 0) || a.index - b.index)
    .map(({ image }, index) => ({ id: str(image.id), url: str(image.url), alt: alt(index) }));
  if (images.length > 0 || !thumbnail) return images;
  return [{ id: 'thumbnail', url: thumbnail, alt: alt(0) }];
}

interface CategoryRef {
  handle: string;
  name: string;
}

/** The leaf category: one no other assigned category names as its parent (first one if ambiguous). */
function leafCategory(rawCategories: unknown): RawRecord | null {
  const categories = list(rawCategories)
    .map(record)
    .filter((category) => strOrNull(category.handle));
  const parentIds = new Set(categories.map((category) => str(category.parent_category_id)));
  return categories.find((category) => !parentIds.has(str(category.id))) ?? categories[0] ?? null;
}

function parentOf(leaf: RawRecord, tree: CategoryNode[]): CategoryRef | null {
  const embedded = record(leaf.parent_category);
  const handle = strOrNull(embedded.handle);
  const name = strOrNull(embedded.name);
  if (handle && name) return { handle, name };
  const parentHandle = findCategory(tree, str(leaf.handle))?.parent_handle;
  const parent = parentHandle ? findCategory(tree, parentHandle) : null;
  return parent ? { handle: parent.handle, name: parent.name } : null;
}

function toBreadcrumbs(category: CategoryRef | null, parent: CategoryRef | null): Breadcrumb[] {
  const crumbs: Breadcrumb[] = [{ label: HOME_LABEL, href: routes.home() }];
  if (parent) crumbs.push({ label: parent.name, href: routes.category(parent.handle) });
  if (category) crumbs.push({ label: category.name, href: routes.category(category.handle) });
  return crumbs;
}

/**
 * The HTTP body of GET /store/products?handle=… → ProductDetail; null when the products array is empty.
 * `categories` is the category tree (listCategories) used to resolve the leaf category's parent.
 */
export function toProductDetail(raw: unknown, categories: CategoryNode[] = []): ProductDetail | null {
  const [first] = list(record(raw).products);
  if (!isRecord(first)) return null;
  const product = first;
  const metadata = record(product.metadata);
  const title = str(product.title);
  const thumbnail = strOrNull(product.thumbnail);

  const rawOptions = list(product.options).map(record);
  const titlesById = new Map(rawOptions.map((option) => [str(option.id), str(option.title)]));
  const rawVariants = inSeedOrder(list(product.variants).map(record));
  const single = rawVariants.length <= 1;
  const mapped = rawVariants.map((variant) => toVariant(variant, titlesById, single));
  const variants = mapped.map(({ view }) => view);

  const defaultVariant = variants.find((variant) => variant.in_stock) ?? variants[0];
  const prices = variants.map((variant) => variant.price.amount);

  const leaf = leafCategory(product.categories);
  const category = leaf ? { handle: str(leaf.handle), name: str(leaf.name) } : null;
  const parent = leaf ? parentOf(leaf, categories) : null;

  return {
    id: str(product.id),
    handle: str(product.handle),
    title,
    subtitle: strOrNull(product.subtitle),
    brand: str(metadata.brand),
    description: str(product.description).trim(),
    images: toImages(product.images, thumbnail, title),
    thumbnail,
    options: single ? [] : toOptions(rawOptions, mapped),
    variants,
    default_variant_id: defaultVariant?.id ?? '',
    specs: toSpecs(metadata.specs),
    category,
    breadcrumbs: toBreadcrumbs(category, parent),
    in_stock: variants.some((variant) => variant.in_stock),
    price_from: money(prices.length > 0 ? Math.min(...prices) : 0),
  };
}
