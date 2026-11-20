/* eslint-disable @typescript-eslint/no-require-imports -- Exercises real auth routes with isolated providers; no external logins, emails or password changes. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const { test } = require('node:test');
const ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
let startError = null, exchangeError = null, emailError = null, onboarded = true;
const signups = [];
const oauthCalls = [], resetEmails = [], passwordUpdates = [];
const client = {
  auth: {
    exchangeCodeForSession: async () => ({ error: exchangeError }),
    getUser: async () => ({ data: { user: { id: 'test-user' } }, error: null }),
    resetPasswordForEmail: async (...args) => { resetEmails.push(args); return { error: emailError }; },
    updateUser: async (data) => { passwordUpdates.push(data); return { error: null }; },
    signUp: async (params) => { signups.push(params); return {data:{user:{identities:[{}]}},error:null}; },
    signOut: async () => ({ error: null }),
  },
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { onboarding_completed: onboarded } }) }) }) }),
};
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => client };
  if (name === '@/lib/env') return { getPublicSupabaseEnv: () => ({ anonKey: 'public-test-key', url: 'https://supabase.test' }) };
  if (name === '@supabase/ssr') return { createServerClient: (_url, _key, options) => ({ auth: { signInWithOAuth: async (params) => {
    oauthCalls.push(params);
    options.cookies.setAll([{ name: 'test-pkce', value: 'test-verifier', options: { httpOnly: true, path: '/' } }]);
    return { data: { url: startError ? null : 'https://provider.test/authorize' }, error: startError };
  } } }) };
  if (name === 'next/navigation') return { redirect: (url) => { throw new Error('REDIRECT ' + url); } };
  return load.call(this, name, ...args);
};
process.env.NEXT_PUBLIC_APP_URL = 'https://weldoo.test';
const { NextRequest } = require('next/server');
const oauth = require(root + '/src/app/auth/oauth/route.ts').GET;
const callback = require(root + '/src/app/auth/callback/route.ts').GET;
const actions = require(root + '/src/server/actions/auth.ts');
const { getSafeRedirectPath } = require(root + '/src/lib/auth/redirects.ts');
const req = (path) => new NextRequest('https://weldoo.test' + path);
const location = (response) => new URL(response.headers.get('location'));
const form = (email) => { const f = new FormData(); f.set('email', email); return f; };

test('Google and LinkedIn preserve source, safe destination and PKCE cookie', async () => {
  for (const provider of ['google', 'linkedin_oidc']) {
    const response = await oauth(req('/auth/oauth?provider=' + provider + '&source=sign-up&redirectTo=%2Fjobs%3Fq%3Dtig'));
    assert.equal(location(response).origin, 'https://provider.test');
    assert.equal(oauthCalls.at(-1).provider, provider);
    const url = new URL(oauthCalls.at(-1).options.redirectTo);
    assert.equal(url.searchParams.get('source'), 'sign-up');
    assert.equal(url.searchParams.get('next'), '/jobs?q=tig');
    assert.equal(response.cookies.get('test-pkce').value, 'test-verifier');
  }
});

test('unsupported provider never reaches OAuth and returns to its originating page', async () => {
  const before = oauthCalls.length;
  const response = await oauth(req('/auth/oauth?provider=unknown&source=sign-up&redirectTo=%2Fjobs'));
  assert.equal(location(response).pathname, '/auth/sign-up');
  assert.equal(location(response).searchParams.get('redirectTo'), '/jobs');
  assert.equal(oauthCalls.length, before);
});

test('start and cancellation failures preserve source and destination', async () => {
  startError = { message: 'Provider unavailable' };
  let response = await oauth(req('/auth/oauth?provider=google&source=sign-up&redirectTo=%2Fjobs'));
  assert.equal(location(response).pathname, '/auth/sign-up');
  assert.equal(location(response).searchParams.get('error'), 'oauth_start');
  startError = null;
  for (const source of ['sign-up', 'sign-in']) {
    response = await callback(req('/auth/callback?error=access_denied&next=%2Fjobs&source=' + source));
    assert.equal(location(response).pathname, '/auth/' + source);
    assert.equal(location(response).searchParams.get('redirectTo'), '/jobs');
  }
});

test('a failed OAuth verifier is an error; legacy email confirmation keeps its separate return', async () => {
  exchangeError = { message: 'code verifier mismatch' };
  let response = await callback(req('/auth/callback?code=test&next=%2Fonboarding&source=sign-up'));
  assert.equal(location(response).pathname, '/auth/sign-up');
  assert.equal(location(response).searchParams.get('error'), 'oauth_callback');
  response = await callback(req('/auth/callback?code=test&next=%2Fonboarding'));
  assert.equal(location(response).searchParams.get('emailConfirmed'), '1');
  exchangeError = null;
});

test('callbacks retain existing-user, new-user, deep-link, recovery and LinkedIn import destinations', async () => {
  onboarded = true;
  assert.equal(location(await callback(req('/auth/callback?code=test&next=%2Fonboarding'))).pathname, '/');
  onboarded = false;
  assert.equal(location(await callback(req('/auth/callback?code=test&next=%2Fonboarding'))).pathname, '/onboarding');
  assert.equal(location(await callback(req('/auth/callback?code=test&next=%2Fjobs'))).pathname, '/jobs');
  assert.equal(location(await callback(req('/auth/callback?code=test&next=%2Fauth%2Freset-password'))).pathname, '/auth/reset-password');
  assert.equal(location(await callback(req('/auth/callback?error=denied&next=%2Fsettings%2Flinkedin-import'))).pathname, '/settings/linkedin-import');
});

test('return paths cannot become external or authentication-loop redirects', async () => {
  for (const unsafe of ['https://outside.test', '//outside.test', '/\\outside.test', '/\n/outside.test', '/auth/sign-in', '/auth/reset-password']) {
    assert.equal(getSafeRedirectPath(unsafe), '/');
    assert.equal(location(await callback(req('/auth/callback?error=denied&next=' + encodeURIComponent(unsafe)))).origin, 'https://weldoo.test');
  }
});

test('recovery validates before sending and normalizes email for its existing reset callback', async () => {
  const before = resetEmails.length;
  assert.equal((await actions.forgotPasswordAction({}, form('invalid'))).status, 'error');
  assert.equal(resetEmails.length, before);
  assert.equal((await actions.forgotPasswordAction({}, form(' MEMBER@EXAMPLE.COM '))).status, 'success');
  assert.equal(resetEmails.at(-1)[0], 'member@example.com');
  assert.equal(resetEmails.at(-1)[1].redirectTo, 'https://weldoo.test/auth/callback?next=/auth/reset-password');
  emailError = { message: 'email rate limit exceeded' };
  assert.match((await actions.forgotPasswordAction({}, form('member@example.com'))).message, /wait a few minutes/);
  emailError = null;
});

test('reset rejects mismatches and signs out after a mocked successful password update', async () => {
  const invalid = new FormData(); invalid.set('password', 'sample-password'); invalid.set('confirmPassword', 'different');
  assert.equal((await actions.resetPasswordAction({}, invalid)).status, 'error');
  assert.equal(passwordUpdates.length, 0);
  invalid.set('confirmPassword', 'sample-password');
  await assert.rejects(() => actions.resetPasswordAction({}, invalid), /REDIRECT \/auth\/sign-in\?passwordReset=1/);
  assert.equal(passwordUpdates.length, 1);
});

test('local callback and provider start retain the visitor host when Next normalizes its request URL', async () => {
  const callbackRequest = new NextRequest('http://localhost:3206/auth/callback?error=denied&next=%2Fjobs&source=sign-up', { headers: { host: '127.0.0.1:3206' } });
  assert.equal(location(await callback(callbackRequest)).origin, 'http://127.0.0.1:3206');
  const startRequest = new NextRequest('http://localhost:3206/auth/oauth?provider=google', { headers: { host: '127.0.0.1:3206' } });
  await oauth(startRequest);
  assert.equal(new URL(oauthCalls.at(-1).options.redirectTo).origin, 'http://127.0.0.1:3206');
});

test('registration accepts the V23 form without removed purposes and validates before calling the provider',async()=>{
 const data=new FormData();for(const [k,v] of Object.entries({firstName:'Ana',lastName:'Test',email:'ana@example.test',password:'test-password-only',confirmPassword:'test-password-only'}))data.set(k,v);
 assert.equal((await actions.signUpAction({},data)).status,'success');
 assert.equal(signups.at(-1).options.data.purposes,undefined);
 const count=signups.length;data.set('email','invalid');assert.equal((await actions.signUpAction({},data)).status,'error');assert.equal(signups.length,count);
});
