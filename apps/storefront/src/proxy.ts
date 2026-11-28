import { COOKIES } from '@stella-shop/contracts';
import { type NextRequest, NextResponse } from 'next/server';
import { accountGuard } from '@/lib/auth/account-guard';

/** Next 16 proxy (formerly middleware). Redirects signed-out visitors away from customer pages under /account. */
export function proxy(request: NextRequest): NextResponse {
  const result = accountGuard({
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    jwt: request.cookies.get(COOKIES.jwt.name)?.value,
    now: Math.floor(Date.now() / 1000),
  });
  if (result.action === 'next') return NextResponse.next();

  const response = NextResponse.redirect(new URL(result.location, request.url));
  if (result.clearJwt) response.cookies.delete({ name: COOKIES.jwt.name, path: '/' });
  return response;
}

export const config = {
  matcher: ['/account/:path*'],
};
