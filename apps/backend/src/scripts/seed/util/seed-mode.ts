type SeedMode = import('@stella-shop/contracts', { with: { 'resolution-mode': 'import' }}).SeedMode;

const MODES: Record<SeedMode, true> = { minimal: true, full: true };

/** Parses SEED_MODE (contracts/env.md): `minimal` or `full`, default `full`. Throws on anything else. */
export function parseSeedMode(value: string | undefined): SeedMode {
  const mode = value?.trim() || 'full';
  if (!Object.hasOwn(MODES, mode)) {
    throw new Error(`SEED_MODE must be one of ${Object.keys(MODES).join(', ')}; got "${mode}"`);
  }
  return mode as SeedMode;
}
