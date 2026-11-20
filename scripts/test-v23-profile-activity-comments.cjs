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
test('Comments separates actor from original author and shows every inline comment before the original post counts',()=>{
 const html=renderToStaticMarkup(React.createElement(ProfileActivityFeed,{initial,filter:'comments',actor,viewer:actor,isOwner:true}));
 assert.match(html,/Comment author/);assert.match(html,/commented on this/);assert.match(html,/Original author/);
 assert.equal((html.match(/data-feed-post-id=/g)||[]).length,1);assert.equal((html.match(/data-activity-comment=/g)||[]).length,2);assert.equal((html.match(/Your comment/g)||[]).length,2);
 assert.ok(html.includes('First own comment'));assert.ok(html.includes('Second own comment'));assert.ok(html.indexOf('data-activity-comment')<html.indexOf('>2 comments<'));
 assert.match(html,/dateTime="2026-10-22T12:00:00Z"/i);assert.doesNotMatch(html,/Post options|aria-label="Repost"|aria-label="Share"/);
});
test('visited Comments uses the target actor and Comment label without claiming the visitor wrote it',()=>{
 const html=renderToStaticMarkup(React.createElement(ProfileActivityFeed,{initial,filter:'comments',actor,isOwner:false}));
 assert.match(html,/Comment author/);assert.doesNotMatch(html,/Your comment/);assert.match(html,/>Comment · /);
});
test('server refresh detects edited/deleted comments and counts while a clock-only render keeps the same snapshot',()=>{
 const first=activitySnapshotVersion(initial),clock=structuredClone(initial);clock.items[0].feed.renderedAt+=1000;assert.equal(activitySnapshotVersion(clock),first);
 const edited=structuredClone(initial);edited.items[0].comment='Edited text';assert.notEqual(activitySnapshotVersion(edited),first);
 const deleted=structuredClone(initial);deleted.items.splice(0,1);assert.notEqual(activitySnapshotVersion(deleted),first);
 const counted=structuredClone(initial);counted.items[0].feed.commentCount=1;assert.notEqual(activitySnapshotVersion(counted),first);
});

test('removing the last activity action shows the Comments empty state instead of an empty original card',()=>{
 const html=renderToStaticMarkup(React.createElement(ProfileActivityFeed,{initial:{...initial,items:[]},filter:'comments',actor,viewer:actor,isOwner:true}));
 assert.match(html,/No comments yet/);assert.doesNotMatch(html,/data-feed-post-id/);
});
