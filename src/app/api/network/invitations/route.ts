import { NextResponse } from "next/server";
import { getNetworkInvitations,NETWORK_INVITATIONS_PAGE_SIZE } from "@/lib/network/queries";
import { requireMessageActor,MessageAccessError,privateMessageHeaders } from "@/lib/messages/access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function GET(request:Request){
 try{
  const query=new URL(request.url).searchParams,mode=query.get('tab')??'received',page=query.has('page')?Number(query.get('page')):1;
  if(query.getAll('tab').length>1||!['received','sent'].includes(mode)||query.getAll('page').length>1||!Number.isSafeInteger(page)||page<1||page>10000)return NextResponse.json({status:'error',message:'Invalid invitation selection.'},{status:400,headers:privateMessageHeaders});
  const supabase=await createSupabaseServerClient(),actor=await requireMessageActor(supabase),result=await getNetworkInvitations(supabase,actor,{page});
  const totalCount=mode==='received'?result.receivedCount:result.sentCount;
  return NextResponse.json({status:'success',mode,page,items:mode==='received'?result.received:result.sent,totalCount,totalPages:Math.max(1,Math.ceil(totalCount/NETWORK_INVITATIONS_PAGE_SIZE))},{headers:privateMessageHeaders});
 }catch(error){return NextResponse.json({status:"error",message:"Could not load invitations. Please try again."},{status:error instanceof MessageAccessError?error.status:503,headers:privateMessageHeaders});}
}
