/* eslint-disable @typescript-eslint/no-require-imports -- Validates the production runbook against disposable PostgreSQL only. */
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const review = await require('./test-support/events-db.cjs').createEventsDb();
  const { db } = review;
  const apply = name => db.exec(fs.readFileSync('src/db/migrations/' + name, 'utf8'));
  try {
    await apply('0023_academy_management_access.sql');
    await apply('0026_event_agenda_speakers.sql');
    await require('./test-support/event-covers-db.cjs').addEventCovers(review);
    const inventory = fs.readFileSync('src/db/checks/v23-activation-inventory.sql', 'utf8');
    const before = await db.exec(inventory);
    const oldRows = before.flatMap(result => result.rows || []);
    assert.equal(oldRows.filter(row => row.signature).length, 8);
    assert.ok(oldRows.filter(row => row.signature).every(row => row.present === false));
    const files = fs.readdirSync('src/db/migrations').filter(name => name.slice(0, 4) >= '0036' && name.slice(0, 4) <= '0046').sort();
    assert.equal(files.length, 11);
    // Production grants anon EXECUTE by default to newly created functions.
    await db.exec('alter default privileges in schema public grant execute on functions to anon');
    for (const file of files) await apply(file);
    const beforeFix = await db.query("select has_function_privilege('anon','public.set_event_visibility(uuid,boolean)','execute') as allowed");
    assert.equal(beforeFix.rows[0].allowed, true, 'Reproduce the direct default grant missed by 0046');
    await apply('0047_event_visibility_execute_permissions.sql');
    const after = (await db.exec(inventory)).flatMap(result => result.rows || []);
    for (const row of after) for (const key of ['present', 'security_invoker', 'member_can_execute', 'guest_blocked', 'rls_enabled', 'relrowsecurity', 'passed']) {
      if (key in row) assert.equal(row[key], true, JSON.stringify(row));
    }
    for (const row of after.filter(row => 'conflicts' in row)) assert.equal(Number(row.conflicts), 0);
    assert.equal(after.filter(row => row.policyname).length, 3);
    for (const name of fs.readdirSync('src/db/checks').filter(name => /^004[3-6]_.*preflight.sql$/.test(name))) {
      for (const result of await db.exec(fs.readFileSync('src/db/checks/' + name, 'utf8'))) for (const row of result.rows || []) assert.equal(row.passed, true, JSON.stringify(row));
    }
    console.log('PASS 0036–0047 with production-style default anon EXECUTE grants; regression reproduces the 0046 permission gap and verifies 0047 fixes it; RPC grants, RLS, columns, speaker storage/trigger and four semantic postchecks. No remote writes.');
  } finally { await review.idle(); await db.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
