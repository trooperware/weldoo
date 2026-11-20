import {academyReturnHref,academyProfileReturn} from "@/lib/academy/navigation";
import {eventDetailNavigation} from "@/lib/events/profile-navigation";
export const ACADEMY_MANAGEMENT_PAGE_SIZE=20;
export type AcademyManagementSelection={page:number;scope:"courses"|"events"|"all"};
export function academyManagementSelection(params:Record<string,string|string[]|undefined>):AcademyManagementSelection {
 return {page:typeof params.page==="string"&&/^[1-9]\d{0,3}$/.test(params.page)?Number(params.page):1,scope:params.scope==="events"||params.scope==="all"?params.scope:"courses"};
}
export function academyManagementReturn(value:string|string[]|undefined,ownProfileHref?:string|null) {
 const profile=academyProfileReturn(value,ownProfileHref);
 if(profile)return {href:profile,label:"Back to My Courses"};
 if(typeof value==="string"&&value.split("?")[0]==="/academy")return {href:academyReturnHref(value),label:"Back to Academy"};
 return value===undefined?null:eventDetailNavigation(value,ownProfileHref);
}
export function academyManagementHref(selection:AcademyManagementSelection,itemId?:string|null,returnHref?:string|null,creationId?:string|null) {
 const p=new URLSearchParams();p.set("scope",selection.scope);if(selection.page>1)p.set("page",String(selection.page));if(itemId)p.set("item",itemId);else if(creationId)p.set("request",creationId);if(returnHref)p.set("returnTo",returnHref);
 return `/training-provider/academy?${p}`;
}
