/* eslint-disable @typescript-eslint/no-require-imports -- Exercises the browser-independent curriculum builder. */
const assert = require('node:assert/strict');
const {structureDocument} = require('../src/lib/academy/document-import.ts');
const file = { name: 'training-guide.docx', size: 2048 };
const bodies = chapters => chapters.flatMap(c => c.lessons.flatMap(l => l.blocks.map(b => b.text)));

const material = structureDocument([
  {text:'Chapter 1 - Workshop',level:1},
  {text:'The instructor checks the equipment and the ventilation before the practical training begins.'},
  {text:'Checklist',level:2}, {text:'A < B & C > D'},
  {text:'Chapter 2 - Review'}, {text:'123'},
],file);
assert.equal(material.details.title, 'Workshop');
assert.equal(material.details.language, 'en');
assert.equal(material.chapters.length, 2);
assert.deepEqual(material.chapters[0].lessons.map(l => l.title), ['Introduction','Checklist']);
assert.ok(bodies(material.chapters).includes('<p>A &lt; B &amp; C &gt; D</p>'));
assert.ok(bodies(material.chapters).includes('<p>123</p>'));

const long = 'a&😀'.repeat(24000);
const large = structureDocument([{text:long}],file);
assert.ok(bodies(large.chapters).every(b => b.length <= 100000));
assert.equal(bodies(large.chapters).join('').replace(/<\/?p>/g,'').replaceAll('&amp;','&'), long);
assert.equal(large.details.title, 'training guide');
assert.throws(() => structureDocument([], file), /No readable text/);
assert.throws(() => structureDocument(Array.from({length:101},(_,i) => ({text:'Chapter '+i,level:1})),file), /too much text/);
console.log('PASS imported chapter and lesson structure, safe literal text, Unicode, limits and empty sources');
