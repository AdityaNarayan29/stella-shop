import { COOKIES } from '@stella-shop/contracts';
import { type NextRequest, NextResponse } from 'next/server';
import { accountGuard } from '@/lib/auth/account-guard';
import { rejectedJwtGuard } from '@/lib/auth/rejected-jwt';

/**
 * Next 16 proxy (formerly middleware). Redirects signed-out visitors away from customer pages under /account, and
 * clears a `_stella_jwt` the backend rejected when `requireCustomer` sends the visitor to sign in (see rejected-jwt).
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const input = {
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    jwt: request.cookies.get(COOKIES.jwt.name)?.value,
  };
  const rejected = await rejectedJwtGuard(input);
  const result =
    rejected.action === 'redirect'
      ? rejected
      : accountGuard({ ...input, now: Math.floor(Date.now() / 1000) });
  if (result.action === 'next') return NextResponse.next();

  const response = NextResponse.redirect(new URL(result.location, request.url));
  if (result.clearJwt) response.cookies.delete({ name: COOKIES.jwt.name, path: '/' });
  return response;
}

export const config = {
  matcher: ['/account/:path*'],
};
