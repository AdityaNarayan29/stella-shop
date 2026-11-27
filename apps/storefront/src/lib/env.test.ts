import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const fsMock = vi.hoisted(() => ({ readFileSync: vi.fn() }));
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return { ...actual, readFileSync: fsMock.readFileSync };
});

vi.mock('@/lib/repo-root', () => ({ getRepoRoot: () => '/repo' }));

const { parseEnv, getPublishableKey } = await import('./env');

const KEY_FILE = path.join('/repo', '.stella', 'dev-publishable-key');

describe('parseEnv', () => {
  it('fills the contract defaults when nothing is set', () => {
    expect(parseEnv({})).toEqual({
      NODE_ENV: 'development',
      MEDUSA_BACKEND_URL: 'http://localhost:9000',
      MEDUSA_PUBLISHABLE_KEY: undefined,
      STOREFRONT_URL: 'http://localhost:3100',
      PORT: 3100,
      MEDIA_HOSTS: 'localhost:9000',
      STOREFRONT_PROXY_SECRET: 'dev-proxy-secret-change-me',
    });
  });

  it('treats empty strings (as written in .env.example) as unset', () => {
    const env = parseEnv({ MEDUSA_PUBLISHABLE_KEY: '', MEDIA_HOSTS: '', PORT: '' });
    expect(env.MEDUSA_PUBLISHABLE_KEY).toBeUndefined();
    expect(env.MEDIA_HOSTS).toBe('localhost:9000');
    expect(env.PORT).toBe(3100);
  });

  it('reads explicit values', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      MEDUSA_BACKEND_URL: 'https://api.example.test',
      MEDUSA_PUBLISHABLE_KEY: 'pk_123',
      PORT: '4000',
    });
    expect(env).toMatchObject({
      NODE_ENV: 'production',
      MEDUSA_BACKEND_URL: 'https://api.example.test',
      MEDUSA_PUBLISHABLE_KEY: 'pk_123',
      PORT: 4000,
    });
  });

  it('throws naming the invalid variable', () => {
    expect(() => parseEnv({ MEDUSA_BACKEND_URL: 'not a url' })).toThrow(/MEDUSA_BACKEND_URL/);
  });
});

describe('getPublishableKey', () => {
  beforeEach(() => {
    fsMock.readFileSync.mockReset();
  });

  it('prefers MEDUSA_PUBLISHABLE_KEY and does not touch the file', () => {
    const env = parseEnv({ NODE_ENV: 'development', MEDUSA_PUBLISHABLE_KEY: 'pk_env' });
    expect(getPublishableKey(env)).toBe('pk_env');
    expect(fsMock.readFileSync).not.toHaveBeenCalled();
  });

  it('falls back to <repo>/.stella/dev-publishable-key in development', () => {
    fsMock.readFileSync.mockReturnValue('pk_from_file\n');
    expect(getPublishableKey(parseEnv({ NODE_ENV: 'development' }))).toBe('pk_from_file');
    expect(fsMock.readFileSync).toHaveBeenCalledWith(KEY_FILE, 'utf8');
  });

  it('throws a clear message in development when the file is missing', () => {
    fsMock.readFileSync.mockImplementation(() => {
      throw new Error('ENOENT');
    });
    expect(() => getPublishableKey(parseEnv({ NODE_ENV: 'development' }))).toThrow(/make setup/);
  });

  it('throws in production when unset, without reading the file', () => {
    fsMock.readFileSync.mockReturnValue('pk_from_file');
    expect(() => getPublishableKey(parseEnv({ NODE_ENV: 'production' }))).toThrow(
      /MEDUSA_PUBLISHABLE_KEY is not set/,
    );
    expect(fsMock.readFileSync).not.toHaveBeenCalled();
  });
});
