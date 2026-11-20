import {academyCatalogEnabled} from '@/lib/academy/catalog';
import { NextResponse } from "next/server";

import { AcademyActionError, academyActionFailure } from "@/lib/academy/action-access";
import { requireCourseManagement } from "@/lib/academy/course-management-access";
import { normalizeEventCover } from "@/lib/events/cover-storage";
import { EVENT_COVER_MAX_BYTES, EVENT_COVER_TYPES } from "@/lib/events/covers";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireCourseManagement(request);
    if (!academyCatalogEnabled()) throw new AcademyActionError(404, "Course covers are not available yet.");
    if (Number(request.headers.get("content-length")) > EVENT_COVER_MAX_BYTES + 65536) throw new AcademyActionError(413, "Use an image of 3 MB or less.");
    const form = await request.formData().catch(() => null);
    const file = form?.get("image");
    if (!form || [...form.keys()].some(key => key !== "image") || form.getAll("image").length !== 1 || !(file instanceof File) || !EVENT_COVER_TYPES.includes(file.type))
      throw new AcademyActionError(400, "Choose one JPG, PNG or WebP lesson image.");
    const bytes = await normalizeEventCover(file);
    const path = `${user.id}/${crypto.randomUUID()}.webp`;
    const { error } = await supabase.storage.from('academy-lesson-images').upload(path, bytes, { contentType: "image/webp", cacheControl: "0", upsert: false });
    if (error) throw new AcademyActionError(503, "Could not upload the image. Please retry.");
    return NextResponse.json({ status: "success", path });
  } catch (error) { return academyActionFailure(error); }
}
