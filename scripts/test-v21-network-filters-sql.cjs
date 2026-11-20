/* eslint-disable @typescript-eslint/no-require-imports -- Real directory reads against temporary PostgreSQL and existing RLS. */
const fs = require('node:fs'), Module = require('node:module'), assert = require('node:assert/strict'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, f);

(async () => {
  const { createReviewDb } = require('./test-support/profile-tabs-db.cjs');
  const { getNetworkDirectoryPage } = require(root + '/src/lib/network/queries.ts');
  const review = await createReviewDb(); const { db, ids } = review;
  try {
    await db.query('update public.professional_profiles set professional_roles=$1, materials=$2, positions=$3, skill_declarations=$4::jsonb where profile_id=$5', [['welder'], ['Custom alloy, retained'], ['Senior Welding Engineer'], JSON.stringify([{ group: 'inspection_method', value: 'UT', skill: true, certification: false }]), ids.professional]);
    for (const [profileId, role, skill] of [[ids.pending, 'welder', false], [ids.other, 'welding_inspector', true], [ids.inactive, 'welder', true]]) await db.query('insert into public.professional_profiles(profile_id,professional_roles,skill_declarations) values($1,$2,$3::jsonb)', [profileId, [role], JSON.stringify([{ group: 'inspection_method', value: 'UT', skill, certification: true }])]);
    process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED = 'true';
    const result = await getNetworkDirectoryPage(review.client(null), 1, { role: ['welder', 'welding_inspector'], inspection: ['UT'] });
    assert.deepEqual(new Set(result.items.map((item) => item.id)), new Set([ids.professional, ids.other, ids.pending]));
    const legacy = await getNetworkDirectoryPage(review.client(ids.connected), 1, { role: ['welder'], position: ['Senior Welding Engineer'], material: ['Custom alloy, retained'], process: ['TIG', 'MIG/MAG'] }, ids.connected);
    assert.equal(legacy.items.length, 1); assert.equal(legacy.items[0].id, ids.professional);
    const noInference = await getNetworkDirectoryPage(review.client(null), 1, { role: ['welding_engineer'], position: ['Senior Welding Engineer'] }); assert.equal(noInference.totalCount, 0);
    process.env.WELDOO_PROFILE_SKILLS_V21_ENABLED = 'false';
    const log = [];
    const disabled = await getNetworkDirectoryPage(review.client(null, { log }), 1, { material: ['Custom alloy, retained'] }); assert.equal(disabled.items[0].id, ids.professional);
    assert.ok(log.filter((entry) => entry.table === 'professional_profiles').every((entry) => !entry.select.includes('professional_roles') && !entry.select.includes('skill_declarations')));
    assert.ok(result.items.every((item) => item.id !== ids.inactive));
    assert.equal((await db.query('select skill_declarations from professional_profiles where profile_id=$1',[ids.pending])).rows[0].skill_declarations[0].skill,false);
    console.log('PASS temporary PostgreSQL: actual authorized reads, OR/AND, literal legacy values, V23 certificate-only included without rewriting skill, inactive profiles excluded and rollout-off column guard');
  } finally { await db.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
