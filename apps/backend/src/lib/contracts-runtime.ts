type Contracts = typeof import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' }});

/**
 * Runtime constants the backend takes from the built @stella-shop/contracts package. The backend compiles to
 * CommonJS (`medusa build`), so this loads the package's CJS entry (dist/index.cjs) with require().
 *
 * Why require() and not `import { … } from '@stella-shop/contracts'`: the contracts package.json lists a single
 * top-level `types` (dist/index.d.ts, ESM) for both conditions, so TypeScript (module Node16) treats the package
 * as ESM-only from a CommonJS file and fails with TS1479. Types come from the ESM declaration via the
 * resolution-mode type import above; the value is the CJS build. Other backend files import contract values from here.
 */
const contracts: Contracts = require('@stella-shop/contracts');

export const {
  CATALOG_SORTS,
  CATALOG_PAGE_SIZES,
  CATALOG_DEFAULT_PAGE_SIZE,
  CATALOG_SCAN_CAP,
  CATALOG_MAX_QUERY_LENGTH,
  CATALOG_MAX_BRANDS,
  SEED_COMMERCE,
} = contracts;
