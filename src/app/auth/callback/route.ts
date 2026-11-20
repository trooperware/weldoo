import { NextResponse, type NextRequest } from "next/server";

import { getPostAuthRedirectPath, getSafeRedirectPath } from "@/lib/auth/redirects";
import { getAuthRequestOrigin } from "@/lib/auth/request-origin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function isPkceVerifierMismatch(message: string) {
  const normalizedMessage = message.toLowerCase();

  return (
    normalizedMessage.includes("code challenge") ||
    normalizedMessage.includes("code verifier")
  );
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = getAuthRequestOrigin(request);
  const code = requestUrl.searchParams.get("code");
  const error = requestUrl.searchParams.get("error");
  const errorDescription = requestUrl.searchParams.get("error_description");
  const requestedNext = requestUrl.searchParams.get("next");
  const source = requestUrl.searchParams.get("source");
  const authErrorPath = source === "sign-up" ? "/auth/sign-up" : "/auth/sign-in";
  const next =
    requestedNext === "/auth/reset-password"
      ? requestedNext
      : getSafeRedirectPath(requestedNext);

  if (error) {
    const errorUrl = new URL(
      next === "/settings/linkedin-import" ? next : authErrorPath,
      origin,
    );
    errorUrl.searchParams.set("error", "oauth_callback");
    errorUrl.searchParams.set("redirectTo", getSafeRedirectPath(next));
    if (errorDescription) {
      errorUrl.searchParams.set("message", errorDescription);
    }

    return NextResponse.redirect(errorUrl);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      const signInUrl = new URL(authErrorPath, origin);
      if (!source && isPkceVerifierMismatch(exchangeError.message) && next === "/onboarding") {
        signInUrl.searchParams.set("emailConfirmed", "1");
        signInUrl.searchParams.set("redirectTo", next);
      } else {
        signInUrl.searchParams.set("error", "oauth_callback");
        signInUrl.searchParams.set("message", exchangeError.message);
        signInUrl.searchParams.set("redirectTo", getSafeRedirectPath(next));
      }

      return NextResponse.redirect(signInUrl);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      if (next === "/auth/reset-password") {
        return NextResponse.redirect(new URL(next, origin));
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .maybeSingle();
      const profile = profileData as { onboarding_completed: boolean | null } | null;
      const destination = getPostAuthRedirectPath({
        onboardingCompleted: Boolean(profile?.onboarding_completed),
        redirectTo: next,
      });

      return NextResponse.redirect(new URL(destination, origin));
    }
  }

  return NextResponse.redirect(new URL(next, origin));
}
