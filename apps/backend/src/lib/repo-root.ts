import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const WORKSPACE_MARKER = 'pnpm-workspace.yaml';

/**
 * Walks up from `start` to the first directory containing pnpm-workspace.yaml. Works from src/ (ts-node, Jest)
 * and from the built .medusa/server tree alike, because both live inside the repo. Never uses process.cwd().
 */
export function findRepoRoot(start: string): string {
  let dir = start;
  for (;;) {
    if (existsSync(join(dir, WORKSPACE_MARKER))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error(`Could not find ${WORKSPACE_MARKER} above ${start}`);
    }
    dir = parent;
  }
}

/** Absolute path of the monorepo root (the directory holding pnpm-workspace.yaml). */
export const REPO_ROOT = findRepoRoot(__dirname);

/** Local runtime state such as the dev publishable key (gitignored). */
export const STELLA_DIR = join(REPO_ROOT, '.stella');
