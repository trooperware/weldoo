import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";

import { publishNotificationEvent } from "@/lib/notifications/events";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createConnectionSchema } from "@/lib/validators/connection";
import type { TablesInsert, Tables } from "@/types/database";

export async function POST(request: Request) {
  const denied=await premiumResponse(); if(denied)return denied;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ message: "Sign in to connect.", status: "error" }, { status: 401 });
  }

  const payload = createConnectionSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json(
      { message: "Choose a valid member and a note of up to 300 characters.", status: "error" },
      { status: 400 },
    );
  }
  const { recipientProfileId } = payload.data;
  const message = payload.data.message || null;

  if (recipientProfileId === user.id) {
    return NextResponse.json(
      { message: "You cannot connect with your own profile.", status: "error" },
      { status: 400 },
    );
  }

  const { data: currentProfile, error: profileError } = await supabase
    .from("profiles")
    .select("id, status, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) return NextResponse.json({ message: "Could not verify your profile. Try again.", status: "error" }, { status: 503 });
  const profile = currentProfile as Pick<
    Tables<"profiles">,
    "id" | "onboarding_completed" | "status"
  > | null;

  if (!profile?.onboarding_completed || profile.status !== "active") {
    return NextResponse.json(
      { message: "Complete your profile before sending connection requests.", status: "error" },
      { status: 403 },
    );
  }

  const { data: recipient, error: recipientError } = await supabase.from("profiles")
    .select("id").eq("id", recipientProfileId).eq("status", "active").eq("onboarding_completed", true).maybeSingle();
  if (recipientError) return NextResponse.json({ message: "Could not verify this member. Try again.", status: "error" }, { status: 503 });
  if (!recipient) return NextResponse.json({ message: "This member is not available to connect.", status: "error" }, { status: 404 });

  const insertPayload: TablesInsert<"connections"> = {
    message,
    recipient_profile_id: recipientProfileId,
    requester_profile_id: user.id,
    status: "pending",
  };

  const { data, error } = await supabase
    .from("connections")
    .insert([insertPayload] as never)
    .select("id")
    .single();

  if (error) {
    const duplicate = error.code === "23505";
    return NextResponse.json(
      {
        message: duplicate
          ? "There is already an active connection request with this profile."
          : "Could not send the connection request. Please try again.",
        status: "error",
      },
      { status: duplicate ? 409 : 400 },
    );
  }
  const connection = data as Pick<Tables<"connections">, "id">;

  await publishNotificationEvent({
    actorProfileId: user.id,
    body: message,
    recipientProfileId,
    targetPath: "/network/invitations",
    type: "connection_request",
  });

  return NextResponse.json({
    connectionId: connection.id,
    message: "Connection request sent.",
    status: "success",
  });
}
