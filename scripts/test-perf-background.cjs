/* eslint-disable @typescript-eslint/no-require-imports -- Exercise background scheduling without contacting real users. */
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript'),{test}=require('node:test');
const root=process.cwd(),resolve=Module._resolveFilename,load=Module._load;
Module._resolveFilename=function(n,...args){return resolve.call(this,n.startsWith('@/')?root+'/src/'+n.slice(2):n,...args)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
let effects=[],interval,intervalMs,realtime;const events=new Map();const realReact=require('react');
Module._load=function(n,...args){
 if(n==='next/image'||n==='next/link')return ()=>null;
 if(n==='react')return {...realReact,useRef:v=>({current:v}),useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:f=>effects.push(f),useMemo:f=>f(),useCallback:f=>f};
 if(n==='@/lib/supabase/browser')return {createSupabaseBrowserClient:()=>({channel:()=>({on(_event,_filter,fn){realtime=fn;return this},subscribe(){return this}}),removeChannel:async()=>{}})};
 return load.call(this,n,...args);
};
global.document={visibilityState:'hidden',addEventListener:(n,f)=>events.set(n,f),removeEventListener:()=>{}};
global.window={addEventListener:(n,f)=>events.set(n,f),removeEventListener:()=>{},setInterval:(f,ms)=>{interval=f;intervalMs=ms;return 1},clearInterval:()=>{}};
const flush=()=>new Promise(r=>setImmediate(r));
test('hidden notifications do not fetch; returning visible refreshes once; overlapping events remain serialized',async()=>{
 let requests=0,active=0,peak=0;const release=[];
 global.fetch=()=>{requests++;active++;peak=Math.max(peak,active);return new Promise(resolve=>release.push(()=>{active--;resolve({ok:true,json:async()=>({status:'success',data:{items:[],unreadCount:0}})})}))};
 const {NotificationsPopover}=require(root+'/src/components/app/notifications-popover.tsx');
 NotificationsPopover({initialData:{items:[],unreadCount:0},profileId:'test-only'});
 const cleanups=effects.map(f=>f());
 assert.equal(intervalMs,60000);
 interval();realtime();events.get('focus')();assert.equal(requests,0);
 document.visibilityState='visible';events.get('visibilitychange')();events.get('focus')();assert.equal(requests,1);
 realtime();interval();assert.equal(requests,1);release.shift()();await flush();assert.equal(requests,2);assert.equal(peak,1);
 release.shift()();await flush();document.visibilityState='hidden';interval();realtime();assert.equal(requests,2);
 cleanups.forEach(f=>f?.());
});
