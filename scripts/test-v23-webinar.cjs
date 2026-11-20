/* eslint-disable @typescript-eslint/no-require-imports -- Isolated clock/calendar checks. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?process.cwd()+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {webinarPhase,webinarCountdown,webinarRoomUrl}=require('../src/lib/academy/webinar.ts');const {courseCalendarExport}=require('../src/lib/events/calendar-export.ts');
const start='2026-11-12T10:00:00Z',end='2026-11-12T13:00:00Z',t=Date.parse(start);
assert.equal(webinarPhase(start,end,t-1),'upcoming');assert.equal(webinarPhase(start,end,t),'live');assert.equal(webinarPhase(start,end,Date.parse(end)),'ended');assert.equal(webinarPhase(null,end,t),'undated');assert.equal(webinarCountdown(start,t-3661000),'01:01:01');assert.equal(webinarCountdown(start,t+1),'00:00:00');
const item={id:'a0100000-0000-4000-8000-000000000002',starts_at:start,ends_at:end,title:'Webinar, safe; title',description:'Line one\nLine two',location:'Online',online_url:'https://example.com',event_address:null,event_city:null,event_country:null};
const content=courseCalendarExport(item,'https://weldoo.example',new Date('2026-10-24T12:00:00Z'));assert.match(content,/DTSTART:20261112T100000Z/);assert.match(content,/DTEND:20261112T130000Z/);assert.match(content.replace(/\r\n /g,''),/URL:https:\/\/weldoo.example\/academy\/a010/);assert.match(content,/SUMMARY:Webinar\\, safe\\; title/);assert.equal(courseCalendarExport({...item,starts_at:null},'https://weldoo.example'),null);
console.log('PASS A07 exact start/end transitions, undated state, countdown, UTC ICS dates, escaped text and canonical Academy URL');

assert.equal(webinarRoomUrl('javascript:alert(1)'),null);assert.equal(webinarRoomUrl('http://example.com/room'),null);assert.equal(webinarRoomUrl('https://user:pass@example.com/room'),null);assert.equal(webinarRoomUrl('http://127.0.0.1:5510/'),null);assert.equal(webinarRoomUrl('http://127.0.0.1:5510/',true),'http://127.0.0.1:5510/');assert.equal(webinarRoomUrl('https://meet.jit.si/weldoo-test'),'https://meet.jit.si/weldoo-test');
console.log('PASS A08 room URLs reject script, credentials and insecure remote origins; local HTTP only when explicitly allowed for development');
