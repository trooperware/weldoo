/* eslint-disable @typescript-eslint/no-require-imports -- Isolated PostgreSQL fixture for integrated profile persistence and navigation checks. */
const fs=require('node:fs');const {createReviewDb}=require('./profile-tabs-db.cjs');
async function createIntegrationDb(){
 const r=await createReviewDb();
 for(const file of ['0006_feed_comment_summaries.sql','0007_feed_recent_comment_preview.sql','0008_feed_multiple_post_images.sql'])await r.db.exec(fs.readFileSync(process.cwd()+'/src/db/migrations/'+file,'utf8'));
 await r.db.query("update public.professional_profiles set professional_roles=array['welder','welding_inspector'], materials=array['Saved material, retained'],positions=array['Senior Welding Engineer'],certifications=array['Legacy qualification'],skill_declarations=$1::jsonb where profile_id=$2",[JSON.stringify([{group:'welding_process',value:'TIG',skill:true,certification:false},{group:'inspection_method',value:'UT',skill:false,certification:true}]),r.ids.professional]);
 for(const key of ['professional','company','training_provider'])await r.db.query("insert into public.posts(author_profile_id,body,status)values($1,$2,'published')",[r.ids[key],'Temporary post by '+key]);
 async function rpc(id,name,args){
  await r.idle();await r.db.exec('reset role');await r.db.query("select set_config('review.uid',$1,false)",[id??'']);await r.db.exec('set role '+(id?'authenticated':'anon'));
  try{
   if(name==='save_professional_profile_v21')return{data:(await r.db.query('select public.save_professional_profile_v21($1::jsonb,$2::jsonb) as result',[JSON.stringify(args.base_data),JSON.stringify(args.professional_data)])).rows[0].result,error:null};
   if(name==='save_organisation_profile_v21')return{data:(await r.db.query('select public.save_organisation_profile_v21($1,$2::jsonb) as result',[args.entity_type,JSON.stringify(args.entity_data)])).rows[0].result,error:null};
   if(name==='feed_comment_preview')return{data:(await r.db.query('select * from public.feed_comment_preview($1::uuid[],$2)',[args.target_post_ids,args.preview_limit])).rows,error:null};
   if(name==='feed_comment_counts')return{data:(await r.db.query('select * from public.feed_comment_counts($1::uuid[])',[args.target_post_ids])).rows,error:null};
   throw Error('Unsupported review RPC');
  }catch(error){return{data:null,error:{message:error.message,code:error.code}}}
 }
 const readClient=r.client;r.client=(id,options)=>({...readClient(id,options),rpc:(name,args)=>rpc(id,name,args)});return{...r,rpc};
}
module.exports={createIntegrationDb};
