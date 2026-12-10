/* eslint-disable @typescript-eslint/no-require-imports */
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {productSchema,matchesTechnicalFilters}=require('../src/lib/marketplace/model.ts');
const p={id:'99000000-0000-4000-8000-000000000001',name:'Welder',category:'welding-eq',subcategory:'MIG/MAG welding machines',brand:'Brand',description:'A product',isNew:true,isSpecialOffer:false,status:'draft',specs:[['Welding process','MIG/MAG'],['Welding current','220 A'],['Technology','Inverter'],['Material','Steel; Aluminium'],['Power supply','230/400 V'],['Duty cycle','Heavy']],images:[],documents:[]};
assert.ok(productSchema.safeParse(p).success);
for(const bad of [{...p,name:' '},{...p,category:'invalid'},{...p,subcategory:'TIG rods'},{...p,owner_id:'someone'},{...p,images:Array(7).fill(p.id)},{...p,specs:[['','value']]}])assert.equal(productSchema.safeParse(bad).success,false);
assert.ok(matchesTechnicalFilters(p,{current:['201–250 A'],technology:['Inverter'],material:['Aluminium'],power:['230/400 V']}));
assert.equal(matchesTechnicalFilters(p,{current:['>300 A']}),false);
assert.equal(matchesTechnicalFilters(p,{technology:['Pulse'],material:['Steel']}),false);
assert.ok(matchesTechnicalFilters(p,{technology:['Pulse','Inverter']}));
assert.equal(matchesTechnicalFilters({...p,subcategory:'TIG welding machines'},{technology:['Pulse']}),false);
console.log('PASS schema, category/subcategory, blank spec, image limit, strict owner rejection, AND across groups / OR within groups, current ranges, multi-value materials, unrelated subcategory reset.');
