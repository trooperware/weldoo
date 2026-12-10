import {Temporal} from '@js-temporal/polyfill';

export const zoneCookie = 'weldoo_tz';
export function validZone(value?: string) {
  if (!value || value.length > 100 || /^[+-]/.test(value)) return 'UTC';
  try { return new Intl.DateTimeFormat('en', {timeZone:value}).resolvedOptions().timeZone; }
  catch { return 'UTC'; }
}

export function localFields(instant: string | null | undefined, zone: string) {
  if (!instant) return {date:'', time:''};
  const local = Temporal.Instant.from(instant).toZonedDateTimeISO(zone);
  return {date:local.toPlainDate().toString(), time:local.toPlainTime().toString({smallestUnit:'minute'})};
}

export function moveDate(date: string, days: number) {
  return Temporal.PlainDate.from(date).add({days}).toString();
}

export function dayOffset(from:string,to:string){
  return Temporal.PlainDate.from(from).until(Temporal.PlainDate.from(to)).days;
}

// In the repeated hour keep an existing occurrence, otherwise use the first.
// A skipped wall time cannot represent the author's choice.
export function toUtc(date: string, time: string, zone: string, original?: string | null, notBefore?:string|null) {
  if (!date) return null;
  const wall = Temporal.PlainDateTime.from(date+'T'+(time || '00:00'));
  if (original) {
    const saved = Temporal.Instant.from(original);
    const previous = localFields(original, zone);
    if (previous.date === date && previous.time === (time || '00:00')) return saved.toString({smallestUnit:'millisecond'});
  }
  const instant = wall.toZonedDateTime(zone,{disambiguation:'earlier'});
  if (!instant.toPlainDateTime().equals(wall))
    throw new Error(date+' '+time+' does not exist in '+zone+' because the clocks change. Choose another time.');
  let chosen=instant.toInstant();
  if(notBefore && Temporal.Instant.compare(chosen,Temporal.Instant.from(notBefore))<0){
    const later=wall.toZonedDateTime(zone,{disambiguation:'later'});
    if(later.toPlainDateTime().equals(wall))chosen=later.toInstant();
  }
  return chosen.toString({smallestUnit:'millisecond'});
}

// A minute-resolution editor must not reset seconds on an unrelated edit.
export function retainPrecision(candidate:string|null, previous?:string|null){
  if(!candidate || !previous)return candidate;
  const old=new Date(previous);
  return Number.isFinite(old.getTime()) && old.toISOString().slice(0,16)===candidate.slice(0,16)?old.toISOString():candidate;
}
