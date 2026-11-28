import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from '../../lib/repo-root';

/**
 * Stock photos (CC0 / Public Domain Mark, via Openverse) that replace the generated SVGs for the products and
 * categories listed in manifest.json. Anything not listed keeps its generated image. Files are read from the source
 * tree through REPO_ROOT so the same path works from src/ and from the built .medusa/server tree.
 */
export const SEED_PHOTOS_DIR = join(REPO_ROOT, 'apps', 'backend', 'src', 'scripts', 'seed-photos');

export interface SeedPhotoEntry {
  kind: 'product' | 'category';
  handle: string;
  file: string;
  license: string;
}

export interface SeedPhotoFile {
  filename: string;
  mimeType: 'image/jpeg';
  content: Buffer;
}

let cache: Map<string, SeedPhotoEntry[]> | undefined;

function manifest(): Map<string, SeedPhotoEntry[]> {
  if (cache) {
    return cache;
  }
  const entries = JSON.parse(
    readFileSync(join(SEED_PHOTOS_DIR, 'manifest.json'), 'utf8'),
  ) as SeedPhotoEntry[];
  cache = new Map();
  for (const entry of entries) {
    const key = `${entry.kind}:${entry.handle}`;
    cache.set(key, [...(cache.get(key) ?? []), entry]);
  }
  return cache;
}

/** Photos for a product or category, in manifest order (empty when it has none). */
export function seedPhotos(kind: SeedPhotoEntry['kind'], handle: string): SeedPhotoFile[] {
  return (manifest().get(`${kind}:${handle}`) ?? []).map((entry) => ({
    filename: entry.file.replace(/^.*\//, ''),
    mimeType: 'image/jpeg' as const,
    content: readFileSync(join(SEED_PHOTOS_DIR, entry.file)),
  }));
}

/** image_version for a photo set: changes whenever a photo is added, removed, reordered or edited. */
export function photoVersion(files: readonly SeedPhotoFile[]): string {
  const hash = createHash('sha256');
  for (const file of files) {
    hash.update(file.filename).update('\0').update(file.content).update('\0');
  }
  return `photo:${hash.digest('hex').slice(0, 16)}`;
}
