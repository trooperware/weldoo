/* eslint-disable @typescript-eslint/no-require-imports -- Checks server counts and rendered badges with isolated clients; never writes notifications or messages. */
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), { test } = require('node:test'), ts = require('typescript');
const root = process.cwd(), resolve = Module._resolveFilename, load = Module._load;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? root + '/src/' + name.slice(2) : name, ...args); };
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, filename);
let signedIn = true, fail = false;
const client = { auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'current-viewer' } : null } }) } };
const notificationData = { items: [], unreadCount: 12 };
Module._load = function (name, ...args) {
  if (name === '@/lib/supabase/server') return { createSupabaseServerClient: async () => client };
  if (name === '@/lib/supabase/browser') return { createSupabaseBrowserClient: () => { throw new Error('Unexpected browser connection in server render'); } };
  if (name === '@/lib/messages/queries') return { getUnreadMessageCount: async (_client, id) => { assert.equal(id, 'current-viewer'); if (fail) throw new Error('Controlled failure'); return 5; } };
  if (name === '@/lib/contact/queries') return { getUnreadContactRequestCount: async (_client, id) => { assert.equal(id, 'current-viewer'); return 2; } };
  if (name === '@/lib/notifications/queries') return { getNotificationDropdownData: async (_client, id) => { assert.equal(id, 'current-viewer'); if (fail) throw new Error('Controlled failure'); return notificationData; }, formatNotificationTime: () => 'now' };
  return load.call(this, name, ...args);
};
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
const MessagesNavLink = require(root + '/src/components/app/messages-nav-link.tsx').MessagesNavLink;
const NotificationsPopover = require(root + '/src/components/app/notifications-popover.tsx').NotificationsPopover;
const messageCount = require(root + '/src/app/api/messages/unread-count/route.ts').GET;
const notificationCount = require(root + '/src/app/api/notifications/route.ts').GET;

test('message indicator uses unread inbox messages plus pending message requests for the authenticated viewer', async () => {
  const response = await messageCount();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).count, 7);
});

test('notification count uses the same authenticated viewer', async () => {
  const response = await notificationCount();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.unreadCount, 12);
});

test('anonymous viewers receive no counts', async () => {
  signedIn = false;
  assert.equal((await messageCount()).status, 401);
  assert.equal((await notificationCount()).status, 401);
  signedIn = true;
});

test('API errors are not returned as successful zero counts', async () => {
  fail = true;
  assert.equal((await messageCount()).status, 400);
  assert.equal((await notificationCount()).status, 400);
  fail = false;
});

test('zero messages hide the badge, positive values expose exact accessible counts', () => {
  let html = renderToStaticMarkup(React.createElement(MessagesNavLink, { initialUnreadCount: 0 }));
  assert.match(html, /aria-label="Messages"/);
  assert.doesNotMatch(html, /weldoo-header-badge/);
  html = renderToStaticMarkup(React.createElement(MessagesNavLink, { initialUnreadCount: 3 }));
  assert.match(html, /aria-label="Messages, 3 unread"/);
  assert.match(html, />3<\/span>/);
  html = renderToStaticMarkup(React.createElement(MessagesNavLink, { initialUnreadCount: 120 }));
  assert.match(html, /Messages, 120 unread/);
  assert.match(html, />99\+<\/span>/);
});

test('notifications hide zero badges and retain full accessible counts when visually capped', () => {
  let html = renderToStaticMarkup(React.createElement(NotificationsPopover, { initialData: { items: [], unreadCount: 0 } }));
  assert.doesNotMatch(html, /weldoo-header-badge/);
  html = renderToStaticMarkup(React.createElement(NotificationsPopover, { initialData: notificationData }));
  assert.match(html, /Notifications, 12 unread/);
  assert.match(html, />9\+<\/span>/);
});

test('unavailable counts are not displayed as successful zero/empty results', () => {
  let html = renderToStaticMarkup(React.createElement(MessagesNavLink, { initialUnreadCount: 0, initialCountKnown: false }));
  assert.match(html, /Messages, unread count unavailable/);
  assert.doesNotMatch(html, /weldoo-header-badge/);
  html = renderToStaticMarkup(React.createElement(NotificationsPopover, { initialData: { items: [], unreadCount: 0, unavailable: true } }));
  assert.match(html, /Notifications, unread count unavailable/);
  assert.match(html, /Notifications are temporarily unavailable/);
});

test('the real message-count query propagates RPC and fallback read failures', async () => {
  const { getUnreadMessageCount } = require(root + '/src/lib/messages/queries.ts');
  await assert.rejects(() => getUnreadMessageCount({ rpc: async () => ({ error: { code: '42501', message: 'Not permitted' } }) }, 'current-viewer'), /Not permitted/);
  const participantsFailure = { rpc: async () => ({ error: { code: 'PGRST202', message: 'missing RPC' } }), from: () => ({ select: () => ({ eq: async () => ({ error: { message: 'Participants unavailable' } }) }) }) };
  await assert.rejects(() => getUnreadMessageCount(participantsFailure, 'current-viewer'), /Participants unavailable/);
});
