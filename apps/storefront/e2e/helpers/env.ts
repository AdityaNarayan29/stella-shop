import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_COMMERCE } from '@stella-shop/contracts';
import { findRepoRoot } from '../../src/lib/repo-root';

/** E2E settings (contracts/env.md → E2E). Test setup is one of the few places allowed to read env vars. */
const fromEnv = (name: string, fallback: string): string => {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
};

export const REPO_ROOT = findRepoRoot(path.dirname(fileURLToPath(import.meta.url)));

/** The storefront under test (Playwright `baseURL`). */
export const E2E_BASE_URL = fromEnv('E2E_BASE_URL', 'http://localhost:3100');

/** The Medusa backend the helpers call directly (Store and Admin API). */
export const E2E_BACKEND_URL = fromEnv('E2E_BACKEND_URL', 'http://localhost:9000');

export const ADMIN_EMAIL = fromEnv('MEDUSA_ADMIN_EMAIL', 'admin@stella.shop.test');
export const ADMIN_PASSWORD = fromEnv('MEDUSA_ADMIN_PASSWORD', 'stella-admin-dev');

let cachedKey: string | undefined;

/**
 * The publishable key for Store API calls: MEDUSA_PUBLISHABLE_KEY when set, otherwise the key the seed wrote to
 * <repo root>/.stella/dev-publishable-key.
 */
export function publishableKey(): string {
  if (cachedKey) return cachedKey;
  const fromVar = process.env.MEDUSA_PUBLISHABLE_KEY?.trim();
  if (fromVar) {
    cachedKey = fromVar;
    return cachedKey;
  }
  const file = path.join(REPO_ROOT, SEED_COMMERCE.dev_publishable_key_file);
  let key = '';
  try {
    key = readFileSync(file, 'utf8').trim();
  } catch {
    throw new Error(
      `E2E needs the seeded publishable key, but ${file} could not be read. Run \`make setup\`.`,
    );
  }
  if (!key) throw new Error(`${file} is empty. Run \`make seed\` to rewrite it.`);
  cachedKey = key;
  return cachedKey;
}
