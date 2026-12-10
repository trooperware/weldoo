import {localFields,toUtc,retainPrecision} from '../time/local';
import {localAgenda,utcAgenda} from '../time/agenda';
import type {TrainingProviderCourseEvent} from "@/lib/academy/provider-management";
import type {EventCreateValues} from "@/lib/validators/event-create";
export function eventEditValues(item:TrainingProviderCourseEvent,zone?:string):EventCreateValues{
 const stamp=(value:string|null)=>{const {date,time}=localFields(value,zone??"UTC");return date?date+"T"+time:"";};
 const start=stamp(item.starts_at),end=stamp(item.ends_at);
 return {mode:item.online_url||item.location==="Online"?"virtual":"in_person",title:item.title,description:item.description,topics:item.topics.join(", "),weldingProcesses:item.welding_processes.join(", "),startDate:start.slice(0,10),startTime:start.slice(11,16)||"09:00",endDate:end.slice(0,10),endTime:end.slice(11,16)||"",capacity:item.capacity?.toString()??"",priceText:item.price_text??"",location:item.location??"",onlineUrl:item.online_url??"",externalRegistrationUrl:item.external_registration_url??"",agenda:item.agenda??"",status:item.status==="published"?"published":"draft",eventPlatform:item.event_platform??"",eventAddress:item.event_address??"",eventCountry:item.event_country??"",eventCity:item.event_city??"",eventLanguage:item.event_language??"",coverPath:item.cover_path??"",audienceRoles:JSON.stringify(item.audience_roles??[]),expectations:JSON.stringify(item.expectations??[]),agendaDays:JSON.stringify(zone?localAgenda(item.agenda_days??[],item.starts_at,zone):item.agenda_days??[]),speakers:JSON.stringify(item.speakers??[])};
}
export function eventValuesToUtc(input:EventCreateValues,zone:string,item?:TrainingProviderCourseEvent):EventCreateValues{
 const startInstant=toUtc(input.startDate,input.startTime,zone,item?.starts_at);
 const start=localFields(startInstant,'UTC');
 const endDate=input.endDate||(input.endTime?input.startDate:'');
 const end=localFields(toUtc(endDate,input.endTime,zone,item?.ends_at,startInstant),'UTC');
 const unchanged=item && localFields(item.starts_at,zone).date===input.startDate
   && input.agendaDays===JSON.stringify(localAgenda(item.agenda_days??[],item.starts_at,zone));
 return {...input,startDate:start.date,startTime:start.time,endDate:end.date,endTime:end.time,
   agendaDays:JSON.stringify(unchanged?item.agenda_days??[]:utcAgenda(JSON.parse(input.agendaDays||'[]'),input.startDate,zone,item?.starts_at))};
}
export function eventEditFormData(input:EventCreateValues,item:TrainingProviderCourseEvent){
 const body=new FormData();for(const[key,value]of Object.entries(input))body.set(key,value);
 body.set("courseEventId",item.id);body.set("expectedStatus",item.status);body.set("type","sector_event");
 body.set("startsAt",input.startDate?`${input.startDate}T${input.startTime||"00:00"}:00.000Z`:"");
 const endDate=input.endDate||(input.startDate&&input.endTime?input.startDate:"");
 body.set("endsAt",endDate?`${endDate}T${input.endTime||"00:00"}:00.000Z`:"");
 for(const [key,previous] of [["startsAt",item.starts_at],["endsAt",item.ends_at]] as const){
   const value=String(body.get(key)??"");if(value)body.set(key,retainPrecision(value,previous)??"");
 }
 body.set("durationText",item.duration_text??"");body.set("recordingUrl",item.recording_url??"");body.set("level",item.level??"");
 for(const key of ["mode","startDate","startTime","endDate","endTime"])body.delete(key);
 return body;
}
