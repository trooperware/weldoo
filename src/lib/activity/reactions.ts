export const ACTIVITY_REACTION_EMOJIS=["👍","👏","💡","🔥"] as const;
export type ActivityReactionEmoji=(typeof ACTIVITY_REACTION_EMOJIS)[number];
export function activityReactionTypesEnabled(){return process.env.WELDOO_ACTIVITY_REACTIONS_V23_ENABLED==="true";}
export function savedActivityReaction(value?:string|null):ActivityReactionEmoji {
 return ACTIVITY_REACTION_EMOJIS.find(emoji=>emoji===value)??"👍";
}
export function activityReactionLabel(value:string|undefined,isOwner:boolean):string {
 const reaction=savedActivityReaction(value);
 return isOwner&&reaction==="👍"?"likes this":"reacted "+reaction;
}
