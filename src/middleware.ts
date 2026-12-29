import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

/**
 * Aturan kontrol akses berbasis peran (RBAC) di level edge middleware.
 * Menjaga keselarasan dengan API guard (/api/iot/telemetry & /api/iot/truck mengizinkan RT dan TRUK).
 */
const ROLE_ROUTE_RULES: readonly { prefix: string; roles: readonly string[] }[] = [
  { prefix: '/warga', roles: ['WARGA'] },
  { prefix: '/rt', roles: ['RT'] },
  { prefix: '/truk', roles: ['TRUK'] },
  { prefix: '/simulator', roles: ['RT', 'TRUK'] },
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const matched = ROLE_ROUTE_RULES.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`),
  );
  if (!matched) {
    return NextResponse.next();
  }

  const secureCookie =
    req.cookies.has('__Secure-authjs.session-token') ||
    req.nextUrl.protocol === 'https:' ||
    req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https';

  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie,
  });

  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = typeof token.role === 'string' ? token.role : '';
  if (!matched.roles.includes(role)) {
    const homeByRole: Record<string, string> = {
      WARGA: '/warga',
      RT: '/rt',
      TRUK: '/truk',
    };
    const fallback = homeByRole[role] ?? '/login';
    return NextResponse.redirect(new URL(fallback, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/warga/:path*', '/rt/:path*', '/truk/:path*', '/simulator/:path*'],
};
