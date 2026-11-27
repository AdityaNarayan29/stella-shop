import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findRepoRoot, getRepoRoot } from './repo-root';

describe('findRepoRoot', () => {
  it('returns the first ancestor that contains pnpm-workspace.yaml', () => {
    const exists = (file: string) => file === path.join('/repo', 'pnpm-workspace.yaml');
    expect(findRepoRoot('/repo/apps/storefront/src/lib', exists)).toBe('/repo');
  });

  it('returns the start directory when it is the root', () => {
    const exists = (file: string) => file === path.join('/repo', 'pnpm-workspace.yaml');
    expect(findRepoRoot('/repo', exists)).toBe('/repo');
  });

  it('throws when no ancestor contains pnpm-workspace.yaml', () => {
    expect(() => findRepoRoot('/nowhere/deep', () => false)).toThrow(/Could not find the repo root/);
  });
});

describe('getRepoRoot', () => {
  it('resolves the real monorepo root', () => {
    const root = getRepoRoot();
    expect(existsSync(path.join(root, 'pnpm-workspace.yaml'))).toBe(true);
    expect(existsSync(path.join(root, 'apps', 'storefront'))).toBe(true);
  });
});
