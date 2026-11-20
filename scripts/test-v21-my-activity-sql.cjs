/* eslint-disable @typescript-eslint/no-require-imports -- Actual private activity and feed queries against disposable PostgreSQL/RLS. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?root+'/src/'+name.slice(2):name,...args)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let activeClient,shellAuth;
Module._load=function(name,...args){if(name==='@/lib/supabase/server')return{createSupabaseServerClient:async()=>activeClient};if(name==='@/lib/auth/session')return{get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth:async()=>shellAuth};if(name==='@/components/app/app-shell')return{AppShell(){}};return load.call(this,name,...args)};
(async()=>{
 const review=await require('./test-support/profile-tabs-db.cjs').createReviewDb(),{db,ids}=review;
 const {getMyActivityPage,parseActivitySelection,activityHref}=require(root+'/src/lib/activity/queries.ts');
 const {getFeedPage}=require(root+'/src/lib/feed/queries.ts');
 try{
  await db.exec(fs.readFileSync("src/db/migrations/0036_feed_reposts.sql","utf8"));
  const publicPost='55000000-0000-4000-8000-000000000001',hiddenPost='55000000-0000-4000-8000-000000000002';
  await db.query("insert into public.posts(id,author_profile_id,body,status)values($1,$3,'Public foreign post','published'),($2,$3,'Hidden foreign post','archived')",[publicPost,hiddenPost,ids.connected]);
  for(const owner of [ids.professional,ids.company,ids.training_provider]){
   await db.query("insert into public.posts(id,author_profile_id,body,status,created_at)select md5($1||'-post-'||i)::uuid,$1::uuid,'Own published post '||i,'published','2026-09-01' from generate_series(1,12)i",[owner]);
   await db.query("insert into public.posts(author_profile_id,body,status)values($1,'Own hidden post','archived')",[owner]);
   await db.query("insert into public.comments(post_id,author_profile_id,body,status) values($1,$3,'First own comment','published'),($1,$3,'Second own comment','published'),($1,$3,'Removed comment','archived'),($2,$3,'Comment on hidden post','published')",[publicPost,hiddenPost,owner]);
   await db.query("insert into public.comments(post_id,author_profile_id,body,status)select $1,$2,'Hidden comment '||i,'published' from generate_series(1,30)i",[hiddenPost,owner]);
   await db.query('insert into public.likes(post_id,profile_id)values($1,$3),($2,$3)',[publicPost,hiddenPost,owner]);
   await db.query("insert into public.saved_items(profile_id,item_type,post_id)values($3,'post',$1),($3,'post',$2)",[publicPost,hiddenPost,owner]);
  }
  await db.query("insert into public.comments(post_id,author_profile_id,body,status)values($1,$2,'Other account comment','published')",[publicPost,ids.other]);
  for(const owner of [ids.professional,ids.company,ids.training_provider]){
   const log=[],client=review.client(owner,{log});
   const first=await getMyActivityPage(client,'posts',1),second=await getMyActivityPage(client,'posts',2),repeat=await getMyActivityPage(client,'posts',1);
   assert.equal(first.items.length,10);assert.equal(first.hasNextPage,true);assert.equal(second.items.length,2);assert.equal(second.hasNextPage,false);
   assert.equal(new Set([...first.items,...second.items].map(i=>i.id)).size,12);
   assert.deepEqual(first.items.map(i=>i.id),repeat.items.map(i=>i.id));
   assert.ok(first.items.every(i=>i.feed.post.author_profile_id===owner&&i.feed.canManage));
   const comments=await getMyActivityPage(client,'comments',1);
   assert.equal(comments.items.length,2);assert.equal(comments.hasNextPage,false);assert.ok(comments.items.every(i=>i.comment.includes('own comment')&&i.feed.post.id===publicPost));
   for(const filter of ['reactions','saved']){const result=await getMyActivityPage(client,filter,1);assert.equal(result.items.length,1);assert.equal(result.items[0].feed.post.id,publicPost);assert.equal(result.items[0].feed.isLiked,true);assert.equal(result.items[0].feed.isSaved,true);assert.equal(result.items[0].feed.canManage,false);assert.equal(result.items[0].feed.comments.length,4);assert.equal(result.items[0].feed.commentCount,7)}
   assert.ok(log.filter(d=>['posts','comments','likes','saved_items'].includes(d.table)&&d.range).every(d=>d.range[1]-d.range[0]===10));
   for(const table of ['posts','comments','likes','saved_items','companies'])await assert.rejects(()=>getMyActivityPage(review.client(owner,{failTable:table}),table==='comments'?'comments':table==='likes'?'reactions':table==='saved_items'?'saved':'posts',1));
   console.log('PASS private activity '+owner.slice(-1)+': owner scope, four filters, published parents before pagination, stable 10/2 pages, exact comments/counts and recoverable read failures');
  }
  for(const filter of ['posts','comments','reactions','saved'])assert.equal((await getMyActivityPage(review.client(ids.pending),filter,1)).items.length,0);
  const other=await getMyActivityPage(review.client(ids.other),'comments',1);assert.equal(other.items.length,1);assert.equal(other.items[0].comment,'Other account comment');
  assert.equal(await getMyActivityPage(review.client(null),'posts',1),null);
  assert.equal(await getMyActivityPage(review.client(ids.inactive),'posts',1),null);
  await review.as(ids.professional,'update public.profiles set onboarding_completed=false where id=$1',[ids.professional]);assert.equal(await getMyActivityPage(review.client(ids.professional),'posts',1),null);await review.as(ids.professional,'update public.profiles set onboarding_completed=true where id=$1',[ids.professional]);
  for(const params of [{filter:'invalid'},{filter:['posts','saved']},{page:'-1'},{page:'1e2'},{page:'100001'},{page:['1']}])assert.equal(parseActivitySelection(params).invalid,true);
  assert.deepEqual(parseActivitySelection({filter:'saved',page:'2',profileId:ids.connected}),{filter:'saved',page:2,invalid:false});assert.equal(activityHref('comments',2),'/activity?filter=comments&page=2');
  await assert.rejects(()=>getMyActivityPage(review.client(ids.professional),'invalid',1));await assert.rejects(()=>getMyActivityPage(review.client(ids.professional),'posts',0));
  activeClient=review.client(ids.professional);const home=await getFeedPage(1,ids.professional);assert.equal(home.items.length,5);assert.equal(home.hasNextPage,true);assert.ok(home.items.every(i=>i.post.status==='published'&&i.comments.length<=4));
  console.log('PASS guest/inactive/incomplete denial, empty states, invalid and repeated URL inputs, no URL-selected owner; shared Home hydration retains five-post pagination');
  const page=require(root+'/src/app/activity/page.tsx').default;
  const text=t=>t?.type?.name==='FeedPostCard'?text(t.type(t.props)):t==null?'':typeof t==='string'||typeof t==='number'?String(t):Array.isArray(t)?t.map(text).join(' '):text(t.props?.children);
  shellAuth={profileId:ids.professional,profileType:'professional',status:'active',onboardingCompleted:true,displayName:'Local professional'};
  activeClient=review.client(ids.professional);const grouped=await page({searchParams:Promise.resolve({filter:'comments'})});
  const cards=t=>!t||typeof t!=='object'?0:Array.isArray(t)?t.reduce((n,v)=>n+cards(v),0):(t.type?.name==='FeedPostCard'?1:0)+cards(t.props?.children);
  assert.equal(cards(grouped),1);assert.ok(text(grouped).includes('First own comment'));assert.ok(text(grouped).includes('Second own comment'));
  const elements=t=>t==null||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(elements):[t,...elements(t.props?.children)];
  const {FeedPostCard}=require(root+'/src/components/feed/feed-post-card.tsx');
  for(const role of ['professional','company','training_provider']){
   const owner=ids[role],base=role==='professional'?'/professionals/'+owner:role==='company'?'/companies/'+ids.companyEntity:'/training-providers/'+ids.providerEntity;
   shellAuth={profileId:owner,profileType:role,status:'active',onboardingCompleted:true,displayName:'Activity owner '+role,avatarUrl:null,publicProfileHref:base};activeClient=review.client(owner);
   for(const filter of ['comments','reactions','saved','posts']){
    const tree=await page({searchParams:Promise.resolve({filter})}),nodes=elements(tree),card=nodes.find(e=>e.type?.name==='FeedPostCard');
    assert.ok(card&&card.props.activityLayout);assert.equal(Boolean(card.props.activityHeader),['comments','reactions'].includes(filter));
    if(filter==='comments'){assert.equal(card.props.activityComments.length,2);assert.ok(text(card.props.activityHeader).includes(shellAuth.displayName));const rendered=FeedPostCard(card.props),children=rendered.props.children;assert.equal(children[0],card.props.activityHeader);assert.ok(children.indexOf(card.props.activityComments)<children.findIndex(e=>e?.type?.name==='FeedPostCounts'));assert.ok(elements(rendered).some(e=>e.props?.['data-activity-comment']));}
    const nav=nodes.find(e=>e.props?.['aria-label']==='Your profile activity');for(const tab of ['jobs','events','courses'])assert.ok(elements(nav).some(e=>e.props?.href===base+'?tab='+tab));
   }
   const noItems=await page({searchParams:Promise.resolve({filter:'saved',page:'9999'})});assert.ok(elements(noItems).some(e=>e.props?.href==='/activity?filter=saved'&&e.props.children==='Back to first page'));
  }
  const homeCard=FeedPostCard({item:home.items[0]});assert.equal(homeCard.props.children[0],undefined);assert.ok(!homeCard.props.className.includes('max-[600px]:rounded-none'));
  console.log('PASS M01 inline actor/comment context before counts, grouped comments once, shared Home default preserved, three-role profile destinations and empty-page first-page recovery');
  shellAuth={profileId:ids.professional,profileType:'professional',status:'active',onboardingCompleted:true,displayName:'Local professional'};
  const invalidLog=[];activeClient=review.client(ids.professional,{log:invalidLog});const invalidTree=await page({searchParams:Promise.resolve({filter:'invalid'})});assert.ok(text(invalidTree).includes('Review your activity filter'));assert.equal(invalidLog.length,0);
  activeClient=review.client(ids.professional,{failTable:'comments'});const failed=await page({searchParams:Promise.resolve({filter:'comments',page:'2'})});assert.ok(text(failed).includes('Could not load your activity'));assert.ok(text(failed).includes('Try again'));
  activeClient=review.client(ids.professional);shellAuth={...shellAuth,profileId:ids.other};await assert.rejects(()=>page({searchParams:Promise.resolve({})}),/NEXT_REDIRECT/);
  shellAuth=undefined;await assert.rejects(()=>page({searchParams:Promise.resolve({})}),/NEXT_REDIRECT/);
  console.log('PASS actual private page: invalid selection never reads broad activity, failed reads show recovery, guest and mismatched session redirect');
 }finally{await review.idle();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
