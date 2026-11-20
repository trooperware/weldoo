import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { AcademyActionError } from "@/lib/academy/action-access";
import { normalizeEventCover } from "@/lib/events/cover-storage";
import { EVENT_SPEAKER_PHOTO_BUCKET, eventSpeakerPhotosEnabled } from "@/lib/events/speaker-photos";
import type { EventSpeaker } from "@/lib/events/program";
export async function verifySpeakerPhotos(client:SupabaseClient<Database>, speakers:EventSpeaker[], owner:string){
 const paths=[...new Set(speakers.flatMap(s=>s.photoPath?[s.photoPath]:[]))];
 if(paths.length&&!eventSpeakerPhotosEnabled())throw new AcademyActionError(400,"Speaker photos are not available yet.");
 for(const path of paths){
  if(!path.startsWith(`${owner}/`))throw new AcademyActionError(400,"Choose a speaker photo uploaded by your centre.");
  const {data,error}=await client.storage.from(EVENT_SPEAKER_PHOTO_BUCKET).download(path);
  if(error||!data)throw new AcademyActionError(503,"Could not verify the speaker photo. Retry the upload.");
  await normalizeEventCover(new File([data],"photo.webp",{type:"image/webp"}));
 }
}
