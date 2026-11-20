/* eslint-disable @typescript-eslint/no-require-imports -- Local browser harness backed by the disposable SQL test client. */
module.exports=async function({r,assets,client,POST,GET}){
 const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),folder=path.resolve('../output/planning/feed-video-review'),actor=r.ids.professional;let failure=false;
 const server=http.createServer(async(req,res)=>{try{
  const url=new URL(req.url,'http://127.0.0.1:5560'),parts=[];for await(const p of req)parts.push(p);const body=Buffer.concat(parts);let response;
  if(url.pathname==='/fixture/failure'){failure=body.toString()==='1';res.end('ok');return;}
  if(url.pathname==='/fixture/upload'){
   const p=url.searchParams.get('path');if(!p?.startsWith(actor+'/')||body.length>10485760)throw Error('Invalid upload');
   await r.as(actor,"insert into storage.objects(bucket_id,name,metadata)values('post-videos',$1,$2::jsonb)",[p,JSON.stringify({mimetype:req.headers['content-type'],size:body.length})]);assets.set(p,body);res.end('ok');return;
  }
  if(url.pathname==='/fixture/remove'){await client(actor).storage.from('post-videos').remove(JSON.parse(body));res.end('ok');return;}
  if(url.pathname==='/fixture/posts'){const rows=(await r.as(actor,"select * from posts where author_profile_id=$1 and video_path is not null and status='published' order by created_at desc",[actor])).rows;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(rows));return;}
  if(url.pathname==='/api/feed/posts'){response=failure?new Response(JSON.stringify({status:'error',message:'Controlled publication failure. Your draft is still here.'}),{status:500}):await POST(new Request(url,{method:'POST',headers:req.headers,body}));}
  if(url.pathname==='/api/feed/video'){response=await GET(new Request(url));}
  if(response){res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;}
  if(url.pathname==='/fixture/asset'){
   const p=url.searchParams.get('path');const canRead=(await r.as(null,"select name from storage.objects where name=$1",[p])).rows.length;const b=assets.get(p);if(!canRead||!b){res.writeHead(404);res.end();return;}
   const range=req.headers.range?.match(/bytes=(\d+)-(\d*)/);let start=range?Number(range[1]):0,end=range&&range[2]?Math.min(Number(range[2]),b.length-1):b.length-1;
   res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,...(range?{'Content-Range':`bytes ${start}-${end}/${b.length}`}:{})});res.end(b.subarray(start,end+1));return;
  }
  const target=path.resolve(folder,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!target.startsWith(folder+'/'))throw Error('Invalid path');const ext=path.extname(target);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'})[ext]||'application/octet-stream');res.end(fs.readFileSync(target));
 }catch(e){res.writeHead(400);res.end(JSON.stringify({status:'error',message:e.message}));}});
 await new Promise(resolve=>server.listen(5560,'127.0.0.1',resolve));console.log('Isolated actual publishing handler/SQL review: http://127.0.0.1:5560');process.on('SIGINT',()=>{server.close();r.db.close().then(()=>process.exit(0));});await new Promise(()=>{});
};
