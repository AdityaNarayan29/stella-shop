// Jest setup for the backend (unit and integration:http), per the Medusa testing docs.
const { MetadataStorage } = require('@medusajs/framework/mikro-orm/core');

// Medusa's test runner creates throwaway databases on the server named by DB_HOST / DB_PORT / DB_USERNAME /
// DB_PASSWORD (defaults: localhost:5432, user postgres). Derive them from DATABASE_URL (Compose locally, CI
// services in CI) unless they are already set explicitly.
if (process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL);
  process.env.DB_HOST ??= url.hostname;
  process.env.DB_PORT ??= url.port || '5432';
  process.env.DB_USERNAME ??= decodeURIComponent(url.username);
  process.env.DB_PASSWORD ??= decodeURIComponent(url.password);
}

MetadataStorage.clear();
