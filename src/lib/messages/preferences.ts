export const messagePreferencesEnabled = () => process.env.WELDOO_MESSAGE_PREFERENCES_V23_ENABLED === "true";
export function messagesAfterDeletion<T extends {created_at:string}>(messages:T[],deletedAt?:string|null){return deletedAt?messages.filter(m=>new Date(m.created_at).getTime()>new Date(deletedAt).getTime()):messages;}
