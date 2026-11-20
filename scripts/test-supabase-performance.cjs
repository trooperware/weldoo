/* eslint-disable @typescript-eslint/no-require-imports -- Isolated timing/privacy checks. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { getSupabaseDiagnosticFetch } = require('../src/lib/supabase/performance.ts');
test('real transport timing separates dispatch and upstream response wait', async () => {
  const http = require('node:http');
  const originalInfo = console.info, records = [];
  const server = http.createServer((req, res) => setTimeout(() => res.end('ok'), 80));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  process.env.WELDOO_PERFORMANCE_DIAGNOSTICS = 'true';
  console.info = (...args) => records.push(args);
  try {
    const response = await getSupabaseDiagnosticFetch()(`http://127.0.0.1:${server.address().port}/rest/v1/posts?PRIVATE=1`);
    assert.equal(await response.text(), 'ok');
    const record = JSON.parse(records[0][1]);
    assert.ok(record.dispatchMs >= 0);
    assert.ok(record.upstreamMs >= 60);
    assert.ok(record.eventLoopIdleMs > 0);
    assert.doesNotMatch(JSON.stringify(records), /PRIVATE|127\.0\.0\.1/);
  } finally {
    console.info = originalInfo;
    delete process.env.WELDOO_PERFORMANCE_DIAGNOSTICS;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
test('diagnostics are disabled by default', () => {
  delete process.env.WELDOO_PERFORMANCE_DIAGNOSTICS;
  assert.equal(getSupabaseDiagnosticFetch(), undefined);
});
test('timing preserves the response and excludes query strings, payloads and credentials', async () => {
  const originalFetch = global.fetch, originalInfo = console.info, records = [];
  const response = new Response('{"saved":true}', { headers: { 'sb-request-id': '1234-abcd' } });
  let received;
  process.env.WELDOO_PERFORMANCE_DIAGNOSTICS = 'true';
  global.fetch = async (...args) => { received = args; return response; };
  console.info = (...args) => records.push(args);
  try {
    const input = 'https://example.supabase.co/rest/v1/posts?body=eq.PRIVATE';
    const init = { method: 'POST', headers: { Authorization: 'Bearer PRIVATE' }, body: 'PRIVATE' };
    assert.equal(await getSupabaseDiagnosticFetch()(input, init), response);
    assert.deepEqual(received, [input, init]);
    assert.deepEqual(await response.json(), { saved: true });
    assert.equal(records.length, 1);
    assert.equal(JSON.parse(records[0][1]).resource, 'posts');
    assert.doesNotMatch(JSON.stringify(records), /PRIVATE|Authorization|example\.supabase/);
  } finally { global.fetch = originalFetch; console.info = originalInfo; delete process.env.WELDOO_PERFORMANCE_DIAGNOSTICS; }
});
test('failed requests still throw the original error and do not log its sensitive message', async () => {
  const originalFetch = global.fetch, originalInfo = console.info, records = [];
  const failure = new Error('PRIVATE transport details');
  process.env.WELDOO_PERFORMANCE_DIAGNOSTICS = 'true';
  global.fetch = async () => { throw failure; };
  console.info = (...args) => records.push(args);
  try {
    await assert.rejects(getSupabaseDiagnosticFetch()('https://example.supabase.co/auth/v1/token'), error => error === failure);
    assert.equal(JSON.parse(records[0][1]).status, 0);
    assert.doesNotMatch(JSON.stringify(records), /PRIVATE/);
  } finally { global.fetch = originalFetch; console.info = originalInfo; delete process.env.WELDOO_PERFORMANCE_DIAGNOSTICS; }
});
