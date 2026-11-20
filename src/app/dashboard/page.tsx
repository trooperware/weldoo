import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/ui";
import { requireCompletedOnboarding } from "@/lib/auth/session";
import { signOutAction } from "@/server/actions/auth";
import Link from "next/link";

export default async function DashboardPage() {
  const { profile, user } = await requireCompletedOnboarding();

  return (
    <AppShell auth={{ email: user.email, profileType: profile.profile_type }}>
      <main className="px-torch-16 py-torch-32 torch-wide:px-torch-24 torch-desktop:px-torch-32">
        <section className="mx-auto max-w-4xl rounded-torch-md border border-[var(--torch-border)] bg-white p-torch-24 shadow-weldoo-sm">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-torch-indigo">
            Private area
          </p>
          <h1 className="mt-torch-12 text-3xl font-bold tracking-normal text-torch-ink">
            Weldoo dashboard
          </h1>
          <p className="mt-torch-12 text-sm leading-torch-1-4 text-torch-muted">
            Signed in as <span className="font-semibold text-torch-ink">{user.email}</span>.
            Your current profile type is{" "}
            <span className="font-semibold text-torch-ink">
              {profile.profile_type}
            </span>
            . The product dashboard will be implemented after onboarding.
          </p>
          <div className="mt-torch-24 flex flex-col gap-torch-12 torch-wide:flex-row">
            <Link
              className="inline-flex h-11 items-center justify-center rounded-torch-sm border border-weldoo-border-light bg-white px-torch-20 text-sm font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href="/saved/jobs"
            >
              My Jobs
            </Link>
            {profile.profile_type === "professional" ? (
              <Link
                className="inline-flex h-11 items-center justify-center rounded-torch-sm bg-torch-gradient-indigo px-torch-20 text-sm font-semibold text-white shadow-weldoo-md transition hover:brightness-105"
                href="/profile/edit"
              >
                Edit professional profile
              </Link>
            ) : null}
            {profile.profile_type === "company" ? (
              <>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-torch-sm bg-torch-gradient-indigo px-torch-20 text-sm font-semibold text-white shadow-weldoo-md transition hover:brightness-105"
                  href="/company/edit"
                >
                  Edit company profile
                </Link>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-torch-sm border border-weldoo-border-light bg-white px-torch-20 text-sm font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
                  href="/company/jobs"
                >
                  Manage jobs
                </Link>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-torch-sm border border-weldoo-border-light bg-white px-torch-20 text-sm font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
                  href="/company/applications"
                >
                  Review applications
                </Link>
              </>
            ) : null}
            {profile.profile_type === "training_provider" ? (
              <>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-torch-sm bg-torch-gradient-indigo px-torch-20 text-sm font-semibold text-white shadow-weldoo-md transition hover:brightness-105"
                  href="/training-provider/edit"
                >
                  Edit training provider profile
                </Link>
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-torch-sm border border-weldoo-border-light bg-white px-torch-20 text-sm font-semibold text-weldoo-slate shadow-weldoo-sm transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
                  href="/training-provider/academy"
                >
                  Manage Academy
                </Link>
              </>
            ) : null}
          </div>
          <form action={signOutAction} className="mt-torch-16">
            <Button type="submit" variant="ghost">
              Sign out
            </Button>
          </form>
        </section>
      </main>
    </AppShell>
  );
}
