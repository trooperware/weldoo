import {agendaDayTimes,type EventAgendaDay,type AgendaSlot} from '../events/program';
import {dayOffset,localFields,moveDate,toUtc} from './local';

type Times = {startTime?:string; endTime?:string; startUtc?:string; endUtc?:string};

// Dated sessions carry absolute instants. Earlier editors described their structured
// clocks as UTC. Unstructured historical annotations remain verbatim.
export function localAgenda(days:EventAgendaDay[], start:string|null|undefined, zone:string):EventAgendaDay[]{
  const anchor=localFields(start,'UTC').date;
  return days.map((day,index)=>{
    function project<T extends Times>(slot:T):T{
      const date=anchor && moveDate(anchor,index);
      const oldStart=slot.startUtc || (date && slot.startTime ? toUtc(date,slot.startTime,'UTC') : null);
      const overnight=slot.startTime && slot.endTime && slot.endTime<slot.startTime;
      const oldEnd=slot.endUtc || (date && slot.endTime ? toUtc(overnight?moveDate(date,1):date,slot.endTime,'UTC') : null);
      return {...slot,...(oldStart?{startUtc:oldStart,startTime:localFields(oldStart,zone).time}:{}),
        ...(oldEnd?{endUtc:oldEnd,endTime:localFields(oldEnd,zone).time}:{})};
    }
    const explicit=day.startTime!==undefined||day.endTime!==undefined||day.slots||Boolean(agendaDayTimes(day).startTime);
    if(!explicit)return day;
    const projected=project({...day,...agendaDayTimes(day)});
    return {...projected,timeRange:[projected.startTime,projected.endTime].filter(Boolean).join(' – ')||day.timeRange,
      ...(day.slots?{slots:day.slots.map(project)}:{})};
  });
}

export function utcAgenda(days:EventAgendaDay[],startDate:string,zone:string,previousAnchor?:string|null):EventAgendaDay[]{
  const previousDate=localFields(previousAnchor,zone).date;
  return days.map((day,index)=>{
    const anchor=startDate && moveDate(startDate,index);
    function convert<T extends Times>(slot:T):T{
      if(!anchor && (slot.startTime || slot.endTime))throw new Error('Choose a start date before saving agenda times.');
      // A day in the original programme may fall on another local date for this editor.
      const existingDay=(instant?:string)=>instant && previousDate && startDate
        ? moveDate(startDate,dayOffset(previousDate,localFields(instant,zone).date)) : anchor;
      const startDay=existingDay(slot.startUtc);
      const startUtc=slot.startTime?toUtc(startDay,slot.startTime,zone,slot.startUtc)??undefined:undefined;
      let endDay=startDay;
      if(slot.endUtc && (!slot.startTime || localFields(slot.endUtc,zone).time===slot.endTime)){
        endDay=existingDay(slot.endUtc);
      }else if(slot.startTime && slot.endTime && slot.endTime<slot.startTime && startUtc){
        // Normally overnight. During an autumn overlap, the second occurrence can
        // still be later on the same day. A spring gap today is irrelevant tomorrow.
        endDay=moveDate(startDay,1);
        try{
          const sameDay=toUtc(startDay,slot.endTime,zone,undefined,startUtc);
          if(sameDay && sameDay>=startUtc)endDay=startDay;
        }catch{/* The end clock does not exist on the starting day. */}
      }
      const endUtc=slot.endTime?toUtc(endDay,slot.endTime,zone,slot.endUtc,startUtc)??undefined:undefined;
      if(startUtc && endUtc && endUtc<startUtc)throw new Error('The agenda session must end after it starts.');
      return {...slot,startUtc,endUtc,startTime:localFields(startUtc,'UTC').time,endTime:localFields(endUtc,'UTC').time};
    }
    if(!day.slots && day.startTime===undefined && day.endTime===undefined)return day;
    const slots=day.slots?.map(slot=>convert<AgendaSlot>(slot));
    const head=slots?.[0]??convert(day);
    return {...day,startUtc:head.startUtc,endUtc:head.endUtc,startTime:head.startTime,endTime:head.endTime,
      timeRange:[head.startTime,head.endTime].filter(Boolean).join(' – ')||day.timeRange,...(slots?{slots}:{})};
  });
}
