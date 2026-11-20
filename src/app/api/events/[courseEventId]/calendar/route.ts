import { readEventDetail } from "@/lib/events/detail";
import { eventCalendarExport } from "@/lib/events/calendar-export";
import { z } from "zod";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
export async function GET(request: Request, { params }: { params: Promise<{ courseEventId: string }> }) {
  const { courseEventId } = await params;
  if (!z.string().uuid().safeParse(courseEventId).success) return Response.json({message:"Event not found."},{status:404,headers});
  try {
    const item = await readEventDetail(courseEventId);
    if (!item) return Response.json({message:"Event not found."},{status:404,headers});
    const content = eventCalendarExport(item, new URL(request.url).origin);
    if (!content) return Response.json({message:"This event does not have a date yet."},{status:422,headers});
    return new Response(content,{headers:{...headers,"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":`attachment; filename="weldoo-event-${item.id}.ics"`}});
  } catch { return Response.json({message:"Could not export this event. Please try again."},{status:503,headers}); }
}
