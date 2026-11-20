import { getSupabaseDiagnosticFetch } from "@/lib/supabase/performance";
import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getServerSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export function createSupabaseAdminClient() {
  const { serviceRoleKey, url } = getServerSupabaseEnv();

  if (!serviceRoleKey) {
    throw new Error("Missing Supabase service role key.");
  }

  return createClient<Database>(url, serviceRoleKey, {
    global: { fetch: getSupabaseDiagnosticFetch() },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
