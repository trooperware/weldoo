import { featureEnabled } from "@/lib/features";
export const messagePreferencesEnabled = () => featureEnabled("MESSAGE_PREFERENCES_V23");
export function messagesAfterDeletion<T extends {created_at:string}>(messages:T[],deletedAt?:string|null){return deletedAt?messages.filter(m=>new Date(m.created_at).getTime()>new Date(deletedAt).getTime()):messages;}
