import {premiumResponse} from "@/lib/plans/freemium";
import { NextResponse } from "next/server";

import { publishNotificationEvent } from "@/lib/notifications/events";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connectionIdSchema, updateConnectionSchema } from "@/lib/validators/connection";
import type { Tables, TablesUpdate } from "@/types/database";

type ConnectionRouteProps = {
  params: Promise<{
    connectionId: string;
  }>;
};

export async function PATCH(request: Request, { params }: ConnectionRouteProps) {
  const { connectionId } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ message: "Sign in to continue.", status: "error" }, { status: 401 });
  }

  const parsed = updateConnectionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !connectionIdSchema.safeParse(connectionId).success) {
    return NextResponse.json(
      { message: "Invalid connection action.", status: "error" },
      { status: 400 },
    );
  }
  const payload = parsed.data;
  if(payload.action!=='reject'){const denied=await premiumResponse();if(denied)return denied;}
  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("id").eq("id", user.id).eq("status", "active").eq("onboarding_completed", true).maybeSingle();
  if (profileError) return NextResponse.json({ message: "Could not verify your profile. Try again.", status: "error" }, { status: 503 });
  if (!profile) return NextResponse.json({ message: "An active, complete profile is required.", status: "error" }, { status: 403 });

  const { data: connection, error: loadError } = await supabase
    .from("connections")
    .select("id, requester_profile_id, recipient_profile_id, status")
    .eq("id", connectionId)
    .maybeSingle();

  if (loadError) return NextResponse.json({ message: "Could not load this request. Try again.", status: "error" }, { status: 503 });
  if (!connection) {
    return NextResponse.json(
      { message: "Connection request not found.", status: "error" },
      { status: 404 },
    );
  }

  const connectionRow = connection as Pick<
    Tables<"connections">,
    "id" | "recipient_profile_id" | "requester_profile_id" | "status"
  >;

  if (payload.action === "accept" && connectionRow.recipient_profile_id !== user.id) {
    return NextResponse.json(
      { message: "Only the recipient can accept this request.", status: "error" },
      { status: 403 },
    );
  }

  if (payload.action === "reject" && connectionRow.recipient_profile_id !== user.id) {
    return NextResponse.json(
      { message: "Only the recipient can reject this request.", status: "error" },
      { status: 403 },
    );
  }

  if (payload.action === "cancel" && connectionRow.requester_profile_id !== user.id) {
    return NextResponse.json(
      { message: "Only the requester can cancel this request.", status: "error" },
      { status: 403 },
    );
  }

  if (connectionRow.status !== "pending") {
    return NextResponse.json(
      { message: "Only pending requests can be changed here.", status: "error" },
      { status: 409 },
    );
  }

  if (payload.action === "accept") {
    const { data: requester, error: requesterError } = await supabase.from("profiles")
      .select("id").eq("id", connectionRow.requester_profile_id).eq("status", "active").eq("onboarding_completed", true).maybeSingle();
    if (requesterError) return NextResponse.json({ message: "Could not verify this member. Try again.", status: "error" }, { status: 503 });
    if (!requester) return NextResponse.json({ message: "This member is no longer available. You can ignore this invitation.", status: "error" }, { status: 409 });
  }

  const nextStatus =
    payload.action === "accept"
      ? "accepted"
      : payload.action === "reject"
        ? "rejected"
        : "cancelled";
  const updatePayload: TablesUpdate<"connections"> = {
    responded_at: payload.action === "cancel" ? null : new Date().toISOString(),
    status: nextStatus,
  };

  const { data: updatedConnection, error } = await supabase
    .from("connections")
    .update(updatePayload as never)
    .eq("id", connectionId)
    .eq("status", "pending")
    .eq(
      payload.action === "cancel" ? "requester_profile_id" : "recipient_profile_id",
      user.id,
    )
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ message: "Could not update this request. Please refresh and try again.", status: "error" }, { status: 409 });
  }

  if (!updatedConnection) {
    return NextResponse.json(
      { message: "Connection request could not be updated.", status: "error" },
      { status: 409 },
    );
  }

  if (payload.action === "accept") {
    await publishNotificationEvent({
      actorProfileId: user.id,
      recipientProfileId: connectionRow.requester_profile_id,
      targetPath: "/network",
      type: "connection_accepted",
    });
  }

  return NextResponse.json({
    message:
      payload.action === "accept"
        ? "Connection accepted."
        : payload.action === "reject"
          ? "Connection rejected."
          : "Connection request cancelled.",
    status: "success",
  });
}

export async function DELETE(_request: Request, { params }: ConnectionRouteProps) {
  const denied=await premiumResponse(); if(denied)return denied;
  const { connectionId } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Sign in to continue.", status: "error" }, { status: 401 });
  if (!connectionIdSchema.safeParse(connectionId).success) return NextResponse.json({ message: "Invalid connection.", status: "error" }, { status: 400 });
  const { data: profile, error: profileError } = await supabase.from("profiles").select("id").eq("id", user.id).eq("status", "active").eq("onboarding_completed", true).maybeSingle();
  if (profileError) return NextResponse.json({ message: "Could not verify your profile. Try again.", status: "error" }, { status: 503 });
  if (!profile) return NextResponse.json({ message: "An active, complete profile is required.", status: "error" }, { status: 403 });
  // CAS and participant conditions apply to the deletion itself, as well as RLS.
  const { data, error } = await supabase.from("connections").delete().eq("id", connectionId).eq("status", "accepted")
    .or(`requester_profile_id.eq.${user.id},recipient_profile_id.eq.${user.id}`).select("id").maybeSingle();
  if (error) return NextResponse.json({ message: "Could not remove this connection. Please try again.", status: "error" }, { status: 503 });
  if (!data) return NextResponse.json({ message: "This accepted connection is no longer available. Refresh to check its status.", status: "error" }, { status: 409 });
  return NextResponse.json({ message: "Connection removed. Conversation history has been kept.", status: "success" });
}
