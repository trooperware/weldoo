/* eslint-disable @typescript-eslint/no-require-imports -- Disposable Storage metadata with real object policies; binary transport is a local test adapter. */
const fs=require('node:fs');
async function addEventCovers(review){
 const {db}=review;await review.idle();
 await db.exec("create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,owner_id text,metadata jsonb,unique(bucket_id,name));alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;grant select,insert,update,delete on storage.objects to authenticated;grant select on storage.objects to anon;grant select on storage.buckets to anon,authenticated;");
 await db.exec(fs.readFileSync(process.cwd()+'/src/db/migrations/0024_event_covers.sql','utf8'));
 const assets=new Map();
 function storage(actor,options={}){return{from(bucket){return{
  async upload(path,body,settings){
   if(options.failUpload)return{data:null,error:{message:'Controlled upload failure'}};
   try{const bytes=Buffer.from(body instanceof Blob?await body.arrayBuffer():body);const b=(await review.as(actor,'select * from storage.buckets where id=$1',[bucket])).rows[0];if(!b||bytes.length>Number(b.file_size_limit)||!b.allowed_mime_types.includes(settings.contentType))throw Error('Bucket limits');await review.as(actor,'insert into storage.objects(bucket_id,name,owner_id,metadata)values($1,$2,$3,$4::jsonb)',[bucket,path,actor,JSON.stringify({mimetype:settings.contentType,size:bytes.length})]);assets.set(bucket+'/'+path,bytes);return{data:{path},error:null}}catch(e){return{data:null,error:{code:e.code,message:e.message}}}
  },
  async download(path){
   if(options.failDownload)return{data:null,error:{message:'Controlled read failure'}};
   try{const row=(await review.as(actor,'select name from storage.objects where bucket_id=$1 and name=$2',[bucket,path])).rows[0],bytes=assets.get(bucket+'/'+path);return row&&bytes?{data:new Blob([bytes],{type:'image/webp'}),error:null}:{data:null,error:{message:'Object unavailable'}}}catch(e){return{data:null,error:{code:e.code,message:e.message}}}
  }
 }}}}
 return{assets,storage,client(actor,options={}){return{...review.client(actor,options),storage:storage(actor,options)}}};
}
module.exports={addEventCovers};
