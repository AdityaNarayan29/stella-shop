import type { ExecArgs } from '@medusajs/framework/types';
import { ContainerRegistrationKeys } from '@medusajs/framework/utils';

/** Placeholder so `make setup` runs end to end. E1-T4 replaces it with the idempotent commerce seed. */
export default async function seed({ container }: ExecArgs): Promise<void> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  logger.info('seed: commerce setup pending');
}
