/* eslint-disable @typescript-eslint/no-require-imports -- Exercises owned identity/status reads and the real Home card without live data writes. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {ProfileMessageButton}=require(root+'/src/components/messages/profile-message-button.tsx');
const {ProfileConnectionSummary}=require(root+'/src/components/profile/profile-connection-summary.tsx');
const owner='11000000-0000-4000-8000-000000000001',other='11000000-0000-4000-8000-000000000002';
const props={recipientName:'Review member',recipientProfileId:other};
test('Message is disabled for an unconnected profile, absent on own profile, and opens Messages only for an accepted connection',()=>{
 assert.equal(renderToStaticMarkup(React.createElement(ProfileMessageButton,{...props,canMessage:false})), '');
 const disabled=renderToStaticMarkup(React.createElement(ProfileMessageButton,{...props,canMessage:false,showUnavailable:true}));assert.match(disabled,/disabled/);assert.match(disabled,/Connect first to send messages/);assert.doesNotMatch(disabled,/href=/);
 const enabled=renderToStaticMarkup(React.createElement(ProfileMessageButton,{...props,canMessage:true}));assert.match(enabled,new RegExp('href="/messages\\?recipient='+other+'"'));
});
test('own count uses only accepted owner connections; unknown never becomes zero; mutual counts stay viewer scoped',async()=>{
 const calls=[];let fail=false;
 const db={from(table){const q={select(columns,options){calls.push({table,columns,options});return q},eq(key,value){calls.push({key,value});return q},or(filter){calls.push({filter});return Promise.resolve({count:4,error:fail?{}:null})}};return q},rpc:async(name,args)=>{calls.push({name,args});return {data:{counts:[{profileId:other,count:2}],members:[]},error:null}}};
 let tree=await ProfileConnectionSummary({supabase:db,viewerId:owner,targetId:owner,name:'Owner'});assert.match(renderToStaticMarkup(tree),/4 connections/);assert.ok(calls.some(c=>c.key==='status'&&c.value==='accepted'));assert.ok(calls.some(c=>c.options?.head===true));
 fail=true;tree=await ProfileConnectionSummary({supabase:db,viewerId:owner,targetId:owner,name:'Owner'});assert.match(renderToStaticMarkup(tree),/— connections/);
 process.env.WELDOO_NETWORK_MUTUALS_V21_ENABLED='false';assert.equal(await ProfileConnectionSummary({supabase:db,viewerId:owner,targetId:other,name:'Other'}),null);
 process.env.WELDOO_NETWORK_MUTUALS_V21_ENABLED='true';tree=await ProfileConnectionSummary({supabase:db,viewerId:owner,targetId:other,name:'Other'});assert.equal(tree.props.count,2);assert.deepEqual(calls.at(-1).args.target_profile_ids,[other]);assert.equal('viewer_id' in calls.at(-1).args,false);
});
