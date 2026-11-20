import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getNetworkDirectoryPage } from "@/lib/network/queries";
import { parseNetworkFilters } from "@/lib/network/filters";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function GET(request:Request){
 const headers={"Cache-Control":"private, no-store"};
 try{
  const params=new URL(request.url).searchParams;
  const values=Object.fromEntries([...new Set(params.keys())].map(key=>[key,params.getAll(key).length>1?params.getAll(key):params.get(key)??undefined]));
  const {filters,invalid}=parseNetworkFilters(values),page=params.has('page')?Number(params.get('page')):1;
  if(invalid||params.getAll('page').length>1||!Number.isSafeInteger(page)||page<1||page>10000)return NextResponse.json({status:'error',message:'Invalid Network selection.'},{status:400,headers});
  const supabase=await createSupabaseServerClient(),{data:{user},error}=await supabase.auth.getUser();
  if(error && !isAuthSessionMissingError(error))throw Error('Could not verify session.');
  const result=await getNetworkDirectoryPage(supabase,page,filters,user?.id);
  return NextResponse.json({status:'success',...result},{headers});
 }catch{return NextResponse.json({status:'error',message:'Could not load profiles. Please try again.'},{status:503,headers});}
}
