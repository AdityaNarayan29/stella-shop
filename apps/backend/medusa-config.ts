import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { defineConfig, loadEnv } from '@medusajs/framework/utils';

// The only backend file that reads env (docs/CONVENTIONS.md). Package scripts load .env then .env.example with
// dotenv-cli; loadEnv additionally picks up an optional apps/backend/.env.<NODE_ENV>.
loadEnv(process.env.NODE_ENV || 'development', process.cwd());

const WORKER_MODES = ['shared', 'worker', 'server'] as const;
type WorkerMode = (typeof WORKER_MODES)[number];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name} (see .env.example)`);
  }
  return value;
}

function workerMode(value: string | undefined): WorkerMode {
  const mode = value ?? 'shared';
  if (!(WORKER_MODES as readonly string[]).includes(mode)) {
    throw new Error(`MEDUSA_WORKER_MODE must be one of ${WORKER_MODES.join(', ')}; got "${mode}"`);
  }
  return mode as WorkerMode;
}

/**
 * The admin code Medusa generates imports `@medusajs/dashboard` (entry) and `@medusajs/admin-shared` (i18n
 * virtual module). Both are dependencies of `@medusajs/admin-bundler`, which pnpm's isolated linker does not
 * expose to this package, so Vite cannot resolve them. Resolve their ESM entries through the chain Medusa installs
 * them by and alias them, so `medusa build` and `medusa develop` work with the default linker
 * (docs/ARCHITECTURE.md, Decisions).
 */
const ADMIN_BUNDLER_DEPS = [
  { name: '@medusajs/dashboard', find: /^@medusajs\/dashboard$/, esmEntry: 'dist/app.mjs' },
  { name: '@medusajs/admin-shared', find: /^@medusajs\/admin-shared$/, esmEntry: 'dist/index.mjs' },
];

function adminBundlerDepAliases(): { find: RegExp; replacement: string }[] {
  const fromMedusa = createRequire(require.resolve('@medusajs/medusa/package.json'));
  const fromBundler = createRequire(fromMedusa.resolve('@medusajs/admin-bundler/package.json'));
  return ADMIN_BUNDLER_DEPS.map(({ name, find, esmEntry }) => ({
    find,
    replacement: join(dirname(fromBundler.resolve(`${name}/package.json`)), esmEntry),
  }));
}

const redisUrl = requireEnv('REDIS_URL');

/**
 * Card payments through Stripe, only when STRIPE_API_KEY is set (test keys for the demo). The provider registers
 * as pp_stripe_stripe; the seed adds it to the UAE region. Pay on delivery (pp_system_default) is always there.
 * Payments are authorised at checkout and captured from the admin (Medusa's default manual capture).
 */
const stripeApiKey = process.env.STRIPE_API_KEY;
const paymentModule = stripeApiKey
  ? [
      {
        resolve: '@medusajs/medusa/payment',
        options: {
          providers: [
            {
              resolve: '@medusajs/medusa/payment-stripe',
              id: 'stripe',
              options: {
                apiKey: stripeApiKey,
                webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || undefined,
              },
            },
          ],
        },
      },
    ]
  : [];

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: requireEnv('DATABASE_URL'),
    redisUrl,
    workerMode: workerMode(process.env.MEDUSA_WORKER_MODE),
    http: {
      storeCors: requireEnv('STORE_CORS'),
      adminCors: requireEnv('ADMIN_CORS'),
      authCors: requireEnv('AUTH_CORS'),
      jwtSecret: requireEnv('JWT_SECRET'),
      // Must equal COOKIES.jwt.maxAgeSeconds in contracts (7 days).
      jwtExpiresIn: requireEnv('JWT_EXPIRES_IN'),
      cookieSecret: requireEnv('COOKIE_SECRET'),
    },
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === 'true',
    backendUrl: requireEnv('MEDUSA_BACKEND_URL'),
    vite: () => ({
      resolve: { alias: adminBundlerDepAliases() },
    }),
  },
  // No Caching Module: it is behind the WIP `caching` feature flag in Medusa 2.23.1 (docs/ARCHITECTURE.md).
  modules: [
    ...paymentModule,
    {
      resolve: '@medusajs/medusa/event-bus-redis',
      options: { redisUrl },
    },
    {
      resolve: '@medusajs/medusa/workflow-engine-redis',
      options: { redis: { redisUrl } },
    },
    {
      resolve: '@medusajs/medusa/locking',
      options: {
        providers: [
          {
            resolve: '@medusajs/medusa/locking-redis',
            id: 'locking-redis',
            is_default: true,
            options: { redisUrl: requireEnv('LOCKING_REDIS_URL') },
          },
        ],
      },
    },
    {
      resolve: '@medusajs/medusa/file',
      options: {
        providers: [
          {
            resolve: '@medusajs/medusa/file-local',
            id: 'local',
            options: { backend_url: requireEnv('MEDIA_BASE_URL') },
          },
        ],
      },
    },
  ],
});
