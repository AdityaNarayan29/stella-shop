import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { photoVersion, SEED_PHOTOS_DIR, type SeedPhotoEntry, seedPhotos } from '../index';

const entries = JSON.parse(readFileSync(join(SEED_PHOTOS_DIR, 'manifest.json'), 'utf8')) as SeedPhotoEntry[];

describe('seed photos', () => {
  it('lists only files that exist, as JPEGs under 200 KB', () => {
    for (const entry of entries) {
      const path = join(SEED_PHOTOS_DIR, entry.file);
      expect(existsSync(path)).toBe(true);
      const bytes = readFileSync(path);
      expect(bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
      expect(bytes.length).toBeLessThan(200 * 1024);
    }
  });

  it('uses only licences that need no attribution', () => {
    expect(new Set(entries.map((e) => e.license))).toEqual(new Set(['cc0', 'pdm']));
  });

  it('gives a stable version that changes with the photo set', () => {
    const handle = entries.find((e) => e.kind === 'product')?.handle ?? '';
    const photos = seedPhotos('product', handle);
    expect(photos.length).toBeGreaterThan(0);
    expect(photoVersion(photos)).toBe(photoVersion(seedPhotos('product', handle)));
    expect(photoVersion(photos.slice(0, 1))).not.toBe(photoVersion([...photos].reverse()));
    expect(photoVersion(photos)).toMatch(/^photo:[0-9a-f]{16}$/);
  });

  it('returns nothing for products without photos', () => {
    expect(seedPhotos('product', 'no-such-product')).toEqual([]);
  });
});
