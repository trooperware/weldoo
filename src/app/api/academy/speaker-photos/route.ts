import {academyCatalogEnabled} from '@/lib/academy/catalog';
import { NextResponse } from "next/server";

import { AcademyActionError, academyActionFailure } from "@/lib/academy/action-access";
import { requireCourseManagement } from "@/lib/academy/course-management-access";
import { normalizeEventCover } from "@/lib/events/cover-storage";
import { EVENT_SPEAKER_PHOTO_BUCKET, EVENT_SPEAKER_PHOTO_MAX_BYTES, EVENT_SPEAKER_PHOTO_TYPES } from "@/lib/events/speaker-photos";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireCourseManagement(request);
    if (!academyCatalogEnabled()) throw new AcademyActionError(404, "Speaker photos are not available yet.");
    if (Number(request.headers.get("content-length")) > EVENT_SPEAKER_PHOTO_MAX_BYTES + 65536) throw new AcademyActionError(413, "Use an image of 3 MB or less.");
    const form = await request.formData().catch(() => null);
    const file = form?.get("photo");
    if (!form || [...form.keys()].some(key => key !== "photo") || form.getAll("photo").length !== 1 || !(file instanceof File) || !EVENT_SPEAKER_PHOTO_TYPES.includes(file.type))
      throw new AcademyActionError(400, "Choose one JPG, PNG or WebP speaker photo.");
    const bytes = await normalizeEventCover(file);
    const path = `${user.id}/${crypto.randomUUID()}.webp`;
    const { error } = await supabase.storage.from(EVENT_SPEAKER_PHOTO_BUCKET).upload(path, bytes, { contentType: "image/webp", cacheControl: "0", upsert: false });
    if (error) throw new AcademyActionError(503, "Could not upload the photo. Please retry.");
    return NextResponse.json({ status: "success", path });
  } catch (error) { return academyActionFailure(error); }
}
