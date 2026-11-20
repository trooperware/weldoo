/* eslint-disable @typescript-eslint/no-require-imports -- Renders the real shell for controlled account roles without creating accounts or writing data. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, filename);
require.extensions['.css'] = (module) => { module.exports = {}; };
let notificationFailure = false;
Module._load = function (name, ...args) {
  if (name === 'next/navigation') return { usePathname: () => '/' };
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => ({}) };
  if (name === '@/lib/supabase/browser') return { createSupabaseBrowserClient: () => { throw new Error('Unexpected live connection'); } };
  if (name === '@/lib/auth/session') return { get getAppShellIdentity(){return this.getAppShellAuth},getAppShellAuth: async () => { throw new Error('Unexpected identity lookup'); } };
  if (name === '@/lib/notifications/queries') return { getNotificationDropdownData: async () => { if(notificationFailure)throw new Error('Controlled unavailable notifications');return { items: [], unreadCount: 0 }; }, formatNotificationTime: () => 'now' };
  if (name === '@/server/actions/auth') return { signOutAction: async () => {} };
  return load.call(this, name, ...args);
};
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const { AppShell } = require(root + '/src/components/app/app-shell.tsx');
const base = { profileId: 'viewer', displayName: 'Test Member', headline: 'Actual headline', onboardingCompleted: true, unreadMessageCount: 0 };
const render = async (auth) => renderToStaticMarkup(await AppShell({ auth, children: React.createElement('main', null, 'Test content') }));

for (const [role, target] of [['professional','/professionals/viewer'],['company','/companies/company-id'],['training_provider','/training-providers/school-id']]) {
  test(role + ' uses its own public profile and the same permitted shell actions', async () => {
    const html = await render({ ...base, profileType: role, publicProfileHref: target });
    assert.ok((html.match(/<a[^>]*>/g) ?? []).some((tag) => tag.includes('href="' + target + '"') && tag.includes('role="menuitem"')), 'Role must use its own public profile menu target');
    assert.match(html, /Actual headline/);
    assert.match(html, />My profile<\/a>/);
    assert.match(html, />Settings<\/a>/);
    assert.match(html, /Log out/);
    assert.doesNotMatch(html, /My Activity/);
    assert.match(html, /aria-label="Mobile navigation"/);
    for (const path of ['/network','/events','/jobs','/academy']) assert.ok(html.includes('href="'+path+'"'));
  });
}

test('visitor keeps sign-in access without authenticated menus or bottom navigation', async () => {
  const html = await render(undefined);
  assert.match(html, /href="\/auth\/sign-in"/);
  assert.doesNotMatch(html, /aria-label="My profile menu"/);
  assert.doesNotMatch(html, /aria-label="Mobile navigation"/);
});

test('unavailable counts leave the shell usable without a false empty notification list', async () => {
  notificationFailure = true;
  const html = await render({ ...base, profileType: 'professional', publicProfileHref: '/professionals/viewer', unreadMessageCountUnavailable: true });
  assert.match(html, /Messages, unread count unavailable/);
  assert.match(html, /Notifications, unread count unavailable/);
  assert.match(html, /Notifications are temporarily unavailable/);
  assert.match(html, /Test content/);
  notificationFailure = false;
});
