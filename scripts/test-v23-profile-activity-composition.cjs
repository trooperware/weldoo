/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);

let calls=[],publicFilters=['posts'],failure=false;
const originalLoad=Module._load;
Module._load=function(name,parent,isMain){if(name==='@/lib/activity/queries')return{ACTIVITY_FILTERS:['posts','comments','reactions','saved'],getPublicActivityFilters:async()=>publicFilters,getProfileActivityPage:async(...args)=>{calls.push(args);if(failure)throw Error('controlled');return{ownerId:'owner',page:1,items:[],hasNextPage:false}}};return originalLoad.call(this,name,parent,isMain)};
const {ProfileActivityContent}=require(root+'/src/components/profile/profile-activity-content.tsx');
const props={supabase:{},targetId:'owner',baseHref:'/professionals/owner',selection:{tab:'activity',pages:{},activity:{filter:'posts',page:1,invalid:false}},isOwner:true,actor:{name:'Saved member',avatarUrl:null,href:'/professionals/owner'}};
function nodes(tree){return !tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)]}
test('Activity stays inside one profile section with a 160px category menu, 20px gap and exactly one feed',async()=>{
 const tree=await ProfileActivityContent(props),items=nodes(tree);assert.equal(tree.props['aria-label'],'Profile activity');assert.match(tree.props.className,/160px_minmax/);assert.match(tree.props.className,/gap-5/);
 const category=items.find(item=>item.props?.['aria-label']==='Activity categories');assert.ok(category);assert.equal(nodes(category).filter(item=>item.props?.href).length,4);assert.equal(items.filter(item=>item.type?.name==='ProfileActivityFeed').length,1);
 for(const link of nodes(category).filter(item=>item.props?.href))assert.ok(link.props.href.startsWith('/professionals/owner?tab=activity'));
 assert.ok(!items.some(item=>item.props?.href==='/activity'));
});
test('a public profile with only posts has no empty side menu; known public categories exclude Saved',async()=>{
 let tree=await ProfileActivityContent({...props,isOwner:false});assert.ok(!nodes(tree).some(item=>item.props?.['aria-label']==='Activity categories'));
 publicFilters=['posts','comments'];tree=await ProfileActivityContent({...props,isOwner:false});const links=nodes(tree).filter(item=>item.props?.href);assert.equal(links.length,2);assert.ok(!links.some(item=>item.props.children==='Saved'));
});
test('invalid/private categories do not read activity and valid failed reads retain their category in retry',async()=>{
 const before=calls.length;let tree=await ProfileActivityContent({...props,isOwner:false,selection:{...props.selection,activity:{filter:'saved',page:1,invalid:false}}});assert.equal(calls.length,before);assert.equal(tree.props.role,'alert');assert.equal(nodes(tree).find(item=>item.props?.href).props.href,'/professionals/owner?tab=activity');
 failure=true;tree=await ProfileActivityContent({...props,selection:{...props.selection,activity:{filter:'comments',page:1,invalid:false}}});assert.equal(tree.props.role,'alert');assert.equal(nodes(tree).find(item=>item.props?.href).props.href,'/professionals/owner?tab=activity&activityFilter=comments');
});
