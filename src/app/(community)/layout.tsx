import { AppShell } from "@/components/app/app-shell";
import type { ReactNode } from "react";
import { getAppShellAuth } from "@/lib/auth/session";

// One shared shell keeps navigation mounted while section data streams in.
export default async function CommunityLayout({ children }: { children: ReactNode }) {
  return <AppShell auth={await getAppShellAuth()}>{children}</AppShell>;
}
