export type ProfileCompleteness = { photo:boolean; experience:boolean; certifications:boolean; availability:boolean };
export function professionalCompleteness({avatarUrl,bio,experience,education,certifications,currentStatus}:{avatarUrl?:string|null;bio?:string|null;experience?:{role:string;description:string}[];education?:{degree:string}[];certifications?:string[];currentStatus:string}):ProfileCompleteness {
 return {
  photo:Boolean(avatarUrl),
  experience:Boolean(bio?.trim() || experience?.some(entry=>entry.role.trim()||entry.description.trim())),
  certifications:Boolean(education?.some(entry=>entry.degree.trim()) || certifications?.some(value=>value.trim())),
  availability:currentStatus==="open_to_work" || currentStatus==="hiring",
 };
}
