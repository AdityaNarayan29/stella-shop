import { afterEach, describe, expect, it, vi } from 'vitest';
import nextConfig, { remotePatternsFromMediaHosts } from '../../next.config';

describe('remotePatternsFromMediaHosts', () => {
  it('builds an http and an https pattern per host:port', () => {
    expect(remotePatternsFromMediaHosts('localhost:9000, media.example.test')).toEqual([
      { protocol: 'http', hostname: 'localhost', port: '9000', pathname: '/**' },
      { protocol: 'https', hostname: 'localhost', port: '9000', pathname: '/**' },
      { protocol: 'http', hostname: 'media.example.test', port: '', pathname: '/**' },
      { protocol: 'https', hostname: 'media.example.test', port: '', pathname: '/**' },
    ]);
  });

  it('returns no patterns for an empty list', () => {
    expect(remotePatternsFromMediaHosts('')).toEqual([]);
    expect(remotePatternsFromMediaHosts(' , ')).toEqual([]);
    expect(remotePatternsFromMediaHosts(undefined)).toEqual([]);
  });
});

describe('next.config', () => {
  it('optimizes HireStella UI and lucide imports', () => {
    expect(nextConfig.experimental?.optimizePackageImports).toEqual(['@hire-stella/ui', 'lucide-react']);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('derives images.remotePatterns from MEDIA_HOSTS', async () => {
    vi.stubEnv('MEDIA_HOSTS', 'cdn.example.test:8443');
    vi.resetModules();
    const { default: config } = await import('../../next.config');
    expect(config.images?.remotePatterns).toEqual([
      { protocol: 'http', hostname: 'cdn.example.test', port: '8443', pathname: '/**' },
      { protocol: 'https', hostname: 'cdn.example.test', port: '8443', pathname: '/**' },
    ]);
  });

  it('falls back to the contract default when MEDIA_HOSTS is empty', async () => {
    vi.stubEnv('MEDIA_HOSTS', '');
    vi.resetModules();
    const { default: config } = await import('../../next.config');
    expect(config.images?.remotePatterns).toEqual(remotePatternsFromMediaHosts('localhost:9000'));
  });
});
