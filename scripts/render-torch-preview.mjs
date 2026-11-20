import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
const out=path.resolve('../output/planning/torch-components');
const cache=path.resolve('node_modules/.cache/torch-preview');
await fs.mkdir(out,{recursive:true});await fs.mkdir(cache,{recursive:true});
await fs.writeFile(path.join(cache,'utils.mjs'),'export const cn=(...c)=>c.filter(Boolean).join(" ");');
const components={};
for(const name of ['button','icon-button','badge','avatar','input','textarea','select','search-field','choice','date-range','file-upload','stepper','filter-chip','tabs','dropdown','message-list-item','notification-item','chat-bubble','empty-state','loading-state','error-state','toast','feed-dialog','filter-sheet','action-sheet','action-menu']){
 const source=(await fs.readFile(`src/components/${name === 'feed-dialog' ? 'feed' : 'ui'}/${name}.tsx`,'utf8')).replace('@/lib/utils','./utils.mjs').replace('./filter-chip','./filter-chip.mjs').replace('@/components/feed/feed-dialog','./feed-dialog.mjs').replace('./button','./button.mjs');
 const result=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 await fs.writeFile(path.join(cache,name+'.mjs'),result);
 Object.assign(components,await import(pathToFileURL(path.join(cache,name+'.mjs'))+'?t='+Date.now()));
}
const {Button,IconButton,Badge,Avatar,Input,Textarea,Select,SearchField,Checkbox,Radio,Toggle,DateRange,FileUpload,Stepper,FilterChip,Tabs,Dropdown,MessageListItem,NotificationItemContents,ChatBubble,EmptyState,LoadingState,ErrorState,Toast,FeedDialog,FilterSheet,ActionSheet,ActionMenu}=components;
const h=React.createElement;
const icon=h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','aria-hidden':true},h('path',{d:'M12 5v14M5 12h14',strokeWidth:2,strokeLinecap:'round'}));
function DatesExample(){const [dates,setDates]=React.useState({from:'2026-10-01',to:'2026-10-31'});return h(DateRange,{...dates,onChange:(key,value)=>setDates({...dates,[key]:value}),onClear:()=>setDates({from:'',to:''})});}
function FilesExample(){const [files,setFiles]=React.useState([]);return h(FileUpload,{label:'Choose test attachment',constraints:'Text files up to 1 KB',accept:'.txt',files,validate:file=>file.size>1024?'Use a file of 1 KB or less.':undefined,onFiles:items=>setFiles(items.map(file=>({id:file.name,name:file.name,size:file.size}))),onRemove:id=>setFiles(files.filter(f=>f.id!==id))});}
function MessageExample(){const [selected,setSelected]=React.useState(false);return h(MessageListItem,{name:'Alex Smith',avatar:h(Avatar,{initials:'AS'}),time:'12m',preview:'Can we discuss the welding procedure?',unreadCount:3,selected,onSelect:()=>setSelected(true)});}
function DialogExample(){const [open,setOpen]=React.useState(false);return h(React.Fragment,null,h(Button,{onClick:()=>setOpen(true)},'Open sample dialog'),h(FeedDialog,{open,onOpenChange:setOpen,title:'Sample dialog',footer:h(Button,{onClick:()=>setOpen(false)},'Done')},h(Input,{label:'Sample name'})));}
function SheetExample(){const [kind,setKind]=React.useState(''),[checked,setChecked]=React.useState(false);return h(React.Fragment,null,h(Button,{onClick:()=>setKind('filter')},'Open filter sheet'),h(Button,{onClick:()=>setKind('action')},'Open action sheet'),h(FilterSheet,{title:'Role',open:kind==='filter',onClose:()=>setKind(''),resultCount:checked?1:3,reset:h('button',{onClick:()=>setChecked(false)},'Reset')},h(Checkbox,{label:'Welder',sheet:true,checked,onChange:e=>setChecked(e.target.checked)})),h(ActionSheet,{title:'Post',open:kind==='action',onClose:()=>setKind(''),actions:[{label:'Edit',onSelect:()=>{}},{label:'Delete',destructive:true,onSelect:()=>{}}]}));}
function MenuChild(){const [editing,setEditing]=React.useState(false);return h(React.Fragment,null,h('button',{'data-close-action-menu':true,role:'menuitem',onClick:()=>setEditing(true)},'Edit sample'),h(FeedDialog,{title:'Edit sample',open:editing,onOpenChange:setEditing},h(Input,{label:'Sample content',defaultValue:'Preserved text'})));}
const sections=[
 ['Button',h(Button,null,'Apply now'),h(Button,{variant:'secondary'},'Save'),h(Button,{variant:'secondary','aria-pressed':true},'Saved ✓'),h(Button,{disabled:true},'Applied'),h(Button,{variant:'create'},'Post a job'),h(Button,{size:'lg'},'Register now'),h(Button,{variant:'ghost'},'Cancel')],
 ['IconButton',h(IconButton,{label:'Create',icon,count:3}),h(IconButton,{label:'Disabled create',icon,disabled:true})],
 ['Badge',...['default','success','neutral','new','offer','in-person','virtual'].map(variant=>h(Badge,{variant},variant))],
 ['Avatar',h(Avatar,{initials:'JE',size:'sm'}),h(Avatar,{initials:'JE'}),h(Avatar,{initials:'JE',size:'lg'}),h(Avatar,{initials:'SC',shape:'logo'})],
 ['Choices',h(Checkbox,{label:'TIG',sheet:true}),h(Checkbox,{label:'MIG',defaultChecked:true,sheet:true}),h(Checkbox,{label:'Unavailable',disabled:true}),h(Radio,{label:'Professional',name:'profile-type',defaultChecked:true,sheet:true}),h(Radio,{label:'Company',name:'profile-type',sheet:true}),h(Toggle,{label:'Email notifications',description:'Notify me about updates'})],
 ['Form flows',h(DatesExample),h(FilesExample),h(Stepper,{steps:['Details','Content','Publish'],current:1})],
 ['Navigation',h(FilterChip,{active:true,count:2},'Skills'),h(Dropdown,{label:'Role',items:[{label:'Professional',selected:true},{label:'Company',selected:false}]}),h(Tabs,{items:[{id:'about',label:'About',content:'About content'},{id:'activity',label:'Activity',content:'Activity content'}]})],
 ['Activity rows',h(MessageExample),h('div',{className:'torch-notification-row unread'},h(NotificationItemContents,{avatar:h(Avatar,{initials:'AS'}),title:'Alex Smith',body:'commented on your post',time:'12m ago',unread:true}))],
 ['Dialog',h(DialogExample),h(SheetExample),h(ActionMenu,{label:'Sample options',title:'Post'},h(MenuChild))],
 ['States',h(EmptyState,{title:'No products yet',description:'Add your first product to showcase it here.'}),h(EmptyState,{variant:'no-results',title:'No jobs match your search',description:'Try fewer words or remove a filter.'}),h(ErrorState,{inline:true,title:'Could not save your changes',description:'Your draft is kept. Please try again.'}),h(LoadingState,{label:'Loading sample'}),h(Toast,{message:'Preview ready',success:true})],
 ['ChatThread',h('div',{style:{width:'100%',background:'var(--torch-bg)',padding:'16px'}},h(ChatBubble,{time:'10:24'},'Can you share the welding procedure?'),h(ChatBubble,{outgoing:true},'Yes, I will send it today.'),h(ChatBubble,{outgoing:true,time:'10:25'},'We can review it together.'))],
 ['Fields',h(SearchField,{'aria-label':'Search jobs',placeholder:'Search jobs…'}),h(Input,{id:'password',label:'Password',type:'password',defaultValue:'test-only'}),h(Input,{id:'name',label:'Name',placeholder:'Your name',required:true}),h(Input,{id:'invalid',label:'Email',error:'Enter a valid email address',defaultValue:'invalid'}),h(Textarea,{id:'description',label:'Description',placeholder:'Describe your experience',maxLength:1000}),h(Select,{id:'choice',label:'Country'},h('option',null,'Spain'))],
];
const markup=renderToStaticMarkup(h('main',null,sections.map(([name,...children])=>h('section',{key:name},h('h2',null,name),h('div',{className:'samples'},...children)))));
const css=await postcss([tailwind()]).process(await fs.readFile('src/app/globals.css','utf8'),{from:'src/app/globals.css'});
await fs.writeFile(path.join(out,'styles.css'),css.css.replaceAll('/fonts/','/app/public/fonts/'));
await fs.writeFile(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Torch · React components</title><link rel="stylesheet" href="styles.css"><style>main{padding:var(--torch-space-24)}section{padding:var(--torch-space-24);margin-bottom:var(--torch-space-20);background:var(--torch-white);border-radius:var(--torch-radius-md)}h2{font-size:var(--torch-fs-section-title);margin-bottom:var(--torch-space-16)}.samples{display:flex;gap:var(--torch-space-16);align-items:center;flex-wrap:wrap}.samples>label{width:100%}</style><body><div id="preview-root">${markup}</div><script src="interactive.js"></script></body></html>`);
console.log('Rendered actual React components:',out);

// Bundle the same components for browser interaction checks; no app route is added.
const {createRequire} = await import('node:module');
const require = createRequire(import.meta.url);
const webpack = require('next/dist/compiled/webpack/webpack').webpack;
const self = await fs.readFile(import.meta.filename,'utf8');
const declarations = self.slice(self.indexOf('const h=React.createElement;'), self.indexOf('const markup='));
const names = ['Button','IconButton','Badge','Avatar','Input','Textarea','Select','SearchField','Checkbox','Radio','Toggle','DateRange','FileUpload','Stepper','FilterChip','Tabs','Dropdown','MessageListItem','NotificationItemContents','ChatBubble','EmptyState','LoadingState','ErrorState','Toast','FeedDialog','FilterSheet','ActionSheet','ActionMenu'];
const files = ['button','icon-button','badge','avatar','input','textarea','select','search-field','choice','choice','choice','date-range','file-upload','stepper','filter-chip','tabs','dropdown','message-list-item','notification-item','chat-bubble','empty-state','loading-state','error-state','toast','feed-dialog','filter-sheet','action-sheet','action-menu'];
const entry = `import React from 'react';import {hydrateRoot} from 'react-dom/client';\n` + names.map((n,i)=>`import {${n}} from './${files[i]}.mjs';`).join('\n')+ '\n'+declarations+`hydrateRoot(document.getElementById('preview-root'),React.createElement('main',null,sections.map(([name,...children])=>React.createElement('section',{key:name},React.createElement('h2',null,name),React.createElement('div',{className:'samples'},...children)))));`;
await fs.writeFile(path.join(cache,'entry.mjs'),entry);
await new Promise((resolve,reject)=>webpack({mode:'development',devtool:false,entry:path.join(cache,'entry.mjs'),output:{path:out,filename:'interactive.js'}},(err,stats)=>err?reject(err):stats.hasErrors()?reject(Error(stats.toString({all:false,errors:true}))):resolve()));
