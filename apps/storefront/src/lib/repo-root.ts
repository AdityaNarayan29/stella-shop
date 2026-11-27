import { existsSync } from 'node:fs';
import path from 'node:path';

const MARKER = 'pnpm-workspace.yaml';

/**
 * Walks up from `startDir` to the first directory containing pnpm-workspace.yaml (the monorepo root).
 * Throws when none is found, so callers never silently resolve paths against the wrong directory.
 */
export function findRepoRoot(startDir: string, exists: (file: string) => boolean = existsSync): string {
  let dir = path.resolve(startDir);
  for (;;) {
    if (exists(path.join(dir, MARKER))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(`Could not find the repo root: no ${MARKER} in ${startDir} or any parent directory.`);
    }
    dir = parent;
  }
}

let cached: string | undefined;

/** The monorepo root. Resolve repo files such as `.stella/dev-publishable-key` from here, never from the cwd. */
export function getRepoRoot(): string {
  cached ??= findRepoRoot(process.cwd());
  return cached;
}
