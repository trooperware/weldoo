import type { AcademyDetail } from "@/lib/academy/queries";
import { eventAddressLine } from "@/lib/events/location";
import { isVirtualEvent } from "@/lib/events/presentation";

const utc = (value: string | Date) => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escapeText = (value: string) => Array.from(value).filter(c => c === "\n" || c === "\r" || c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127).join("").replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");

// Fold UTF-8 content lines at character boundaries; continuation space counts as an octet.
function fold(line: string) {
  const parts: string[] = []; let part = "", bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 75) { parts.push(part); part = " "; bytes = 1; }
    part += char; bytes += size;
  }
  parts.push(part); return parts.join("\r\n");
}

export type CalendarEventItem=Pick<AcademyDetail,"id"|"starts_at"|"ends_at"|"title"|"description"|"location"|"online_url"|"event_address"|"event_city"|"event_country">;
function eventLines(item: CalendarEventItem, origin: string, now:Date, route="events") {
  if (!item.starts_at || !Number.isFinite(Date.parse(item.starts_at))) return null;
  const virtual = isVirtualEvent(item);
  const location = virtual ? "Online" : [item.location, eventAddressLine({address:item.event_address,city:item.event_city,country:item.event_country})].filter(Boolean).join(" — ");
  const lines = ["BEGIN:VEVENT", `UID:${item.id}@weldoo`, `DTSTAMP:${utc(now)}`, `DTSTART:${utc(item.starts_at)}`];
  if (item.ends_at && Number.isFinite(Date.parse(item.ends_at)) && Date.parse(item.ends_at) > Date.parse(item.starts_at)) lines.push(`DTEND:${utc(item.ends_at)}`);
  lines.push(`SUMMARY:${escapeText(item.title)}`, `DESCRIPTION:${escapeText(item.description)}`, `LOCATION:${escapeText(location)}`, `URL:${new URL(`/${route}/${item.id}`, origin).href}`, "END:VEVENT");
  return lines;
}

export function eventsCalendarExport(items:CalendarEventItem[],origin:string,now=new Date()){
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Weldoo//Events//EN","CALSCALE:GREGORIAN",...items.flatMap(item=>eventLines(item,origin,now)??[]),"END:VCALENDAR"];
 return lines.map(fold).join("\r\n")+"\r\n";
}
export function eventCalendarExport(item:CalendarEventItem,origin:string,now=new Date()){
 return eventLines(item,origin,now)?eventsCalendarExport([item],origin,now):null;
}

export function courseCalendarExport(item:CalendarEventItem,origin:string,now=new Date()){
 const event=eventLines(item,origin,now,'academy');if(!event)return null;
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Weldoo//Academy//EN','CALSCALE:GREGORIAN',...event,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
