'use client';
import {useViewerZone} from '@/components/app/viewer-zone';
import {getEventDatePresentation} from '@/lib/events/presentation';

export function LocalEventDate({start,end}:{start:string|null;end?:string|null}){
  return getEventDatePresentation(start,end??null,useViewerZone()).label;
}
