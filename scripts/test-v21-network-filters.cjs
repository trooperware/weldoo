/* eslint-disable @typescript-eslint/no-require-imports -- Exercises real Network filtering and rollout boundaries with controlled reads. */
const fs = require('node:fs'), Module = require('node:module'), assert = require('node:assert/strict'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, f);
const { id, owner, stamp, tables, client, reads, setFailure } = require('./test-support/network-directory-client.cjs');
function AppShell() {}
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => ({...client(),auth:{getClaims:async()=>({data:null,error:null})}}) };
  if (name === '@/lib/auth/session') return { get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth: async () => undefined };
  if (name === '@/components/app/app-shell') return { AppShell };
  return load.call(this, name, ...args);
};
function find(tree, name) { if (!tree || typeof tree !== 'object') return []; if (Array.isArray(tree)) return tree.flatMap((value) => find(value, name)); return [...(typeof tree.type === 'function' && tree.type.name === name ? [tree] : []), ...find(tree.props?.children, name)]; }

(async () => {
  const { parseNetworkFilters, NETWORK_FILTER_GROUPS, activeNetworkFilterCount } = require(root + '/src/lib/network/filters.ts');
  const { getNetworkHref } = require(root + '/src/lib/network/directory-navigation.ts');
  const { getNetworkDirectoryPage } = require(root + '/src/lib/network/queries.ts');
  const page = require(root + '/src/app/(community)/network/page.tsx').default;
  const declaration = (group, value, skill = true, certification = false) => ({ group, value, skill, certification });
  const a = tables.professional_profiles[24], b = tables.professional_profiles[25], certificateOnly = tables.professional_profiles[26];
  Object.assign(a, { professional_roles: ['welder'], positions: ['Senior Welding Engineer', 'PA — Flat butt weld'], materials: ['Custom alloy, with comma'], skill_declarations: [declaration('welder_type', 'TIG Welder (GTAW)'), declaration('inspection_method', 'UT'), declaration('material', 'Stainless steel')] });
  Object.assign(b, { professional_roles: ['welding_inspector'], positions: [], materials: ['Carbon steel'], skill_declarations: [declaration('inspection_method', 'UT')] });
  Object.assign(certificateOnly, { professional_roles: ['welder'], materials: [], positions: [], skill_declarations: [declaration('inspection_method', 'UT', false, true), declaration('material', 'Stainless steel', false, true)] });
  process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED = 'true';
  const search = async (filters, pageNumber = 1) => getNetworkDirectoryPage(client(), pageNumber, filters, owner);
  const role = await search({ role: ['welder', 'welding_inspector'] }); assert.equal(role.totalCount, 3);
  const intersection = await search({ role: ['welder', 'welding_inspector'], inspection: ['UT'], material: ['Stainless steel', 'Carbon steel'] });
  assert.deepEqual(new Set(intersection.items.map((item) => item.id)), new Set([a.profile_id, b.profile_id, certificateOnly.profile_id]));
  assert.equal((await search({ role: ['welder'], inspection: ['UT'], material: ['Stainless steel'] })).totalCount, 2);
  assert.equal((await search({ welderType: ['TIG Welder (GTAW)'], position: ['PA — Flat butt weld'], material: ['Custom alloy, with comma'], process: ['TIG', 'MIG/MAG'] })).totalCount, 1);
  assert.equal((await search({ inspection: ['UT'] })).totalCount, 3);
  assert.equal((await search({ role: ['welding_engineer'], position: ['Senior Welding Engineer'] })).totalCount, 0);
  assert.equal((await search({ position: ['Senior Welding Engineer'] })).totalCount, 1);
  assert.equal((await search({ type: 'company', material: ['Carbon steel'] })).totalCount, 0);
  const url = new URL(getNetworkHref({ query: 'Welding', role: ['welder', 'welding_inspector'], process: ['TIG', 'MIG/MAG'], material: ['Custom alloy, with comma', 'Quote " and \\ slash'] }, 3), 'https://weldoo.test');
  const params = Object.fromEntries([...new Set(url.searchParams.keys())].map((key) => [key, url.searchParams.getAll(key).length > 1 ? url.searchParams.getAll(key) : url.searchParams.get(key)]));
  const parsed = parseNetworkFilters(params); assert.equal(parsed.invalid, false); assert.equal(activeNetworkFilterCount(parsed.filters), 6); assert.deepEqual(parsed.filters.material, ['Custom alloy, with comma', 'Quote " and \\ slash']);
  assert.equal(parseNetworkFilters({ role: ['welder', 'welder'] }).filters.role.length, 1);
  for (const invalid of [{ role: 'Welding Engineer' }, { material: ['X'.repeat(501)] }, { material: Array.from({ length: 25 }, (_, i) => 'm' + i) }, { availability: 'verified' }, { experience: 'NaN' }]) assert.equal(parseNetworkFilters(invalid).invalid, true);
  assert.deepEqual(parseNetworkFilters({type:['company','training_provider']}).filters.type,['company','training_provider']);
  assert.equal((await search({type:['company','training_provider']})).totalCount,(await search({type:'company'})).totalCount+(await search({type:'training_provider'})).totalCount);
  assert.equal(NETWORK_FILTER_GROUPS.length, 6);
  console.log('PASS six groups: OR within/AND between, literal legacy/custom values, role-position separation, V23 includes skill OR certification without changing profile declarations, lossless multi-value URL and invalid input');

  process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED = 'false'; reads.length = 0;
  assert.equal((await search({ material: ['Custom alloy, with comma'], position: ['Senior Welding Engineer'] })).totalCount, 1);
  assert.equal((await search({ material: ['Stainless steel'], role: undefined })).items.some((item) => item.id === certificateOnly.profile_id), false);
  assert.ok(reads.filter((read) => read.table === 'professional_profiles').every((read) => !read.columns.includes('skill_declarations') && !read.columns.includes('professional_roles')));
  await assert.rejects(() => search({ role: ['welder'] }), /not available/);
  let tree = await page({ searchParams: Promise.resolve({ role: 'welder' }) }); let props = find(tree, 'NetworkDirectory')[0].props;
  assert.equal(props.filterIssue, 'unavailable'); assert.equal(props.items.length, 0); assert.equal(props.structuredSkillsEnabled, false);
  tree = await page({ searchParams: Promise.resolve({ role: 'invalid' }) }); props = find(tree, 'NetworkDirectory')[0].props; assert.equal(props.filterIssue, 'invalid');
  console.log('PASS rollout off: only established columns requested, old filters work and unavailable/invalid selections never become broad results');

  // A match after 1000 authorized profiles must still contribute to totals/pages.
  process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED = 'true';
  const count = 1205;
  for (let i = 0; i < count; i++) {
    const profileId = id(10000 + i);
    tables.profiles.push({ ...tables.profiles[0], id: profileId, display_name: 'Batch ' + i, created_at: stamp });
    tables.professional_profiles.push({ profile_id: profileId, availability: 'available', years_experience: 8, professional_roles: ['welding_technician'], welding_processes: [], positions: [], materials: [], skill_declarations: [declaration('material', 'Batch material')] });
  }
  const last = await search({ role: ['welding_technician'], material: ['Batch material'] }, 101);
  assert.equal(last.totalCount, count); assert.equal(last.totalPages, 101); assert.equal(last.items.length, 5);
  const first = await search({ role: ['welding_technician'], material: ['Batch material'] });
  assert.ok(last.items.every((item) => !first.items.some((other) => other.id === item.id)));
  setFailure('professional_profiles'); await assert.rejects(() => search({ material: ['Batch material'] }), /Controlled read failure/); setFailure(null);
  console.log('PASS bounded reads: all 1205 matches counted, last page complete and read failure propagated without partial results');
})().catch((error) => { console.error(error); process.exitCode = 1; });
