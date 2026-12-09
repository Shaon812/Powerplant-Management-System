import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (formerly middleware) only performs the cheap root redirect. Real
 * session validation happens in the client AuthGuard, because the refresh
 * cookie is path-scoped to /api/v1/auth and is not sent on page requests.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const target = request.cookies.has("pp360_at") ? "/dashboard" : "/login";
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
