import { NextResponse, type NextRequest } from "next/server";
import { isProtectedRoute } from "@/lib/auth/route-access";

const AUTH_PATHS = [
  "/owner",
  "/owner/verify-secret",
  "/admin/login",
  "/admin/verify-otp",
  "/employee/login",
  "/employee/verify-otp",
] as const;

function isAuthPage(pathname: string): boolean {
  return AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isAuthPage(pathname)) {
    return NextResponse.next();
  }

  if (!isProtectedRoute(pathname)) {
    return NextResponse.next();
  }

  // Authentication is handled by client-side guards and backend authorization.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/owner/:path*",
    "/employee/:path*",
  ],
};
