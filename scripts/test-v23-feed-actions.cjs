/* eslint-disable @typescript-eslint/no-require-imports -- Exercises real feed controls and Like routes without changing community data. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, filename);
let current; const notifications = [];
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => current };
  if (name === '@/lib/notifications/events') return { publishNotificationEvent: async data => notifications.push(data) };
  if (name === 'next/navigation') return { useRouter: () => ({ refresh() {} }) };
  return load.call(this, name, ...args);
};
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const { FeedPostActions } = require(root + '/src/components/feed/feed-post-actions.tsx');
const route = require(root + '/src/app/api/feed/posts/[postId]/like/route.ts');
function client({ user = 'viewer', failure = false } = {}) {
  const likes = new Set(), deletes = [];
  return { likes, deletes, auth: { getUser: async () => ({ data: { user: user ? { id: user } : null }, error: null }) }, from(table) {
    const filters = {}; const query = {
      select() { return query; }, eq(key, value) { filters[key] = value; return query; },
      async maybeSingle() { return { data: table === 'posts' ? { id: filters.id, author_profile_id: 'author' } : likes.has(filters.post_id + ':' + filters.profile_id) ? { id: 'like' } : null, error: null }; },
      upsert(rows, options) { assert.equal(options.onConflict, 'post_id,profile_id'); query.pending = { rows, options }; return query; },
      delete() { query.removing = true; return query; },
      then(resolve, reject) {
        if (query.pending) {
          const { rows, options } = query.pending; const inserted = [];
          if (failure) return Promise.resolve({ data: null, error: { message: 'Controlled failure' } }).then(resolve, reject);
          for (const row of rows) {
            const key = row.post_id + ':' + row.profile_id;
            // Match production: repeated merge-upserts require a missing UPDATE policy.
            if (likes.has(key) && !options.ignoreDuplicates) return Promise.resolve({ data: null, error: { code: '42501', message: 'RLS forbids updating likes' } }).then(resolve, reject);
            if (!likes.has(key)) { likes.add(key); inserted.push({ id: 'like' }); }
          }
          return Promise.resolve({ data: inserted, error: null }).then(resolve, reject);
        }
        if (query.removing) { deletes.push({ ...filters }); if (!failure) likes.delete(filters.post_id + ':' + filters.profile_id); } return Promise.resolve({ error: failure ? { message: 'Controlled failure' } : null }).then(resolve, reject); },
    }; return query;
  } };
}
const context = { params: Promise.resolve({ postId: 'post' }) };
test('all four feed actions retain accessible names even when responsive labels are hidden', () => {
  const html = renderToStaticMarkup(React.createElement(FeedPostActions, { postId: 'post', initialIsLiked: false, initialLikeCount: 0, repostOriginal: { id: 'post', author: 'Author', body: 'Text' } }));
  for (const name of ['Like', 'Comment', 'Repost', 'Share']) assert.match(html, new RegExp('aria-label="' + name + '"'));
  assert.match(html, /aria-pressed="false"/); assert.match(html, /grid-cols-4/);
});
test('repeated Likes are idempotent and notifications target the original author once', async () => {
  current = client(); notifications.length = 0;
  for (let i = 0; i < 2; i++) assert.equal((await route.POST(new Request('http://local'), context)).status, 200);
  assert.deepEqual([...current.likes], ['post:viewer']); assert.equal(notifications.length, 1); assert.equal(notifications[0].recipientProfileId, 'author');
});
test('concurrent duplicate Likes insert one row and publish one notification', async () => {
  current = client(); notifications.length = 0;
  const responses = await Promise.all(Array.from({ length: 20 }, () => route.POST(new Request('http://local'), context)));
  assert.ok(responses.every(response => response.status === 200));
  assert.equal(current.likes.size, 1); assert.equal(notifications.length, 1);
});
test('an already present Like succeeds without another notification', async () => {
  current = client(); current.likes.add('post:viewer'); notifications.length = 0;
  assert.equal((await route.POST(new Request('http://local'), context)).status, 200);
  assert.equal(current.likes.size, 1); assert.equal(notifications.length, 0);
});
test('unlike only removes the signed-in member’s like on the selected post', async () => {
  current = client(); current.likes.add('post:viewer'); current.likes.add('post:other');
  assert.equal((await route.DELETE(new Request('http://local'), context)).status, 200);
  assert.deepEqual([...current.likes], ['post:other']); assert.deepEqual(current.deletes, [{ post_id: 'post', profile_id: 'viewer' }]);
});
test('guests and storage failures cannot produce a successful Like response', async () => {
  current = client({ user: null }); assert.equal((await route.POST(new Request('http://local'), context)).status, 401);
  current = client({ failure: true }); assert.equal((await route.POST(new Request('http://local'), context)).status, 400); assert.equal(current.likes.size, 0);
});

const repostRoute = require(root + '/src/app/api/feed/posts/[postId]/repost/route.ts');
const repostContext = {params:Promise.resolve({postId:'11000000-0000-4000-8000-000000000001'})};
function repostRequest(thoughts){return new Request('http://local',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({thoughts})})}
test('Repost supports optional thoughts and submits the original identifier to the atomic database operation',async()=>{
 process.env.WELDOO_FEED_REPOSTS_V23_ENABLED='true';
 const calls=[];current={auth:{getUser:async()=>({data:{user:{id:'viewer'}}})},rpc:async(name,args)=>{calls.push({name,args});return{data:'new-repost',error:null}}};
 for(const thoughts of ['', ' My thoughts '])assert.equal((await repostRoute.POST(repostRequest(thoughts),repostContext)).status,200);
 assert.equal(calls[0].args.thoughts,'');assert.equal(calls[1].args.thoughts,'My thoughts');assert.equal(calls[0].args.source_post_id,'11000000-0000-4000-8000-000000000001');
});
test('Repost distinguishes missing migration, unavailable original and guest without claiming publication',async()=>{
 process.env.WELDOO_FEED_REPOSTS_V23_ENABLED='true';
 for(const [code,status] of [['PGRST202',503],['22023',400],['42501',400]]){
  current={auth:{getUser:async()=>({data:{user:{id:'viewer'}}})},rpc:async()=>({data:null,error:{code}})};
  const response=await repostRoute.POST(repostRequest('Draft'),repostContext);assert.equal(response.status,status);assert.equal((await response.json()).status,'error');
 }
 current={auth:{getUser:async()=>({data:{user:null}})}};assert.equal((await repostRoute.POST(repostRequest(''),repostContext)).status,401);
});
const { FeedPostCard } = require(root + '/src/components/feed/feed-post-card.tsx');
test('Home cards expose the four prototype actions and reserve legacy post options for Activity',()=>{
 const item={author:{id:'owner',display_name:'Author',avatar_url:null,headline:'Headline',publicProfileHref:'/professionals/owner'},post:{id:'post',body:'Text',image_url:null,image_urls:[],tags:[],created_at:'2026-10-23T18:00:00Z'},canManage:true,canInteract:true,commentCount:0,comments:[],isLiked:false,isSaved:false,likeCount:0,renderedAt:Date.parse('2026-10-23T19:00:00Z')};
 const home=renderToStaticMarkup(React.createElement(FeedPostCard,{item}));assert.doesNotMatch(home,/aria-label="Post options"/);
 for(const action of ['Like','Comment','Repost','Share'])assert.match(home,new RegExp('aria-label="'+action+'"'));
 const activity=renderToStaticMarkup(React.createElement(FeedPostCard,{item,activityLayout:true}));assert.match(activity,/aria-label="Post options"/);
});

test('Repost disabled blocks the write before RPC while preserving the existing control',async()=>{
 delete process.env.WELDOO_FEED_REPOSTS_V23_ENABLED;
 let writes=0;current={auth:{getUser:async()=>({data:{user:{id:'viewer'}}})},rpc:async()=>{writes++;return {data:'unexpected',error:null}}};
 assert.equal((await repostRoute.POST(repostRequest(''),repostContext)).status,409);assert.equal(writes,0);
 const {PostRepost}=require(root+'/src/components/feed/post-repost.tsx');
 for(const enabled of [false,true]){
  const html=renderToStaticMarkup(React.createElement(PostRepost,{enabled,original:{id:'post',author:'Author',body:'Text'}}));
  const button=html.match(/<button[^>]*aria-label="Repost"[^>]*>/)[0];
  assert.equal(button.includes('disabled=""'),!enabled);
 }
});
test('profile photo, cover and status controls follow their server activation without adding actions',()=>{
 const {ProfilePhotoEditor}=require(root+'/src/components/profile/profile-photo-editor.tsx');
 const {ProfileCoverEditor}=require(root+'/src/components/profile/profile-cover-editor.tsx');
 const {ProfileStatusSelector}=require(root+'/src/components/profile/profile-status-selector.tsx');
 for(const enabled of [false,true])for(const [Component,props] of [[ProfilePhotoEditor,{currentUrl:null,initial:'A'}],[ProfileCoverEditor,{currentUrl:null,currentPosition:{x:50,y:50}}],[ProfileStatusSelector,{currentStatus:'none',isOwner:true}]]){
  const html=renderToStaticMarkup(React.createElement(Component,{...props,enabled}));
  assert.equal(html.match(/<button[^>]*>/)[0].includes('disabled=""'),!enabled);
 }
});
