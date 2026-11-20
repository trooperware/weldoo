/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);

let failure=false,calls=[];
const originalLoad=Module._load;
const people=Array.from({length:8},(_,index)=>({id:String(index),targetProfileId:String(index),name:'Member '+index,description:'Saved headline',avatarUrl:null,initials:'M',canConnect:true,connectionStatus:'none',connectionId:null}));
Module._load=function(name,parent,isMain){if(name==='@/lib/network/queries')return{getNetworkDirectoryPage:async(...args)=>{calls.push(args);if(failure)throw Error('controlled');return{items:people}}};return originalLoad.call(this,name,parent,isMain)};
const {ProfilePeopleSidebar}=require(root+'/src/components/profile/profile-people-sidebar.tsx');
function find(tree,name){if(!tree||typeof tree!=='object')return[];if(Array.isArray(tree))return tree.flatMap(item=>find(item,name));return[...(typeof tree.type==='function'&&tree.type.name===name?[tree]:[]),...find(tree.props?.children,name)]}
test('sidebar uses four real directory members, excludes the visited profile and reuses Connect; View all goes to Network',async()=>{
 const tree=await ProfilePeopleSidebar({supabase:{},viewerId:'viewer',targetId:'0'});const buttons=find(tree,'ConnectionActionButton');assert.equal(buttons.length,4);assert.deepEqual(buttons.map(item=>item.props.item.targetProfileId),['1','2','3','4']);assert.deepEqual(calls[0].slice(1),[1,{type:'professional'},'viewer']);
 const json=JSON.stringify(tree,(key,value)=>key==='type'?null:value);assert.match(json,/People you may know/);assert.ok(json.includes('/network'));assert.doesNotMatch(json,/hidden self-start/);
});
test('failed suggestions keep the Network destination without inventing people',async()=>{
 failure=true;const tree=await ProfilePeopleSidebar({supabase:{},viewerId:'viewer',targetId:'0'});assert.equal(find(tree,'ConnectionActionButton').length,0);assert.match(JSON.stringify(tree,(key,value)=>key==='type'?null:value),/People could not be loaded/);
});
