import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getPostAuthRedirectPath, getSafeRedirectPath } from "@/lib/auth/redirects";
import { getCurrentProfile, getCurrentUser } from "@/lib/auth/session";

type SignUpPageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
    redirectTo?: string;
  }>;
};

function getOAuthErrorMessage(error?: string, message?: string) {
  if (!error) return undefined;
  const detail = message ? ` ${message}` : "";

  if (error === "oauth_provider") return "Unsupported OAuth provider.";
  if (error === "oauth_callback") return `OAuth sign up could not be completed.${detail}`;

  return `OAuth sign up could not be started. Please try again.${detail}`;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const [{ error, message, redirectTo }, user, profile] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getCurrentProfile(),
  ]);

  if (user) {
    redirect(
      getPostAuthRedirectPath({
        onboardingCompleted: Boolean(profile?.onboarding_completed),
        redirectTo,
      }),
    );
  }

  const safeRedirectTo = redirectTo ? getSafeRedirectPath(redirectTo) : undefined;

  return (
    <AuthCard
      activeTab="sign-up"
      redirectTo={safeRedirectTo}
      description={
        <>
          Already have an account?{" "}
          <Link className="font-medium text-weldoo-indigo" href={safeRedirectTo ? { pathname: "/auth/sign-in", query: { redirectTo: safeRedirectTo } } : "/auth/sign-in"}>
            Sign in
          </Link>
        </>
      }
      footer={
        <>
          By signing up you agree to our <span className="underline">Terms</span> and{" "}
          <span className="underline">Privacy Policy</span>.
        </>
      }
      title="Join Weldoo"
    >
      <SignUpForm oauthError={getOAuthErrorMessage(error, message)} redirectTo={safeRedirectTo} />
    </AuthCard>
  );
}
