import type { MedusaContainer } from '@medusajs/framework/types';
import { Modules } from '@medusajs/framework/utils';
import { createCollectionsWorkflow, updateCollectionsWorkflow } from '@medusajs/medusa/core-flows';
import type { SeedCollection } from '../../seed-data';

/** Upserts the collections by handle; returns handle → product_collection id. */
export async function seedCollections(
  container: MedusaContainer,
  collections: readonly SeedCollection[],
): Promise<Map<string, string>> {
  const service = container.resolve(Modules.PRODUCT);
  const ids = new Map<string, string>();
  for (const collection of collections) {
    const [existing] = await service.listProductCollections({ handle: collection.handle });
    if (existing) {
      if (existing.title !== collection.title) {
        await updateCollectionsWorkflow(container).run({
          input: { selector: { id: existing.id }, update: { title: collection.title } },
        });
      }
      ids.set(collection.handle, existing.id);
      continue;
    }
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: [{ handle: collection.handle, title: collection.title }] },
    });
    const created = result[0];
    if (!created) {
      throw new Error(`seed: could not create collection ${collection.handle}`);
    }
    ids.set(collection.handle, created.id);
  }
  return ids;
}
