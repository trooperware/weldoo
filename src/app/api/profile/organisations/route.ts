import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function GET(request:Request){
 const headers={"Cache-Control":"private, no-store"};
 try{
  const supabase=await createSupabaseServerClient();const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user)return NextResponse.json({names:[]},{status:401,headers});
  const query=new URL(request.url).searchParams.get('q')?.trim()??'';
  if(!query||query.length>160)return NextResponse.json({names:[]},{headers});
  const pattern='%'+query.replace(/[\\%_]/g,'\\$&')+'%';
  const results=await Promise.all([supabase.from('companies').select('id,name,logo_url,sector').ilike('name',pattern).order('name').limit(10),supabase.from('training_providers').select('id,name,logo_url').ilike('name',pattern).order('name').limit(10)]);
  if(results.some(result=>result.error))return NextResponse.json({names:[]},{status:503,headers});
  const names=[...new Set(results.flatMap(result=>(result.data as {name:string}[]??[]).map(row=>row.name)))].sort((a,b)=>a.localeCompare(b)).slice(0,20);
  const options=results.flatMap(result=>(result.data??[]) as {id:string;name:string;logo_url:string|null;sector?:string|null}[])
    .map(row=>({id:row.id,name:row.name,logo:row.logo_url,sector:row.sector??null})).sort((a,b)=>a.name.localeCompare(b.name));
  return NextResponse.json({names,options},{headers});
 }catch{return NextResponse.json({names:[]},{status:503,headers});}
}
