import { NextResponse, type NextRequest } from "next/server";

import { apiRequiresSession, hasSessionCookie } from "@/lib/auth/page-access";
import { updateSupabaseSession } from "@/lib/supabase/middleware";
import { responseCacheControl } from "@/lib/response-cache";
import { enforceSiteAccess } from "@/lib/site-access";

export async function proxy(request: NextRequest) {
  const gate = await enforceSiteAccess(request);
  if (gate) return gate;
  if (apiRequiresSession(request.nextUrl.pathname) && !hasSessionCookie(request.cookies.getAll())) {
    return NextResponse.json({ message: "Sign in to continue.", status: "error" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }
  const response = (request.nextUrl.pathname.startsWith("/api/") || request.nextUrl.pathname === "/_next/image")
    ? NextResponse.next()
    : await updateSupabaseSession(request);
  const cacheControl = responseCacheControl(request.nextUrl.pathname, Boolean(process.env.SITE_PASSWORD));
  if (cacheControl) response.headers.set("Cache-Control", cacheControl);
  if (process.env.SITE_PASSWORD) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static/|_next/webpack-hmr).*)",
  ],
};
