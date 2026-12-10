// Read-only snapshot. No insert/update/delete/RPC capability is used.
import { createClient } from '@supabase/supabase-js';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
process.loadEnvFile('.env.local');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (new URL(url).hostname !== 'wukwwzuoqqectjpknkds.supabase.co') throw new Error('Unexpected database');
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {auth:{persistSession:false,autoRefreshToken:false}});
const fields='id,type,title,status,starts_at,ends_at,location,event_city,event_country,external_registration_url,updated_at';
const rows=[];let total;
for(let offset=0;;offset+=500){
  const {data,error,count}=await db.from('course_events').select(fields,{count:'exact'}).order('id').range(offset,offset+499);
  if(error) throw new Error(`Read failed: ${error.code}`);
  if(total!==undefined && total!==count) throw new Error('Source changed during snapshot; retry');
  total=count;rows.push(...data);if(rows.length>=total)break;
  if(!data.length)throw new Error('Incomplete snapshot');
}
if(rows.length!==total || new Set(rows.map(r=>r.id)).size!==total)throw new Error('Snapshot count mismatch');
const out=resolve('../output/planning/eventseye-import-20261201');await mkdir(out,{recursive:true});
await writeFile(resolve(out,'weldoo-snapshot.json'),JSON.stringify({captured_at:new Date().toISOString(),read_only:true,total,rows},null,2));
console.log(JSON.stringify({total,types:rows.reduce((a,r)=>(a[r.type]=(a[r.type]||0)+1,a),{}),statuses:rows.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{})}));
