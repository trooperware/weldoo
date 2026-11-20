import {readAcademyDetail} from '@/lib/academy/detail';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {courseCalendarExport} from '@/lib/events/calendar-export';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(request:Request,{params}:{params:Promise<{courseEventId:string}>}){
 if(!academyCatalogEnabled())return new Response(null,{status:404,headers});
 try{const item=await readAcademyDetail((await params).courseEventId);if(!item||item.type!=='webinar')return new Response(null,{status:404,headers});const content=courseCalendarExport(item,new URL(request.url).origin);if(!content)return new Response(null,{status:422,headers});return new Response(content,{headers:{...headers,'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':`attachment; filename="weldoo-webinar-${item.id}.ics"`}});}catch{return new Response(null,{status:503,headers});}
}
