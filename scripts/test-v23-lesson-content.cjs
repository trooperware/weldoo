/* eslint-disable @typescript-eslint/no-require-imports -- Isolated clock/calendar checks. */
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict'),ts=require('typescript');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...a){return resolve.call(this,n.startsWith('@/')?process.cwd()+'/src/'+n.slice(2):n,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const {safeLessonHtml,safeLessonMedia,lessonVideoUrl}=require('../src/lib/academy/lesson-content.ts');
const malicious='<h2>Title</h2><p onclick="alert(1)"><strong>Bold</strong><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">Bad link</a><iframe src="https://evil.test"></iframe></p>';
const safe=safeLessonHtml(malicious);assert.match(safe,/<h2>Title<\/h2>/);assert.match(safe,/<strong>Bold<\/strong>/);assert.doesNotMatch(safe,/onclick|script|onerror|iframe|javascript|<img/i);
assert.equal(safeLessonMedia('javascript:alert(1)'),null);assert.equal(safeLessonMedia('//evil.test'),null);assert.equal(safeLessonMedia('https://user:pass@example.com'),null);assert.equal(safeLessonMedia('/safe.png'),'/safe.png');
assert.equal(lessonVideoUrl('https://youtu.be/dQw4w9WgXcQ'),'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');assert.equal(lessonVideoUrl('https://vimeo.com/76979871'),'https://player.vimeo.com/video/76979871');assert.equal(lessonVideoUrl('http://127.0.0.1:5510/'),null);
console.log('PASS A11 formatted text preserved; scripts, handlers, unsafe links/embeds/credentials removed; media and video normalization');

assert.equal(safeLessonHtml('<h1>Title</h1><h2>Subtitle</h2><p>Text</p>'),'<h1>Title</h1><h2>Subtitle</h2><p>Text</p>');
