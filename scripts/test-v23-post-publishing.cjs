/* eslint-disable @typescript-eslint/no-require-imports -- Real publishing route with an isolated database double; no community posts created. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
let current;
Module._load = function (name, ...args) { return name === '@/lib/supabase/server' ? { createSupabaseServerClient: async () => current } : load.call(this, name, ...args); };
const { POST } = require(root + '/src/app/api/feed/posts/route.ts');
function client({ user = 'owner', active = true, onboarded = true, insertError = false } = {}) {
  const writes = [];
  return { writes, auth: { getUser: async () => ({ data: { user: user ? { id: user } : null }, error: null }) }, from(table) {
    if (table === 'profiles') return { select: () => ({ eq: (key, value) => ({ maybeSingle: async () => {
      assert.equal(key, 'id'); assert.equal(value, user);
      return { data: { onboarding_completed: onboarded, status: active ? 'active' : 'suspended' }, error: null };
    } }) }) };
    assert.equal(table, 'posts'); return { insert: async rows => { writes.push(...rows); return { error: insertError ? { message: 'Controlled failure' } : null }; } };
  } };
}
function request(body, images = []) { const form = new FormData(); form.set('body', body); form.set('imageUrls', JSON.stringify(images)); return new Request('http://local/api/feed/posts', { method: 'POST', body: form }); }
test('text publication preserves line breaks, uses the authenticated author, and accepts exactly 1000 characters', async () => {
  current = client();
  for (const body of ['  First line\nSecond <line>  ', 'x'.repeat(1000), 'x'.repeat(998) + '\ny']) {
    const result = await POST(request(body)); assert.equal(result.status, 200); assert.equal((await result.json()).status, 'success');
    assert.deepEqual(current.writes.at(-1), { author_profile_id: 'owner', body: body.trim(), image_url: null, image_urls: [], status: 'published', tags: [] });
  }
});
test('empty, whitespace and excess text are rejected before any write', async () => {
  current = client(); for (const body of ['', ' \n ', 'x'.repeat(1001)]) assert.equal((await POST(request(body))).status, 400); assert.equal(current.writes.length, 0);
});
test('guests, suspended members and incomplete onboarding cannot publish', async () => {
  for (const [options, status] of [[{ user: null }, 401], [{ active: false }, 403], [{ onboarded: false }, 403]]) {
    current = client(options); assert.equal((await POST(request('Text'))).status, status); assert.equal(current.writes.length, 0);
  }
});
test('database failures return an error instead of claiming success', async () => {
  current = client({ insertError: true }); const response = await POST(request('Draft')); assert.equal(response.status, 400); assert.equal((await response.json()).status, 'error');
});
test('photo-only publishing keeps ordered images and rejects more than twelve or invalid URLs', async () => {
  const images = ['https://example.invalid/one.png', 'https://example.invalid/two.png']; current = client();
  assert.equal((await POST(request('', images))).status, 200); assert.deepEqual(current.writes[0].image_urls, images); assert.equal(current.writes[0].body, ' ');
  for (const invalid of [Array(13).fill(images[0]), ['invalid']]) assert.equal((await POST(request('', invalid))).status, 400);
  assert.equal(current.writes.length, 1);
});
