// Seed types from @stella-shop/contracts. The backend compiles to CommonJS and the contracts declaration is ESM,
// so the types are taken through a `resolution-mode: import` type import (see src/lib/contracts-runtime.ts).
type Contracts = typeof import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' }});

export type SeedCategory = import('@stella-shop/contracts', { with: {
  'resolution-mode': 'import',
}}).SeedCategory;
export type SeedProduct = import('@stella-shop/contracts', { with: {
  'resolution-mode': 'import',
}}).SeedProduct;
export type SeedVariant = import('@stella-shop/contracts', { with: {
  'resolution-mode': 'import',
}}).SeedVariant;
export type SeedImageMotif = import('@stella-shop/contracts', { with: {
  'resolution-mode': 'import',
}}).SeedImageMotif;
export type SeedMode = import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' }}).SeedMode;
export type FixtureHandle = Contracts['FIXTURE_HANDLES'][number];
export type CollectionHandle = NonNullable<SeedProduct['collections']>[number];
export type SeedPalette = SeedCategory['palette'];
