import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

const BACKEND_TIMEOUT_MS = 2000;

async function backendIsUp(): Promise<boolean> {
  try {
    const response = await fetch(new URL('/health', env.MEDUSA_BACKEND_URL), {
      cache: 'no-store',
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Liveness of the storefront plus whether the Medusa backend's /health answered 2xx within 2 s. */
export async function GET(): Promise<Response> {
  const backend = await backendIsUp();
  return Response.json({ ok: true, backend }, { headers: { 'cache-control': 'no-store' } });
}
