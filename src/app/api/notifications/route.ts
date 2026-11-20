import { getCurrentUser } from "@/lib/auth/session";
import { readWithVerifiedUser } from "@/lib/auth/verified-read";
import { NextResponse } from "next/server";

import {
  getNotificationDropdownData,
  markAllNotificationsRead,
} from "@/lib/notifications/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type NotificationsPayload = {
  action?: "mark_all_read";
};

export async function GET() {
  const started = performance.now();
  const supabase = await createSupabaseServerClient();
  let authMs = 0, dbMs = 0;
  const timing = () => ({ "Cache-Control": "private, no-store", "Server-Timing": `auth;dur=${authMs.toFixed(1)}, db;dur=${dbMs.toFixed(1)}, total;dur=${(performance.now()-started).toFixed(1)}` });
  try {
    const result = await readWithVerifiedUser(supabase, id => getNotificationDropdownData(supabase, id), getCurrentUser);
    if (!result) return NextResponse.json({ message: "Sign in to continue.", status: "error" }, { status: 401, headers: timing() });
    authMs = result.authMs; dbMs = result.dbMs;
    return NextResponse.json({ data: result.data, status: "success" }, { headers: timing() });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load notifications.", status: "error" }, { status: 400, headers: timing() });
  }
}

export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ message: "Sign in to continue.", status: "error" }, { status: 401 });
  }

  const payload = (await request.json()) as NotificationsPayload;

  if (payload.action !== "mark_all_read") {
    return NextResponse.json(
      { message: "Invalid notification action.", status: "error" },
      { status: 400 },
    );
  }

  try {
    await markAllNotificationsRead(supabase, user.id);

    return NextResponse.json({
      message: "Notifications marked as read.",
      status: "success",
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Unable to update notifications.",
        status: "error",
      },
      { status: 400 },
    );
  }
}
