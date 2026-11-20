import { NextResponse } from "next/server";
import { getProfileActivityPage, parseActivitySelection, ProfileActivityAccessError } from "@/lib/activity/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function GET(request:Request){
 const headers={"Cache-Control":"private, no-store"};
 try{
  const url=new URL(request.url),target=url.searchParams.get('targetId')??'';
  const selection=parseActivitySelection({filter:url.searchParams.getAll('filter').length>1?url.searchParams.getAll('filter'):url.searchParams.get('filter')??undefined,page:url.searchParams.getAll('page').length>1?url.searchParams.getAll('page'):url.searchParams.get('page')??undefined});
  if(url.searchParams.getAll('targetId').length!==1||selection.invalid)throw new ProfileActivityAccessError('Invalid activity selection.',400);
  const result=await getProfileActivityPage(await createSupabaseServerClient(),target,selection.filter,selection.page);
  if(!result)throw new ProfileActivityAccessError('Profile activity is unavailable.',404);
  return NextResponse.json({status:'success',...result},{headers});
 }catch(error){return NextResponse.json({status:'error',message:error instanceof ProfileActivityAccessError?error.message:'Could not load activity. Please retry.'},{status:error instanceof ProfileActivityAccessError?error.status:503,headers});}
}
