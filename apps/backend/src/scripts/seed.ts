import type { ExecArgs, Logger } from '@medusajs/framework/types';
import { ContainerRegistrationKeys } from '@medusajs/framework/utils';
import { seedCatalog } from './seed/catalog';
import { seedCommerce } from './seed/commerce';
import { writeDevPublishableKey } from './seed/util/dev-publishable-key';
import { parseSeedMode } from './seed/util/seed-mode';

/**
 * `make seed` / `medusa exec ./src/scripts/seed.ts`. Idempotent (contracts/seed.md): commerce setup, then the
 * catalog step. SEED_MODE is minimal (fixtures only) | full (default: fixtures plus the mock catalog).
 * Never creates customers or orders.
 */
export default async function seed({ container }: ExecArgs): Promise<void> {
  const logger = container.resolve<Logger>(ContainerRegistrationKeys.LOGGER);
  const mode = parseSeedMode(process.env.SEED_MODE);
  logger.info(`seed: starting (SEED_MODE=${mode})`);

  const commerce = await seedCommerce(container);
  const keyPath = await writeDevPublishableKey(commerce.publishableKeyToken);
  logger.info(`seed: publishable key written to ${keyPath}`);

  const catalog = await seedCatalog(container, commerce, mode);

  logger.info(
    `seed: done (1 region, 1 sales channel, 1 stock location, ${commerce.shippingOptionIds.length} shipping options, ` +
      `1 publishable key, ${catalog.categories} categories, ${catalog.collections} collections, ` +
      `${catalog.products} products)`,
  );
}
