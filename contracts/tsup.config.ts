import { defineConfig } from 'tsup';

// Emits ESM (storefront) + CJS (Medusa backend, whose `medusa build` output is CommonJS and does not transpile
// workspace TypeScript) + .d.ts. Built by `make setup`, CI and the backend Dockerfile before anything else.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  target: 'node22',
});
