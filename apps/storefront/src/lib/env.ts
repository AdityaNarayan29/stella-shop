import 'server-only';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { getRepoRoot } from '@/lib/repo-root';

/**
 * The only reader of the storefront's environment (contracts/env.md → Storefront). Everything here is server-only.
 * Defaults mirror .env.example so a bare `next build` works; production must set real values.
 */
const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MEDUSA_BACKEND_URL: z.preprocess(emptyToUndefined, z.url().default('http://localhost:9000')),
  MEDUSA_PUBLISHABLE_KEY: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  STOREFRONT_URL: z.preprocess(emptyToUndefined, z.url().default('http://localhost:3100')),
  PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().default(3100)),
  MEDIA_HOSTS: z.preprocess(emptyToUndefined, z.string().default('localhost:9000')),
  /** Stripe publishable key (pk_test_… for the demo). Unset: the card option is hidden even if Medusa offers it. */
  STRIPE_PUBLISHABLE_KEY: z.preprocess(emptyToUndefined, z.string().trim().startsWith('pk_').optional()),
  STOREFRONT_PROXY_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default('dev-proxy-secret-change-me'),
  ),
});

export type Env = z.infer<typeof envSchema>;

/** Parses an environment record; throws with every invalid variable named. Exported for tests. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid storefront environment. Fix these variables: ${problems}`);
  }
  return result.data;
}

export const env: Env = parseEnv(process.env);

export const DEV_PUBLISHABLE_KEY_PATH = path.join('.stella', 'dev-publishable-key');

/**
 * MEDUSA_PUBLISHABLE_KEY, otherwise (development only) the key the seed writes to
 * <repo root>/.stella/dev-publishable-key, otherwise throws.
 */
export function getPublishableKey(current: Env = env): string {
  if (current.MEDUSA_PUBLISHABLE_KEY) return current.MEDUSA_PUBLISHABLE_KEY;

  if (current.NODE_ENV === 'development') {
    const file = path.join(getRepoRoot(), DEV_PUBLISHABLE_KEY_PATH);
    let key = '';
    try {
      key = readFileSync(file, 'utf8').trim();
    } catch {
      throw new Error(
        `MEDUSA_PUBLISHABLE_KEY is not set and ${file} could not be read. Run \`make setup\` (or \`make seed\`) to create it, or set MEDUSA_PUBLISHABLE_KEY.`,
      );
    }
    if (!key) {
      throw new Error(`${file} is empty. Run \`make seed\` to rewrite it, or set MEDUSA_PUBLISHABLE_KEY.`);
    }
    return key;
  }

  throw new Error(
    `MEDUSA_PUBLISHABLE_KEY is not set. It is required when NODE_ENV=${current.NODE_ENV}; set it to the publishable key the backend seed printed.`,
  );
}
