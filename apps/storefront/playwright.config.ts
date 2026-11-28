import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import { E2E_BACKEND_URL, E2E_BASE_URL, publishableKey, REPO_ROOT } from './e2e/helpers/env';

/**
 * E2E harness (docs/CONVENTIONS.md → Testing). Runs against the full seed from `make setup`, with the built apps:
 * `make e2e` builds first, then Playwright starts the backend from .medusa/server and the storefront with
 * `next start`. Outside CI an already running server on the same URL is reused.
 */
const STOREFRONT_DIR = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_DIR = path.join(REPO_ROOT, 'apps', 'backend');
const CI = Boolean(process.env.CI);

const DOTENV = path.join(STOREFRONT_DIR, 'node_modules', '.bin', 'dotenv');
const MEDUSA = path.join(BACKEND_DIR, 'node_modules', '.bin', 'medusa');
const LINK_STATIC = path.join(BACKEND_DIR, 'scripts', 'link-static.mjs');
const ENV_FILES = `-e ${path.join(REPO_ROOT, '.env')} -e ${path.join(REPO_ROOT, '.env.example')}`;

const backendPort = new URL(E2E_BACKEND_URL).port || '9000';
const storefrontPort = new URL(E2E_BASE_URL).port || '3100';

const MUTATING = /\.mutating\.spec\.ts$/;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: E2E_BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      testIgnore: MUTATING,
      use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 } },
    },
    {
      name: 'desktop',
      testIgnore: MUTATING,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      // Specs that change shared fixtures (stock, prices, orders) run one at a time, after everything else.
      name: 'mutating',
      testMatch: MUTATING,
      dependencies: ['mobile', 'desktop'],
      fullyParallel: false,
      workers: 1,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: [
    {
      name: 'backend',
      // Medusa serves /static from <cwd>/static, but the seed uploads into apps/backend/static: link the two first.
      command: `node ${LINK_STATIC} && ${DOTENV} ${ENV_FILES} -- ${MEDUSA} start`,
      cwd: path.join(BACKEND_DIR, '.medusa', 'server'),
      url: new URL('/health', E2E_BACKEND_URL).toString(),
      // The storefront scripts export PORT=3100; the backend must listen on its own port.
      env: { PORT: backendPort },
      reuseExistingServer: !CI,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      name: 'storefront',
      command: `${DOTENV} ${ENV_FILES} -- next start -p ${storefrontPort}`,
      cwd: STOREFRONT_DIR,
      url: new URL('/api/health', E2E_BASE_URL).toString(),
      // `next start` runs in production mode, where the storefront needs an explicit publishable key.
      env: {
        PORT: storefrontPort,
        MEDUSA_BACKEND_URL: E2E_BACKEND_URL,
        MEDUSA_PUBLISHABLE_KEY: publishableKey(),
      },
      reuseExistingServer: !CI,
      timeout: 120_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
});
