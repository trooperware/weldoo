/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);

const originalLoad=Module._load;Module._load=function(name,...args){if(name==='next/navigation')return{useRouter:()=>({refresh(){}})};return originalLoad.call(this,name,...args)};
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {FeedPostActions}=require(root+'/src/components/feed/feed-post-actions.tsx');
const {FeedPostCard}=require(root+'/src/components/feed/feed-post-card.tsx');
const {mergeActivityItems}=require(root+'/src/lib/activity/paging.ts');
const longBody='First line\n'+'Full activity text '.repeat(30);
const item={author:{display_name:'Author',headline:'Saved headline',avatar_url:null,id:'author',profile_type:'professional',publicProfileHref:'/professionals/author'},renderedAt:Date.now(),canManage:true,canInteract:true,commentCount:0,comments:[],isLiked:false,isSaved:false,likeCount:0,post:{id:'post',author_profile_id:'author',body:longBody,image_url:null,image_urls:[],status:'published',tags:['Legacy tag'],created_at:'2026-10-20T10:00:00Z',updated_at:'2026-10-20T10:00:00Z'}};

const {ProfileActivityFeed}=require(root+'/src/components/profile/profile-activity-feed.tsx');
const {activitySnapshotVersion}=require(root+'/src/lib/activity/paging.ts');
const initial={ownerId:'viewer',page:1,hasNextPage:false,items:[{id:'comment-1',comment:'First own comment\nSecond line',createdAt:'2026-10-22T12:00:00Z',feed:{...item,author:{...item.author,display_name:'Original author',id:'original'},post:{...item.post,author_profile_id:'original'},commentCount:2}},{id:'comment-2',comment:'Second own comment',createdAt:'2026-10-21T12:00:00Z',feed:{...item,author:{...item.author,display_name:'Original author',id:'original'},post:{...item.post,author_profile_id:'original'},commentCount:2}}]};
const actor={name:'Comment author',avatarUrl:null,href:'/professionals/viewer'};

const {ACTIVITY_REACTION_EMOJIS,activityReactionLabel}=require(root+'/src/lib/activity/reactions.ts');
test('public activity preserves each of the four exact reaction symbols with the actor and original author',()=>{
 const data={...initial,items:ACTIVITY_REACTION_EMOJIS.map((reaction,index)=>({...initial.items[0],id:'reaction-'+index,comment:undefined,reaction,feed:{...initial.items[0].feed,post:{...initial.items[0].feed.post,id:'post-'+index}}}))};
 const html=renderToStaticMarkup(React.createElement(ProfileActivityFeed,{initial:data,filter:'reactions',actor,isOwner:false}));
 for(const emoji of ACTIVITY_REACTION_EMOJIS)assert.ok(html.includes('reacted '+emoji));
 assert.match(html,/Comment author/);assert.match(html,/Original author/);assert.doesNotMatch(html,/Your comment|data-activity-comment=/);
 assert.equal((html.match(/data-feed-post-id=/g)||[]).length,4);assert.doesNotMatch(html,/Post options|aria-label="Repost"|aria-label="Share"/);
});
test('own normal Like keeps likes this; uncommon persisted reactions retain their actual symbol; no picker is added',()=>{
 assert.equal(activityReactionLabel('👍',true),'likes this');assert.equal(activityReactionLabel('🔥',true),'reacted 🔥');assert.equal(activityReactionLabel(undefined,false),'reacted 👍');
 const html=renderToStaticMarkup(React.createElement(ProfileActivityFeed,{initial:{...initial,items:[{...initial.items[0],comment:undefined,reaction:'👍'}]},filter:'reactions',actor,isOwner:true}));assert.match(html,/likes this/);assert.doesNotMatch(html,/Choose reaction|Reaction picker|data-activity-comment=/);
});
test('unlike removing the last activity action yields the Reactions empty state',()=>{
 const html=renderToStaticMarkup(React.createElement(ProfileActivityFeed,{initial:{...initial,items:[]},filter:'reactions',actor,isOwner:true}));assert.match(html,/No reactions yet/);assert.doesNotMatch(html,/data-feed-post-id=/);
});
