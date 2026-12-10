import {requestZone} from '@/lib/time/request-zone';
import { verifySpeakerPhotos } from "@/lib/events/speaker-photo-storage";
import { getEventDiscovery } from "@/lib/events/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { eventPlatformEnabled } from "@/lib/events/platform";
import { eventLocationEnabled } from "@/lib/events/location";
import { eventAgendaDetailsEnabled, hasAgendaDetails, eventProgramEnabled } from "@/lib/events/program";
import { eventContentEnabled } from "@/lib/events/content";
import { eventCoversEnabled } from "@/lib/events/covers";
import { verifyEventCover } from "@/lib/events/cover-storage";
import { NextResponse } from "next/server";
import { z } from "zod";

import { AcademyActionError, academyActionFailure } from "@/lib/academy/action-access";
import { requireCourseManagement } from "@/lib/academy/course-management-access";
import { parseEventSelection, eventsDiscoveryEnabled } from "@/lib/events/filters";
import { EVENT_CREATE_FIELDS, eventCreateErrors, eventCreatePayload, eventCreateSchema } from "@/lib/validators/event-create";
import type { TablesInsert } from "@/types/database";

export async function POST(request: Request) {
  try {
    const { supabase, user, organisation: provider, ownerColumn } = await requireCourseManagement(request);
    const requestId = request.headers.get("X-Weldoo-Event-Request");
    if (!z.string().uuid().safeParse(requestId).success) throw new AcademyActionError(400, "Use a valid event creation request.");
    const form = await request.formData().catch(() => null);
    if (!form) throw new AcademyActionError(400, "Use a valid event form.");
    for (const key of form.keys()) {
      if (!(EVENT_CREATE_FIELDS as string[]).includes(key) || form.getAll(key).length !== 1 || typeof form.get(key) !== "string")
        throw new AcademyActionError(400, "The form contains unsupported or repeated fields.");
    }
    const parsed = eventCreateSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return NextResponse.json({ status: "error", message: "Review the highlighted fields.", errors: eventCreateErrors(parsed.error) }, { status: 400 });
    const platformEnabled = eventPlatformEnabled();
    if (parsed.data.eventPlatform && !platformEnabled) throw new AcademyActionError(400, "Event platforms are not available yet.");
    const metadataEnabled = eventsDiscoveryEnabled();
    const locationEnabled = eventLocationEnabled();
    if (parsed.data.eventAddress && !locationEnabled) throw new AcademyActionError(400, "Event addresses are not available yet.");
    const programEnabled = eventProgramEnabled();
    if (!eventAgendaDetailsEnabled() && hasAgendaDetails(parsed.data.agendaDays)) throw new AcademyActionError(400, "Session start, end and description are not available yet.");
    if (!programEnabled && (parsed.data.agendaDays.length || parsed.data.speakers.length)) throw new AcademyActionError(400, "Event agenda and speakers are not available yet.");
    const contentEnabled = eventContentEnabled();
    if (!contentEnabled && (parsed.data.audienceRoles.length || parsed.data.expectations.length)) throw new AcademyActionError(400, "Event audience and expectations are not available yet.");
    const coverEnabled = eventCoversEnabled();
    if (parsed.data.coverPath && !coverEnabled) throw new AcademyActionError(400, "Event covers are not available yet.");
    if (!metadataEnabled && [parsed.data.eventCountry, parsed.data.eventCity, parsed.data.eventLanguage].some(Boolean))
      throw new AcademyActionError(400, "Event discovery details are not available yet.");

    // A stable client request ID makes retrying an uncertain response safe, without updating an existing event.
    const readReceipt = async () => {
      const { data, error } = await supabase.from("course_events").select("id, title, status")
        .eq("id", requestId!).eq("type", "sector_event").eq(ownerColumn, provider.id).eq("created_by_profile_id", user.id).maybeSingle();
      if (error) throw new AcademyActionError(503, "Could not confirm the save. Please retry.");
      return data as { id: string; title: string; status: string } | null;
    };
    const receipt = (row: { id: string; title: string; status: string }, repeated = false) => NextResponse.json({
      status: "success", courseEventId: row.id, title: row.title, publicationStatus: row.status,
      message: repeated ? "This request was already saved. Review the saved event before making changes." : row.status === "published" ? "Your event is published." : "Your event is saved as a draft.",
    });
    const existing = await readReceipt();
    if (existing) return receipt(existing, true);
    await verifySpeakerPhotos(supabase, parsed.data.speakers, user.id);
    if (parsed.data.coverPath) await verifyEventCover(supabase, parsed.data.coverPath, user.id);
    const payload = {
      ...eventCreatePayload(parsed.data, metadataEnabled, coverEnabled, contentEnabled, programEnabled, locationEnabled, platformEnabled), id: requestId!, [ownerColumn]: provider.id,
      created_by_profile_id: user.id, published_at: parsed.data.status === "published" ? new Date().toISOString() : null,
    } satisfies TablesInsert<"course_events">;
    // The local Supabase schema currently infers mutations as never; validate the row against its Insert type first.
    const { data, error } = await supabase.from("course_events").insert([payload] as never[]).select("id, title, status").single();
    if (error?.code === "23505") {
      const concurrent = await readReceipt();
      if (concurrent) return receipt(concurrent, true);
      throw new AcademyActionError(409, "This creation request is unavailable. Reload to start a new event.");
    }
    if (error || !data) throw new AcademyActionError(error?.code === "42501" ? 409 : 503, "Could not confirm the save. Please retry.");
    return receipt(data);
  } catch (error) { return academyActionFailure(error); }
}

// Published discovery only; management mutations retain their independent access checks.
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const params = new URL(request.url).searchParams;
  const values = Object.fromEntries([...new Set(params.keys())].map(key => [key, params.getAll(key).length > 1 ? params.getAll(key) : params.get(key) ?? undefined]));
  const selection = parseEventSelection(values,new Date(),await requestZone());
  if (selection.invalid || selection.view !== "grid") return NextResponse.json({ status: "error", message: "Invalid event selection." }, { status: 400, headers });
  if (!eventsDiscoveryEnabled()) return NextResponse.json({ status: "error", message: "Event discovery is not available yet." }, { status: 503, headers });
  try {
    const result = await getEventDiscovery(await createSupabaseServerClient(), selection,await requestZone());
    return NextResponse.json({ status: "success", ...result }, { headers });
  } catch { return NextResponse.json({ status: "error", message: "Could not load more events. Please try again." }, { status: 503, headers }); }
}
