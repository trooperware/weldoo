import { readWithVerifiedUser } from "@/lib/auth/verified-read";
import { cache } from "react";
import { redirect } from "next/navigation";

import { getNotificationDropdownData, type NotificationDropdownData } from "@/lib/notifications/queries";
import { getUnreadContactRequestCount } from "@/lib/contact/queries";
import { getUnreadMessageCount } from "@/lib/messages/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export type CurrentProfile = Pick<
  Tables<"profiles">,
  | "avatar_url"
  | "display_name"
  | "headline"
  | "id"
  | "location"
  | "onboarding_completed"
  | "profile_type"
  | "status"
>;

const getCurrentProfileByUserId = cache(async (userId: string): Promise<CurrentProfile | null> => {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, profile_type, status, display_name, headline, avatar_url, location, onboarding_completed")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
});

// Request-scoped only: never share authentication results between users.
export const getCurrentUser = cache(async () => {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
});

export async function requireUser(redirectTo = "/dashboard") {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(redirectTo)}`);
  }

  return user;
}

export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return getCurrentProfileByUserId(user.id);
}

export async function requireCompletedOnboarding() {
  const user = await requireUser();
  const profile = await getCurrentProfileByUserId(user.id);

  if (!profile?.onboarding_completed) {
    redirect("/onboarding");
  }

  return { profile, user };
}

export const getAppShellIdentity = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const result = await readWithVerifiedUser(supabase, async id => {
    const { data, error } = await supabase.from("profiles")
      .select("id, profile_type, status, display_name, headline, avatar_url, location, onboarding_completed, companies!companies_owner_profile_id_fkey(id, logo_url), training_providers!training_providers_owner_profile_id_fkey(id, logo_url)")
      .eq("id", id).maybeSingle();
    if (error) throw error;
    return data as unknown as (CurrentProfile & { companies: Pick<Tables<"companies">, "id" | "logo_url">[]; training_providers: Pick<Tables<"training_providers">, "id" | "logo_url">[] }) | null;
  }, getCurrentUser);
  if (!result) return undefined;
  const { user, data: profile } = result;
  const first = <T,>(value: T | T[] | null | undefined): T | null => Array.isArray(value) ? value[0] ?? null : value ?? null;
  const organisation = profile?.profile_type === "company" ? first(profile.companies) : profile?.profile_type === "training_provider" ? first(profile.training_providers) : null;
  const avatarUrl = organisation?.logo_url ?? profile?.avatar_url ?? null;
  const publicProfileHref = profile?.profile_type === "professional" ? `/professionals/${profile.id}` : organisation?.id ? `/${profile?.profile_type === "company" ? "companies" : "training-providers"}/${organisation.id}` : null;

  return {
    avatarUrl,
    displayName: profile?.display_name ?? user.email?.split("@")[0] ?? "Weldoo member",
    email: user.email,
    headline: profile?.headline ?? null,
    location: profile?.location ?? null,
    profileId: profile?.id ?? user.id,
    publicProfileHref,
    onboardingCompleted: profile?.onboarding_completed ?? false,
    profileType: profile?.profile_type ?? null,
    status: profile?.status ?? null,
  };
});

// Header counters are not on the critical path for section content.
export const getAppShellAuth = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const [identity, counters] = await Promise.all([
    getAppShellIdentity(),
    readWithVerifiedUser(supabase, async id => {
      const [contact, messages, notificationData] = await Promise.all([
        getUnreadContactRequestCount(supabase, id).catch(() => undefined),
        getUnreadMessageCount(supabase, id).catch(() => undefined),
        getNotificationDropdownData(supabase, id).catch((): NotificationDropdownData => ({ items: [], unreadCount: 0, unavailable: true })),
      ]);
      return { contact, messages, notificationData };
    }, getCurrentUser),
  ]);
  if (!identity || !counters || counters.user.id !== identity.profileId) return undefined;
  const { contact, messages, notificationData } = counters.data;
  return { ...identity, notificationData, unreadContactRequestCount: contact,
    unreadMessageCount: contact !== undefined && messages !== undefined ? contact + messages : undefined,
    unreadMessageCountUnavailable: contact === undefined || messages === undefined };
});
