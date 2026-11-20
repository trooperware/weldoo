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
test('profile Activity has only Like/Comment actions, with disabled guest controls and no Repost/Share',()=>{
 for(const canInteract of [true,false]){
  const html=renderToStaticMarkup(React.createElement(FeedPostActions,{profileActivity:true,canInteract,postId:'post',initialIsLiked:false,initialLikeCount:0,repostOriginal:{id:'post',author:'Author',body:'Text'}}));
  assert.equal((html.match(/<button/g)||[]).length,2);assert.match(html,/aria-label="Like"/);assert.match(html,/aria-label="Comment"/);assert.doesNotMatch(html,/aria-label="Repost"|aria-label="Share"/);assert.equal((html.match(/disabled=""/g)||[]).length,canInteract?0:2);
 }
});
test('Activity posts show full text and zero counts without inherited options/tags/truncation controls; Home and legacy cards retain their contract',()=>{
 const html=renderToStaticMarkup(React.createElement(FeedPostCard,{profileActivity:true,activityLayout:true,item}));
 assert.ok(html.includes(longBody));assert.match(html,/>0 likes<\/span>/);assert.match(html,/>0 comments<\/span>/);
 assert.doesNotMatch(html,/Post options|Legacy tag|>\.\.\.more<|aria-label="Share"|aria-label="Repost"/);
 const home=renderToStaticMarkup(React.createElement(FeedPostCard,{item}));assert.match(home,/>\.\.\.more</);assert.match(home,/Legacy tag/);assert.match(home,/aria-label="Share"/);
 const legacy=renderToStaticMarkup(React.createElement(FeedPostCard,{activityLayout:true,item}));assert.match(legacy,/Post options/);
});
test('paging deduplicates against previous pages and within an incoming page while preserving order',()=>{
 const first={id:'1',value:'first'},second={id:'2',value:'second'},third={id:'3',value:'third'};
 assert.deepEqual(mergeActivityItems([first,second],[second,third,third]),[first,second,third]);assert.deepEqual(mergeActivityItems([],[]),[]);
});
