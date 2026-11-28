import type { MedusaContainer } from '@medusajs/framework/types';
import { Modules } from '@medusajs/framework/utils';
import {
  createProductCategoriesWorkflow,
  updateProductCategoriesWorkflow,
} from '@medusajs/medusa/core-flows';
import type { SeedCategory, SeedImageMotif, SeedPalette } from '../../seed-data/types';
import { categorySvg, imageVersion } from '../../seed-images';
import { photoVersion, seedPhotos } from '../../seed-photos';
import { uploadFiles, uploadSvgs } from './upload';

interface CategoryPlan {
  handle: string;
  name: string;
  description: string;
  rank: number;
  parentHandle: string | null;
  palette: SeedPalette;
  motifs: SeedImageMotif[];
}

export interface CategoriesResult {
  /** handle → product_category id, for every category in the tree. */
  ids: Map<string, string>;
  uploads: number;
}

/** Top-level categories first (parents must exist before children), each child with its parent's palette. */
function planTree(tree: readonly SeedCategory[]): CategoryPlan[] {
  const parents = tree.map((c) => ({
    handle: c.handle,
    name: c.name,
    description: c.description,
    rank: c.rank,
    parentHandle: null,
    palette: c.palette,
    motifs: c.children.map((child) => child.motif),
  }));
  const children = tree.flatMap((c) =>
    c.children.map((child) => ({
      handle: child.handle,
      name: child.name,
      description: child.description,
      rank: child.rank,
      parentHandle: c.handle,
      palette: c.palette,
      motifs: [child.motif],
    })),
  );
  return [...parents, ...children];
}

function categoryImageVersion(plan: CategoryPlan): string {
  const photos = seedPhotos('category', plan.handle).slice(0, 1);
  if (photos.length > 0) {
    return photoVersion(photos);
  }
  return imageVersion({ kind: 'category', handle: plan.handle, palette: plan.palette, motifs: plan.motifs });
}

/**
 * Upserts the category tree by handle: is_active true, is_internal false, rank and parent from seed-data, and the
 * generated tile in metadata.image (uploaded again only when metadata.image_version changes).
 */
export async function seedCategories(
  container: MedusaContainer,
  tree: readonly SeedCategory[],
): Promise<CategoriesResult> {
  const service = container.resolve(Modules.PRODUCT);
  const plans = planTree(tree);
  const existing = await service.listProductCategories(
    { handle: plans.map((p) => p.handle) },
    { take: null },
  );
  const byHandle = new Map(existing.map((c) => [c.handle, c]));
  const ids = new Map<string, string>();
  let uploads = 0;

  for (const plan of plans) {
    const current = byHandle.get(plan.handle);
    const parentId = plan.parentHandle === null ? null : ids.get(plan.parentHandle);
    if (parentId === undefined) {
      throw new Error(`seed: parent category "${plan.parentHandle}" of "${plan.handle}" was not seeded`);
    }

    const version = categoryImageVersion(plan);
    const currentMeta = current?.metadata ?? {};
    let image = typeof currentMeta.image === 'string' ? currentMeta.image : undefined;
    if (!image || currentMeta.image_version !== version) {
      const photos = seedPhotos('category', plan.handle).slice(0, 1);
      if (photos.length > 0) {
        [image] = await uploadFiles(container, photos);
      } else {
        const svg = categorySvg({ handle: plan.handle, palette: plan.palette, motifs: plan.motifs });
        [image] = await uploadSvgs(container, [{ filename: `category-${plan.handle}.svg`, svg }]);
      }
      uploads += 1;
    }
    const fields = {
      name: plan.name,
      description: plan.description,
      rank: plan.rank,
      parent_category_id: parentId,
      is_active: true,
      is_internal: false,
      metadata: { ...currentMeta, image, image_version: version },
    };

    if (!current) {
      const { result } = await createProductCategoriesWorkflow(container).run({
        input: { product_categories: [{ handle: plan.handle, ...fields }] },
      });
      const created = result[0];
      if (!created) {
        throw new Error(`seed: could not create category ${plan.handle}`);
      }
      ids.set(plan.handle, created.id);
      continue;
    }

    const unchanged =
      current.name === fields.name &&
      current.description === fields.description &&
      current.rank === fields.rank &&
      (current.parent_category_id ?? null) === parentId &&
      current.is_active &&
      !current.is_internal &&
      currentMeta.image === image &&
      currentMeta.image_version === version;
    if (!unchanged) {
      await updateProductCategoriesWorkflow(container).run({
        input: { selector: { id: current.id }, update: fields },
      });
    }
    ids.set(plan.handle, current.id);
  }
  return { ids, uploads };
}
