import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAppShellAuth, requireCompletedOnboarding } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My jobs | Weldoo" };

export default async function MyJobsPage() {
  await requireCompletedOnboarding();
  const auth = await getAppShellAuth();
  redirect(auth?.publicProfileHref ? `${auth.publicProfileHref}?tab=jobs` : "/onboarding");
}
