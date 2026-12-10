import { parseProfileTabSelection, profileTabHref } from "@/lib/profile/tabs";
import {getAcademyHref,parseAcademyFilters} from "@/lib/academy/queries";
const keys=["q","type","level","role","language","from","to","page","location","provider","process","topic"];
export function academyReturnHref(value: string|string[]|undefined) {
 if(typeof value!=="string" || value.length>2000 || value.split("?")[0]!=="/academy")return "/academy";
 try {
  const url=new URL(value,"https://weldoo.invalid");
  if(url.origin!=="https://weldoo.invalid"||url.pathname!=="/academy"||url.hash)return "/academy";
  const params:Record<string,string|string[]>={};
  for(const key of url.searchParams.keys()) {
   if(!keys.includes(key))return "/academy";
   const values=url.searchParams.getAll(key);
   params[key]=values.length===1?values[0]:values;
  }
  const filters=parseAcademyFilters(params);
  return filters.invalid?"/academy":getAcademyHref(filters);
 }catch{return "/academy";}
}
// Context only: the authenticated server must supply the viewer's own profile path.
export function academyProfileReturn(value:string|string[]|undefined,ownProfileHref?:string|null) {
 if(typeof value!=="string"||value.length>1600||!ownProfileHref||!value.startsWith("/")||value.startsWith("//"))return null;
 try {
  const url=new URL(value,"https://weldoo.invalid");
  if(url.origin!=="https://weldoo.invalid"||url.pathname!==ownProfileHref||url.hash||url.searchParams.get("tab")!=="courses")return null;
  const params:Record<string,string>={};
  for(const key of url.searchParams.keys()) {
   if(!["tab","createdPage","savedPage","interestedPage","enrolledPage"].includes(key)||url.searchParams.getAll(key).length!==1)return null;
   const raw=url.searchParams.get(key)!;
   if(key!=="tab"&&!/^[1-9]\d{0,3}$/.test(raw))return null;
   params[key]=raw;
  }
  return profileTabHref(ownProfileHref,parseProfileTabSelection(params));
 }catch{return null;}
}
export function academyDetailNavigation(value:string|string[]|undefined,ownProfileHref?:string|null) {
 const profile=academyProfileReturn(value,ownProfileHref);
 return profile?{href:profile,label:"Back to My Courses"}:{href:academyReturnHref(value),label:"Back to Academy"};
}
export function academyDetailHref(id:string,returnHref="/academy",ownProfileHref?:string|null) {
 const back=academyDetailNavigation(returnHref,ownProfileHref).href;
 return `/academy/${encodeURIComponent(id)}${back==="/academy"?"":`?returnTo=${encodeURIComponent(back)}`}`;
}
