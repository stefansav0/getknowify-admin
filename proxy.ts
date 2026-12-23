import { NextRequest, NextResponse } from "next/server";

import { verifyToken } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get("admin_token")?.value;

  const publicRoutes = ["/login"];

  // Public routes
  if (publicRoutes.includes(pathname)) {
    if (token) {
      try {
        await verifyToken(token);

        return NextResponse.redirect(
          new URL("/dashboard", request.url)
        );
      } catch {
        const response = NextResponse.next();

        response.cookies.delete("admin_token");

        return response;
      }
    }

    return NextResponse.next();
  }

  // Missing token
  if (!token) {
    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }

  // Verify authentication
  try {
    const admin = await verifyToken(token);

    // New Year Wishes — Superadmin only
    if (
      (pathname === "/new-year-wishes" ||
        pathname.startsWith("/new-year-wishes/")) &&
      admin.role !== "superadmin"
    ) {
      return new NextResponse("Access denied", {
        status: 403,
      });
    }

    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(
      new URL("/login", request.url)
    );

    response.cookies.delete("admin_token");

    return response;
  }
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/users/:path*",
    "/blogs/:path*",
    "/letters/:path*",
    "/quizzes/:path*",
    "/analytics/:path*",
    "/settings/:path*",
    "/new-year-wishes/:path*",
    "/login",
  ],
};