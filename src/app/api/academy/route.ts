import {requestZone} from '@/lib/time/request-zone';
import {NextResponse} from 'next/server';
import {academyCatalogEnabled} from '@/lib/academy/catalog';
import {getAcademyListing,parseAcademyFilters} from '@/lib/academy/queries';
import {createSupabaseServerClient} from '@/lib/supabase/server';
export async function GET(request:Request){
 const headers={'Cache-Control':'private, no-store'};
 if(!academyCatalogEnabled())return NextResponse.json({message:'Not found.'},{status:404,headers});
 const query=new URL(request.url).searchParams;
 const params=Object.fromEntries([...new Set(query.keys())].map(key=>[key,query.getAll(key).length>1?query.getAll(key):query.get(key)??'']));
 const filters=parseAcademyFilters(params);if(filters.invalid)return NextResponse.json({message:'Invalid filters.'},{status:400,headers});
 try{return NextResponse.json(await getAcademyListing(await createSupabaseServerClient(),filters,await requestZone()),{headers});}catch{return NextResponse.json({message:'Could not load courses.'},{status:503,headers});}
}
