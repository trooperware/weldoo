import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { readWithVerifiedUser } from "@/lib/auth/verified-read";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFeedPage } from "@/lib/feed/queries";

function parsePage(value: string | null) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
}

export async function GET(request: Request) {
  const started = performance.now();
  let authMs = 0, dbMs = 0;
  const headers = () => ({ "Cache-Control": "private, no-store", "Server-Timing": `auth;dur=${authMs.toFixed(1)}, db;dur=${dbMs.toFixed(1)}, total;dur=${(performance.now() - started).toFixed(1)}` });
  try {
    const requestUrl = new URL(request.url);
    const page = parsePage(requestUrl.searchParams.get("page"));
    const client = await createSupabaseServerClient();
    const result = await readWithVerifiedUser(client, id => getFeedPage(page, id), getCurrentUser);
    // Failed live verification cannot release the speculative personalized result.
    // Visitors retain the existing public feed behavior.
    authMs = result?.authMs ?? performance.now() - started;
    const publicReadStarted = performance.now();
    const feed = result ? result.data : await getFeedPage(page);
    dbMs = result?.dbMs ?? performance.now() - publicReadStarted;
    return NextResponse.json(feed, { headers: headers() });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Could not load feed posts.",
        status: "error",
      },
      { status: 500, headers: headers() },
    );
  }
}
