/* eslint-disable @typescript-eslint/no-require-imports -- Standalone harness executes real routes against temporary PostgreSQL and real RLS. */
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), assert = require('node:assert/strict');
const root = process.cwd(), ts = require('typescript'), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, file);
const pgPath = process.env.PGLITE_PACKAGE_PATH ?? path.dirname(path.dirname(require.resolve('@electric-sql/pglite')));
const { PGlite } = require(pgPath), { pgcrypto } = require(pgPath + '/dist/contrib/pgcrypto.cjs'), { pg_trgm } = require(pgPath + '/dist/contrib/pg_trgm.cjs');
const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });
const ids = { company: '11000000-0000-4000-8000-000000000001', training_provider: '11000000-0000-4000-8000-000000000002', professional: '11000000-0000-4000-8000-000000000003', inactive: '11000000-0000-4000-8000-000000000004', newCompany: '11000000-0000-4000-8000-000000000005', newProvider: '11000000-0000-4000-8000-000000000006' };
let session = ids.company, rpcCalls = [], failRpc = false;
const client = {
  auth: { getUser: async () => ({ data: { user: session ? { id: session } : null }, error: null }) },
  from(table) { const filters = []; const query = { select() { return query; }, eq(key, value) { filters.push([key, value]); return query; }, maybeSingle: async () => ({ data: (await db.query('select * from public.' + table + ' where ' + filters.map(([key], i) => key + '=$' + (i + 1)).join(' and '), filters.map(([, value]) => value))).rows[0] ?? null, error: null }) }; return query; },
  rpc: async (name, args) => { rpcCalls.push({ name, args }); if (failRpc) return { data: null, error: { message: 'Local failure' } }; try { return { data: (await db.query('select public.save_organisation_profile_v21($1,$2::jsonb) as id', [args.entity_type, JSON.stringify(args.entity_data)])).rows[0].id, error: null }; } catch (error) { return { data: null, error: { message: error.message } }; } },
};
Module._load = function (name, ...args) { if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => client }; return load.call(this, name, ...args); };
const { companyProfileSchema } = require('../src/lib/validators/company-profile.ts');
const { trainingProviderProfileSchema } = require('../src/lib/validators/training-provider-profile.ts');
const { organisationDetailsColumns } = require('../src/lib/profile/organisation.ts');
const companyPOST = require('../src/app/api/profile/company/route.ts').POST, providerPOST = require('../src/app/api/profile/training-provider/route.ts').POST;
const sample = { name: 'Local saved organisation', description: 'Line one\nLine two', location: 'Barcelona', businessTypes: '["manufacturer_producer","service_provider"]', currentStatus: 'hiring', sector: 'Legacy industry', companySize: '11-50 employees', trainingTypes: '["TIG courses","Custom offer, retained"]' };
function request(values = sample) { const form = new FormData(); for (const [key, value] of Object.entries(values)) form.set(key, value); form.set('ownerProfileId', ids.professional); form.set('id', ids.professional); return new Request('http://local/api/profile', { method: 'POST', body: form }); }
async function uid(id, role = 'authenticated') { await db.exec('reset role'); session = id; await db.query("select set_config('review.uid',$1,false)", [id ?? '']); await db.exec('set role ' + role); }
async function row(table, owner = session) { return (await db.query('select * from public.' + table + ' where owner_profile_id=$1', [owner])).rows[0]; }
async function rpc(type, details) { return db.query('select public.save_organisation_profile_v21($1,$2::jsonb) as id', [type, JSON.stringify(details)]); }
async function rejected(fn, code) { try { await fn(); assert.fail('Expected rejection'); } catch (error) { assert.equal(error.code, code); } }
(async () => {
  for (const schema of [companyProfileSchema, trainingProviderProfileSchema]) {
    assert.ok(schema.safeParse(sample).success);
    for (const businessTypes of ['not JSON', '["unknown"]', '["service_provider","service_provider"]', '{}', 'null']) assert.equal(schema.safeParse({ ...sample, businessTypes }).success, false);
    for (const currentStatus of ['open_to_opportunities', 'available', '', 'Hiring']) assert.equal(schema.safeParse({ ...sample, currentStatus }).success, false);
    assert.deepEqual(schema.parse({ ...sample, businessTypes: '[]', currentStatus: 'none' }).businessTypes, []);
  }
  assert.deepEqual(trainingProviderProfileSchema.parse(sample).trainingTypes, ['TIG courses', 'Custom offer, retained']);
  assert.deepEqual(trainingProviderProfileSchema.parse({ name: 'Old provider', trainingTypes: 'TIG, MIG/MAG' }).trainingTypes, ['TIG', 'MIG/MAG']);
  console.log('PASS shared catalogue, duplicates, status bounds, empty selections and comma-preserving legacy training values');
  await db.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('review.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;");
  for (const file of ['0001_initial_schema.sql', '0002_row_level_security.sql', '0017_professional_roles_skills.sql']) await db.exec(fs.readFileSync(root + '/src/db/migrations/' + file, 'utf8'));
  for (const [key, id] of Object.entries(ids)) {
    await db.query('insert into auth.users values($1)', [id]);
    await db.query('insert into public.profiles(id,profile_type,status,display_name,onboarding_completed) values($1,$2,$3,$4,true)', [id, key === 'inactive' || key === 'newCompany' ? 'company' : key === 'newProvider' ? 'training_provider' : key, key === 'inactive' ? 'deactivated' : 'active', 'Old ' + key]);
  }
  await db.query("insert into public.companies(owner_profile_id,name,sector,company_size) values($1,'Old company','Legacy industry','11-50 employees')", [ids.company]);
  await db.query("insert into public.training_providers(owner_profile_id,name,training_types) values($1,'Old provider',array['Custom offer, retained'])", [ids.training_provider]);
  await db.exec(fs.readFileSync(root + '/src/db/migrations/0018_organisation_status_business_types.sql', 'utf8'));
  const oldCompany = await row('companies', ids.company), oldProvider = await row('training_providers', ids.training_provider);
  assert.equal(oldCompany.sector, 'Legacy industry'); assert.equal(oldCompany.company_size, '11-50 employees'); assert.deepEqual(oldProvider.training_types, ['Custom offer, retained']);
  assert.deepEqual(oldCompany.business_types, []); assert.equal(oldProvider.current_status, 'none');
  console.log('PASS additive migration retains entity IDs, sector, size and training offers with no inferred status');
  process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED = 'false'; assert.equal(organisationDetailsColumns('id,name'), 'id,name');
  await uid(ids.company); assert.equal((await companyPOST(request())).status, 409); assert.equal(rpcCalls.length, 0);
  process.env.WELDOO_ORGANISATION_PROFILE_V21_ENABLED = 'true'; assert.ok(organisationDetailsColumns('id').includes('business_types'));
  for (const [type, post, table, expectedUrl, original] of [['company', companyPOST, 'companies', '/companies/', oldCompany], ['training_provider', providerPOST, 'training_providers', '/training-providers/', oldProvider]]) {
    rpcCalls = []; await uid(null); assert.equal((await post(request())).status, 401);
    await uid(ids.professional); assert.equal((await post(request())).status, 403);
    await uid(ids[type === 'company' ? 'training_provider' : 'company']); assert.equal((await post(request())).status, 403);
    await uid(ids[type]); assert.equal((await post(request({ ...sample, businessTypes: '["unknown"]' }))).status, 400);
    const stale = { ...sample }; delete stale.businessTypes; delete stale.currentStatus; assert.equal((await post(request(stale))).status, 409);
    delete stale.sector; assert.equal((await post(request({ ...stale, businessTypes: '[]' }))).status, 409);
    assert.equal(rpcCalls.length, 0);
    const response = await post(request()); assert.equal(response.status, 200); assert.equal((await response.json()).publicProfileUrl, expectedUrl + original.id);
    const saved = await row(table); assert.equal(saved.id, original.id); assert.equal(saved.owner_profile_id, ids[type]); assert.deepEqual(saved.business_types, ['manufacturer_producer', 'service_provider']); assert.equal(saved.current_status, 'hiring'); assert.equal(saved.description.replaceAll('\r\n', '\n'), 'Line one\nLine two');
    assert.equal(rpcCalls[0].args.entity_data.id, undefined); assert.equal(rpcCalls[0].args.entity_data.owner_profile_id, undefined);
    if (type === 'company') { assert.equal(saved.sector, 'Legacy industry'); assert.equal(saved.company_size, '11-50 employees'); }
    else assert.deepEqual(saved.training_types, ['TIG courses', 'Custom offer, retained']);
    failRpc = true; assert.equal((await post(request())).status, 400); failRpc = false;
    assert.equal((await post(request({ ...sample, businessTypes: '[]', currentStatus: 'none' }))).status, 200); assert.deepEqual((await row(table)).business_types, []); assert.equal((await row(table)).current_status, 'none');
    console.log('PASS ' + type + ' route: 401/403/400/409 without writes, save/reload, stable entity URL, spoofed IDs ignored, explicit clear and failure response');
  }
  for (const [type, key, table] of [['company', 'newCompany', 'companies'], ['training_provider', 'newProvider', 'training_providers']]) {
    await uid(ids[key]); const args = { name: 'New organisation', business_types: ['distributor_wholesaler'], current_status: 'hiring', training_types: ['Training'] };
    const first = (await rpc(type, args)).rows[0].id; const second = (await rpc(type, { ...args, name: 'New organisation edited', id: oldCompany.id, owner_profile_id: ids.company })).rows[0].id;
    assert.equal(first, second); assert.equal((await row(table)).owner_profile_id, ids[key]); assert.equal((await db.query('select count(*)::int as n from public.' + table + ' where owner_profile_id=$1', [ids[key]])).rows[0].n, 1);
  }
  console.log('PASS create/edit creates exactly one owned entity and retains its ID');
  const details = { name: 'Atomic test', sector: 'Industry', company_size: 'Saved size', business_types: ['service_provider'], current_status: 'hiring' };
  await uid(ids.company); await rpc('company', details);
  const before = await row('companies');
  for (const invalid of [{ business_types: ['unknown'] }, { business_types: ['service_provider', 'service_provider'] }, { business_types: [null] }, { business_types: null }, { current_status: 'open_to_work' }, { current_status: null }]) await rejected(() => rpc('company', { ...details, ...invalid }), invalid.business_types === null || invalid.current_status === null ? '23502' : '23514');
  await db.exec('reset role');
  await db.exec("create function public.review_reject_base_write() returns trigger language plpgsql as $$begin if new.display_name = 'Force base failure' then raise exception 'Local base write failure' using errcode = '23514'; end if; return new; end;$$;create trigger review_reject_base_write before update on public.profiles for each row execute function public.review_reject_base_write();");
  await uid(ids.company); await rejected(() => rpc('company', { ...details, name: 'Force base failure' }), '23514'); assert.equal((await row('companies')).name, before.name);
  assert.equal((await db.query('select display_name from public.profiles where id=$1', [ids.company])).rows[0].display_name, 'Atomic test');
  await rpc('company', { name: 'Old shape direct RPC', sector: 'Industry' }); assert.deepEqual((await row('companies')).business_types, ['service_provider']); assert.equal((await row('companies')).current_status, 'hiring');
  assert.equal((await db.query('update public.companies set current_status=$1 where owner_profile_id=$2 returning id', ['hiring', ids.newCompany])).rows.length, 0);
  await rejected(() => rpc('training_provider', details), '42501'); await rejected(() => rpc('professional', details), '42501');
  await uid(ids.inactive); await rejected(() => rpc('company', details), '42501');
  await uid(null); await rejected(() => rpc('company', details), '42501'); await uid(null, 'anon'); await rejected(() => rpc('company', details), '42501');
  assert.equal((await db.query('select id from public.companies where owner_profile_id=$1', [ids.company])).rows.length, 1);
  console.log('PASS database catalogue/null/status constraints, atomic rollback, omitted-field preservation, role/owner isolation and existing public-read policy');
  await uid(ids.newCompany); const longCompany = await companyPOST(request({ ...sample, name: 'C'.repeat(160), description: 'D'.repeat(4000) })); assert.equal(longCompany.status, 200); assert.equal((await row('companies')).name.length, 160); assert.equal((await db.query('select bio from public.profiles where id=$1', [ids.newCompany])).rows[0].bio.length, 4000);
  await uid(ids.newProvider); assert.equal((await providerPOST(request({ ...sample, name: 'P'.repeat(160), description: 'D'.repeat(4000) }))).status, 200); assert.equal((await row('training_providers')).name.length, 160);
  console.log('PASS existing form boundaries: 160-character organisation names and 4000-character descriptions save into both entity and base profile');
  await db.exec('reset role'); await db.query("insert into public.companies(owner_profile_id,name) values($1,'Legacy duplicate')", [ids.company]);
  await uid(ids.company); await rejected(() => rpc('company', details), '21000');
  console.log('PASS duplicate legacy entities fail safely instead of editing an arbitrary row');
  await db.close();
})().catch(async (error) => { console.error(error.message, error.code); try { await db.close(); } catch {} process.exitCode = 1; });
