import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { findRepoRoot, REPO_ROOT, STELLA_DIR } from '../repo-root';

describe('REPO_ROOT', () => {
  it('is the monorepo root, two levels above apps/backend', () => {
    const expected = resolve(__dirname, '../../../../..');
    expect(REPO_ROOT).toBe(expected);
    expect(existsSync(join(REPO_ROOT, 'pnpm-workspace.yaml'))).toBe(true);
    expect(existsSync(join(REPO_ROOT, 'apps', 'backend', 'package.json'))).toBe(true);
  });

  it('puts .stella at the repo root', () => {
    expect(STELLA_DIR).toBe(join(REPO_ROOT, '.stella'));
  });

  it('does not depend on process.cwd()', () => {
    const cwd = process.cwd();
    const elsewhere = mkdtempSync(join(tmpdir(), 'stella-cwd-'));
    try {
      process.chdir(elsewhere);
      expect(findRepoRoot(__dirname)).toBe(REPO_ROOT);
    } finally {
      process.chdir(cwd);
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });
});

describe('findRepoRoot', () => {
  let tmp: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'stella-root-'));
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  it('returns the nearest ancestor holding pnpm-workspace.yaml', () => {
    writeFileSync(join(tmp, 'pnpm-workspace.yaml'), 'packages: []\n');
    const deep = join(tmp, 'apps', 'backend', '.medusa', 'server', 'src', 'lib');
    mkdirSync(deep, { recursive: true });
    expect(findRepoRoot(deep)).toBe(tmp);
  });

  it('throws when no workspace file exists above the start directory', () => {
    const deep = join(tmp, 'a', 'b');
    mkdirSync(deep, { recursive: true });
    // tmpdir() is outside any pnpm workspace on dev machines and CI runners.
    expect(() => findRepoRoot(deep)).toThrow(/pnpm-workspace\.yaml/);
  });
});
