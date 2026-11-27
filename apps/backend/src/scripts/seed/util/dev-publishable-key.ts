import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { SEED_COMMERCE } from '../../../lib/contracts-runtime';
import { REPO_ROOT } from '../../../lib/repo-root';

/** Absolute path of the dev publishable key file (`<repo>/.stella/dev-publishable-key`, gitignored). */
export const DEV_PUBLISHABLE_KEY_PATH = join(REPO_ROOT, SEED_COMMERCE.dev_publishable_key_file);

/** Writes the publishable key token for local dev; the storefront reads it when MEDUSA_PUBLISHABLE_KEY is unset. */
export async function writeDevPublishableKey(
  token: string,
  path: string = DEV_PUBLISHABLE_KEY_PATH,
): Promise<string> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${token}\n`, { encoding: 'utf8', mode: 0o600 });
  return path;
}
