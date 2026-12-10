/* eslint-disable @typescript-eslint/no-require-imports -- Disposable PostgreSQL with the real discovery function and RLS. */
const fs=require('node:fs');
async function createEventsDb(){
 const base=await require('./messages-db.cjs').createMessagesDb();
 await base.db.exec(fs.readFileSync(process.cwd()+'/src/db/migrations/0022_events_discovery.sql','utf8'));
 function client(actor,options={}){
  const original=base.client(actor,options);
  return {...original,from(table){
   const query=original.from(table),then=query.then;
   // PostgREST resolves constraint errors as {error}; direct SQL remains rejecting.
   query.then=(resolve,reject)=>then.call(query,v=>JSON.parse(JSON.stringify(v))).catch(e=>({data:null,error:{code:e.code,message:e.message}})).then(resolve,reject);
   return query;
  },rpc(name,args){
   if(name==='events_starting_page')return Promise.resolve({data:null,error:{code:'PGRST202'}});
   if(name!=='events_discovery_page')return original.rpc(name,args);
   if(options.failRpc)return Promise.resolve({data:null,error:{message:'Controlled discovery read failure'}});
   options.log?.push({rpc:name,args});
   return base.as(actor,'select public.events_discovery_page($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as result',[args.filter_query??null,args.filter_mode??null,args.filter_country??null,args.filter_city??null,args.filter_language??null,args.filter_location??null,args.filter_topic??null,args.date_from??null,args.date_to??null,args.calendar_month??new Date().toISOString().slice(0,7)+'-01',args.calendar_view??false,args.page_number??1]).then(r=>({data:r.rows[0].result,error:null})).catch(e=>({data:null,error:{message:e.message,code:e.code}}));
  }};
 }
 return {...base,client};
}
module.exports={createEventsDb};
