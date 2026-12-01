import { getSupabaseDiagnosticFetch } from "@/lib/supabase/performance";
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { getPublicSupabaseEnv, hasPublicSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/database";
import { pageRequiresSession, signInDestination } from "@/lib/auth/page-access";

export async function updateSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const requiresSession = pageRequiresSession(request.nextUrl.pathname);

  function redirectToSignIn() {
    const redirect = NextResponse.redirect(signInDestination(request.nextUrl),
      request.method === "GET" || request.method === "HEAD" ? 307 : 303);
    // Keep token refresh/deletion cookies when replacing the response.
    response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
    redirect.headers.set("Cache-Control", "private, no-store, max-age=0");
    return redirect;
  }

  if (!hasPublicSupabaseEnv()) {
    return requiresSession ? redirectToSignIn() : response;
  }

  const { url, anonKey } = getPublicSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    global: { fetch: getSupabaseDiagnosticFetch() },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const authStarted = performance.now();
  // Refresh and verify the signed token here; pages/actions still verify the live user.
  const { data, error } = await supabase.auth.getClaims();
  if (requiresSession && (error || !data?.claims?.sub)) {
    response = redirectToSignIn();
  }
  response.headers.append("Server-Timing", `session;dur=${(performance.now() - authStarted).toFixed(1)}`);

  return response;
}
