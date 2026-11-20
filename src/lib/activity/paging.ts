export function mergeActivityItems<T extends {id:string}>(current:T[],next:T[]):T[]{
 const seen=new Set(current.map(item=>item.id));
 return [...current,...next.filter(item=>{if(seen.has(item.id))return false;seen.add(item.id);return true;})];
}

import type { ProfileActivityPage } from "@/lib/activity/queries";
export function activitySnapshotVersion(page:ProfileActivityPage):string {
 return JSON.stringify(page,(key,value)=>key==="renderedAt"?undefined:value);
}
