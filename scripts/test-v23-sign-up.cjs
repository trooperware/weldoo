/* eslint-disable @typescript-eslint/no-require-imports -- Runs the real sign-up action against a local mock; never creates accounts or sends email. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const { test } = require('node:test');
const ts = require('typescript');
const root = process.cwd();
const resolve = Module._resolveFilename;
const load = Module._load;
const requests = [];
Module._resolveFilename = function (name, ...args) {
  return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args);
};
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return {
    createSupabaseServerClient: async () => ({ auth: { signUp: async (request) => {
      requests.push(request);
      return { data: { user: { identities: [{}] } }, error: null };
    } } }),
  };
  if (name === 'next/navigation') return { redirect: () => { throw new Error('Unexpected redirect'); } };
  if (name === '@/lib/auth/redirects') return { getAuthCallbackUrl: (path) => 'https://weldoo.test' + path };
  return load.call(this, name, ...args);
};
const { signUpAction } = require(root + '/src/server/actions/auth.ts');
const { signUpSchema } = require(root + '/src/lib/validators/auth.ts');
const valid = { firstName: ' Ana ', lastName: ' López ', email: ' ANA@EXAMPLE.COM ', password: 'sample-only-password', confirmPassword: 'sample-only-password', purposes: '' };
const form = (values) => {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
};

test('selected interests and normalized identity reach account metadata without losing selections', async () => {
  const before = requests.length;
  const result = await signUpAction({}, form({ ...valid, purposes: 'Find a job,Events,Mentorship' }));
  assert.equal(result.status, 'success');
  assert.equal(requests.length, before + 1);
  const request = requests.at(-1);
  assert.equal(request.email, 'ana@example.com');
  assert.deepEqual(request.options.data, { first_name: 'Ana', last_name: 'López', full_name: 'Ana López', purposes: 'Find a job,Events,Mentorship' });
  assert.equal(request.options.emailRedirectTo, 'https://weldoo.test/auth/callback?next=/onboarding');
});

test('no interests and optional names remain valid, as in the prototype', async () => {
  const result = await signUpAction({}, form({ ...valid, firstName: '', lastName: '', purposes: '' }));
  assert.equal(result.status, 'success');
  assert.equal(requests.at(-1).options.data.purposes, '');
  assert.equal(requests.at(-1).options.data.full_name, undefined);
});

test('invalid fields prevent all account-provider calls', async () => {
  const before = requests.length;
  const result = await signUpAction({}, form({ ...valid, email: 'invalid', password: 'short', confirmPassword: 'short' }));
  assert.equal(result.status, 'error');
  assert.ok(result.errors.email);
  assert.ok(result.errors.password);
  assert.equal(requests.length, before);
});

test('registration password boundaries and hidden confirmation remain enforced', () => {
  for (const length of [8, 72]) {
    const password = 'x'.repeat(length);
    assert.equal(signUpSchema.safeParse({ ...valid, password, confirmPassword: password }).success, true);
  }
  for (const length of [0, 7, 73]) {
    const password = 'x'.repeat(length);
    assert.equal(signUpSchema.safeParse({ ...valid, password, confirmPassword: password }).success, false);
  }
  assert.equal(signUpSchema.safeParse({ ...valid, confirmPassword: 'different' }).success, false);
  assert.equal(signUpSchema.safeParse({ ...valid, firstName: 'x'.repeat(81) }).success, false);
});
