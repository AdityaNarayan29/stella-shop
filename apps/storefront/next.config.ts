import type { NextConfig } from 'next';

type RemotePattern = { protocol: 'http' | 'https'; hostname: string; port: string; pathname: string };

/** MEDIA_HOSTS ("host[:port],host[:port]") → next/image remotePatterns, one http and one https pattern per host. */
export function remotePatternsFromMediaHosts(mediaHosts: string | undefined): RemotePattern[] {
  const hosts = (mediaHosts ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return hosts.flatMap((entry) => {
    const { hostname, port } = new URL(`http://${entry}`);
    return (['http', 'https'] as const).map((protocol) => ({ protocol, hostname, port, pathname: '/**' }));
  });
}

// next.config.ts is the one place besides src/lib/env.ts allowed to read process.env (it cannot import server-only).
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['@hire-stella/ui', 'lucide-react'],
  },
  images: {
    remotePatterns: remotePatternsFromMediaHosts(process.env.MEDIA_HOSTS || 'localhost:9000'),
    // Next 16 refuses to optimise images from private hosts. Local dev and E2E serve media from localhost:9000;
    // production media hosts are public, so this stays off there.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== 'production',
  },
};

export default nextConfig;
