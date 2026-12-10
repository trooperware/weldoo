import {localFields,toUtc} from './local';
import {localAgenda,utcAgenda} from './agenda';
import type {CourseDraft,CourseFormType} from '../academy/course-form';

export type SavedTimes={startsAt?:string|null;endsAt?:string|null};

export function courseFormToUtc(form:CourseDraft,type:CourseFormType,zone:string,original:SavedTimes={}):CourseDraft{
  if(type==='online_course')return form;
  if((form.startDate&&!form.startTime)||((form.endDate||type==='webinar'&&form.startDate)&&!form.endTime))throw new Error('Enter valid dates and times.');
  const start=toUtc(form.startDate,form.startTime,zone,original.startsAt);
  const endDate=type==='webinar' ? form.endDate||form.startDate : form.endDate;
  const end=toUtc(endDate,form.endTime,zone,original.endsAt,start);
  const first=localFields(start,'UTC'),last=localFields(end,'UTC');
  return {...form,...(start?{startDate:first.date,startTime:first.time}:{}),...(end?{endDate:last.date,endTime:last.time}:{}),
    agendaDays:utcAgenda(form.agendaDays,form.startDate,zone,original.startsAt)};
}

export function courseFormToLocal(form:CourseDraft,type:CourseFormType,zone:string,original:SavedTimes):CourseDraft{
  if(type==='online_course')return form;
  const first=localFields(original.startsAt,zone),last=localFields(original.endsAt,zone);
  return {...form,...(first.date?{startDate:first.date,startTime:first.time}:{}),
    ...(last.date?{endDate:type==='webinar'&&first.date===last.date?'':last.date,endTime:last.time}:{}),
    agendaDays:localAgenda(form.agendaDays,original.startsAt,zone)};
}
