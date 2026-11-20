/* eslint-disable @typescript-eslint/no-require-imports -- Exercises directory pagination and the actual page's recoverable read failures. */
const fs = require('node:fs');
const Module = require('node:module');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root = process.cwd();
const originalResolve = Module._resolveFilename;
const originalLoad = Module._load;
Module._resolveFilename = function (name, ...args) {
  return originalResolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args);
};
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, file);

const { id, owner, client, setFailure } = require('./test-support/network-directory-client.cjs');
function find(tree, name) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap((value) => find(value, name));
  return [...(typeof tree.type === 'function' && tree.type.name === name ? [tree] : []), ...find(tree.props?.children, name)];
}
function AppShell() {}
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => client() };
  if (name === '@/lib/auth/session') return { get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth: async () => ({ profileId: owner, profileType: 'professional', publicProfileHref: '/professionals/' + owner }) };
  if (name === '@/components/app/app-shell') return { AppShell };
  return originalLoad.call(this, name, ...args);
};

(async () => {
  const { getNetworkDirectoryPage, getNetworkInvitations } = require(root + '/src/lib/network/queries.ts');
  const { getNetworkHref } = require(root + '/src/lib/network/directory-navigation.ts');
  const pages = await Promise.all([1, 2, 3].map((page) => getNetworkDirectoryPage(client(), page, {}, owner)));
  assert.deepEqual(pages.map((page) => page.items.length), [12, 12, 10]);
  assert.ok(pages.every((page) => page.totalCount === 34 && page.totalPages === 3));
  const items = pages.flatMap((page) => page.items);
  assert.equal(new Set(items.map((item) => item.id)).size, 34);
  assert.ok(items.every((item) => item.targetProfileId !== owner));
  assert.equal(items.find((item) => item.id === id(30)).coverUrl, '/professional-cover.jpg');
  for (const type of ['company', 'training_provider']) {
    const entity = items.find((item) => item.type === type);
    assert.equal(entity.href, `/${type === 'company' ? 'companies' : 'training-providers'}/${entity.id}`);
    assert.notEqual(entity.id, entity.targetProfileId);
    assert.equal(entity.coverUrl, '/organisation-cover.jpg');
    const ownDirectory = await getNetworkDirectoryPage(client(), 1, { type }, entity.targetProfileId);
    assert.equal(ownDirectory.totalCount, 1); assert.equal(ownDirectory.items.length, 1);
  }
  assert.equal(items.find((item) => item.id === id(30)).connectionStatus, 'accepted');
  assert.equal(items.find((item) => item.id === id(29)).connectionStatus, 'pending_sent');
  assert.equal(items.find((item) => item.id === id(28)).connectionStatus, 'pending_received');
  const filtered = await getNetworkDirectoryPage(client(), 1, { process: 'TIG', experience: '6-10', availability: 'open_to_opportunities' }, owner);
  assert.equal(filtered.totalCount, 7); assert.equal(filtered.items.length, 7);
  assert.ok(filtered.items.every((item) => item.type === 'professional' && item.statusLabel === 'Open to work'));
  assert.ok(filtered.items.some((item) => item.id === id(25)));
  const guest = await getNetworkDirectoryPage(client(), 1);
  assert.equal(guest.totalCount, 35); assert.ok(guest.items.every((item) => !item.canConnect));
  assert.equal((await getNetworkInvitations(client(), owner)).received.length, 1);
  const filters = { query: 'Name & role', location: 'Barcelona', process: 'MIG/MAG', availability: 'available', experience: '6-10', type: 'professional' };
  const parsed = new URL(getNetworkHref(filters, 2), 'https://weldoo.test');
  assert.equal(parsed.searchParams.get('q'), filters.query); assert.equal(parsed.searchParams.get('process'), 'MIG/MAG');
  assert.equal(parsed.searchParams.get('page'), '2'); assert.ok(!getNetworkHref({ ...filters, type: 'company' }).includes('page='));
  console.log('PASS real directory queries: covers/entity URLs, three connection states, guests, own-profile exclusion, stable pagination and older technical matches');

  const page = require(root + '/src/app/(community)/network/page.tsx').default;
  setFailure('companies');
  let tree = await page({ searchParams: Promise.resolve({ q: 'Engineer', location: 'Barcelona' }) });
  let props = find(tree, 'NetworkDirectory')[0].props;
  assert.equal(props.loadError, true); assert.equal(props.invitationsLoadError, false); assert.equal(props.invitations.length, 1);
  assert.equal(props.filters.query, 'Engineer'); assert.equal(props.filters.location, 'Barcelona');
  setFailure('invitations');
  tree = await page({ searchParams: Promise.resolve({}) }); props = find(tree, 'NetworkDirectory')[0].props;
  assert.equal(props.invitationsLoadError, true); assert.equal(props.loadError, false); assert.ok(props.items.length);
  setFailure(null);
  tree = await page({ searchParams: Promise.resolve({ q: ['one', 'two'], type: ['company', 'professional'], page: ['2', '3'] }) });
  props = find(tree, 'NetworkDirectory')[0].props;
  assert.equal(props.page, 1); assert.equal(props.filters.type, 'all'); assert.equal(props.filters.query, undefined);
  console.log('PASS actual Network page: independent read failures preserve usable content and filters; repeated URL parameters safely reset');
})().catch((error) => { console.error(error); process.exitCode = 1; });
