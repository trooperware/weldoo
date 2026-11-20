import { NextResponse } from "next/server";
import { z } from "zod";

import { networkMutualsEnabled, readMutualConnections } from "@/lib/network/mutual-connections";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const querySchema = z.object({ profileId: z.uuid(), page: z.coerce.number().int().min(1).max(100000) });
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ status: "error", message: "Sign in to view mutual connections." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const query = querySchema.safeParse({ profileId: params.get("profileId"), page: params.get("page") ?? 1 });
  if (!query.success || params.getAll("profileId").length !== 1 || params.getAll("page").length > 1 || query.data.profileId === user.id) {
    return NextResponse.json({ status: "error", message: "Invalid profile or page." }, { status: 400, headers });
  }
  if (!networkMutualsEnabled()) return NextResponse.json({ status: "error", message: "Mutual connections are not available yet." }, { status: 503, headers });
  try {
    const result = await readMutualConnections(supabase, [query.data.profileId], query.data.profileId, query.data.page);
    const count = result.counts.find((row) => row.profileId === query.data.profileId);
    if (!count) return NextResponse.json({ status: "error", message: "This profile is not available." }, { status: 404, headers });
    return NextResponse.json({ status: "success", members: result.members, page: query.data.page, totalCount: count.count, totalPages: Math.max(1, Math.ceil(count.count / 20)) }, { headers });
  } catch {
    return NextResponse.json({ status: "error", message: "Could not load mutual connections. Please try again." }, { status: 503, headers });
  }
}
