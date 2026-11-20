import { createSupabaseServerClient } from "@/lib/supabase/server";
import { eventsCalendarExport,type CalendarEventItem } from "@/lib/events/calendar-export";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
 try{
  const supabase=await createSupabaseServerClient(),items:CalendarEventItem[]=[];
  let cursor:string|undefined;
  for(;;){
   let query=supabase.from('course_events').select('id, title, description, starts_at, ends_at, location, online_url').eq('type','sector_event').eq('status','published').not('starts_at','is',null).order('id',{ascending:true}).limit(200);
   if(cursor)query=query.gt('id',cursor);
   const {data,error}=await query;
   if(error)throw Error('Calendar unavailable.');
   const rows=(data??[]) as CalendarEventItem[];
   items.push(...rows.filter(item=>item.starts_at&&Number.isFinite(Date.parse(item.starts_at))));
   if(items.length>10000)return Response.json({message:'This calendar is too large to export.'},{status:422,headers});
   if(rows.length<200)break;
   cursor=rows.at(-1)!.id;
  }
  const content=eventsCalendarExport(items,new URL(request.url).origin);
  if(new TextEncoder().encode(content).length>10*1024*1024)return Response.json({message:'This calendar is too large to export.'},{status:422,headers});
  return new Response(content,{headers:{...headers,'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'attachment; filename="weldoo-events.ics"'}});
 }catch{return Response.json({message:'Could not export events. Please try again.'},{status:503,headers});}
}
