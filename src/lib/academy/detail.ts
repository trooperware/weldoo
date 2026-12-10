import {academyCatalogEnabled} from "@/lib/academy/catalog";
import {cache} from "react";
import {z} from "zod";
import {academyDiscoveryEnabled} from "@/lib/academy/discovery";
import {getPublishedAcademyItemById,getSavedCourseEventForCurrentUser,getCourseEventInterestForCurrentUser} from "@/lib/academy/queries";
import {createSupabaseServerClient} from "@/lib/supabase/server";
import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/types/database";
// Request-scoped cache only; personal action state is always read for the current viewer.
export const readAcademyDetail=cache(async(id:string)=> {
 if(!z.string().uuid().safeParse(id).success)return null;
 return getPublishedAcademyItemById(await createSupabaseServerClient(),id,{courseMetadata:academyDiscoveryEnabled(),eventCover:academyCatalogEnabled(),eventContent:academyCatalogEnabled(),eventProgram:academyCatalogEnabled(),eventAddress:academyCatalogEnabled(),eventMetadata:academyCatalogEnabled()});
});
export async function readAcademyActionState(client:SupabaseClient<Database>,id:string,profileId:string) {
 const [saved,interested]=await Promise.allSettled([getSavedCourseEventForCurrentUser(client,id,profileId),getCourseEventInterestForCurrentUser(client,id,profileId)]);
 return {saved:saved.status==="fulfilled"?Boolean(saved.value):null,interested:interested.status==="fulfilled"?Boolean(interested.value):null};
}
export function courseExternalUrl(value:string|null|undefined) {
 if(!value?.trim())return null;
 try {const url=new URL(value.trim());return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
export function courseSchedule(start:string|null,end:string|null,timeZone="UTC") {
 const valid=(value:string|null)=>value&&!Number.isNaN(new Date(value).getTime())?new Date(value):null;
 const first=valid(start),last=valid(end);
 if(!first)return {date:"Date TBC",time:null,status:null};
 const date=(d:Date)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone}).format(d);
 const offset=(d:Date)=>new Intl.DateTimeFormat("en",{timeZone,timeZoneName:"shortOffset"}).formatToParts(d).find(p=>p.type==="timeZoneName")?.value;
 const changesOffset=last&&offset(first)!==offset(last);
 const time=(d:Date)=>new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",timeZone,...(changesOffset?{timeZoneName:"shortOffset" as const}:{})}).format(d);
 const lastDay=last&&last>first?new Date(last.getTime()-1):first;
 return {date:(date(first)===date(lastDay)?date(first):`${date(first)} – ${date(lastDay)}`)+" ("+timeZone+")",time:time(first)+(last&&last>first?` – ${date(first)===date(last)?"":date(last)+" "}${time(last)}`:"")+" ("+timeZone+")",status:first.getTime()>Date.now()?"Upcoming":last&&last.getTime()<=Date.now()?"Session ended":null};
}
