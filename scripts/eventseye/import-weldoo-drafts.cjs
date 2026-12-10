/* eslint-disable @typescript-eslint/no-require-imports -- Standalone local PostgreSQL rehearsal. */
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { createEventsDb } = require('../test-support/events-db.cjs');
const { addEventCovers } = require('../test-support/event-covers-db.cjs');

const appRoot = path.resolve(__dirname, '../..');

async function migrate(db, name) {
  const file = path.join(appRoot, 'src/db/migrations', `${name}.sql`);
  await db.exec(await readFile(file, 'utf8'));
}

async function prepareLocalSchema(review) {
  const { db } = review;
  await db.exec('create role service_role bypassrls');
  await migrate(db, '0023_academy_management_access');
  await addEventCovers(review);
  for (const migration of [
    '0025_event_audience_expectations', '0026_event_agenda_speakers',
    '0027_event_address', '0028_event_platform', '0034_academy_discovery',
    '0044_event_agenda_details_v23', '0045_event_speaker_photos_v23',
    '0046_event_visibility_v23', '0059_academy_course_program',
    '0060_academy_curriculum', '0062_academy_course_assets',
    '0063_academy_lesson_images', '0064_academy_course_authoring',
    '0065_academy_course_visibility',
  ]) await migrate(db, migration);
  // The provenance index belongs to the local rehearsal and never alters the application schema.
  await db.exec(`create schema local_import;
    create table local_import.origins (
      source_key text primary key,
      source_url text not null,
      event_id uuid unique not null references public.course_events(id),
      original jsonb not null
    );`);
}

function checkPacket(packet) {
  assert.equal(packet.version, 1, 'Unsupported draft packet version');
  assert.ok(Array.isArray(packet.events) && packet.events.length > 0, 'Empty import');
  const keys = new Set();
  const ids = new Set();
  for (const event of packet.events) {
    assert.equal(event.type, 'sector_event');
    assert.equal(event.status, 'draft');
    assert.equal(event.date_precision, 'day');
    assert.match(event.source_key, /^eventseye:\d+:\d{4}$/);
    assert.match(event.id, /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i);
    assert.ok(!keys.has(event.source_key) && !ids.has(event.id), 'Duplicate edition or event ID in packet');
    keys.add(event.source_key);
    ids.add(event.id);
    for (const day of [event.start_date, event.end_date_inclusive]) {
      assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10), day);
    }
    assert.ok(event.end_date_inclusive >= event.start_date);
    assert.match(event.event_country, /^[A-Z]{2}$/);
    assert.ok(event.description.trim().length >= 20);
    for (const url of [event.source_url, event.external_registration_url].filter(Boolean)) {
      assert.ok(['http:', 'https:'].includes(new URL(url).protocol));
    }
  }
}

async function importDrafts(db, packet, owner) {
  checkPacket(packet);
  return db.transaction(async (tx) => {
    let inserted = 0;
    // Keep the duplicate check and insert in one snapshot, including concurrent hand-entered fairs.
    await tx.exec('lock table local_import.origins, public.course_events in share row exclusive mode');
    const permission = await tx.query(`select auth.uid() = $1::uuid
      and public.can_manage_academy($2::uuid) as allowed`, [owner.profileId, owner.providerId]);
    assert.equal(permission.rows[0].allowed, true, 'An active School owner must authorize the import');
    for (const event of packet.events) {
      const existing = await tx.query(`select event_id, original = $2::jsonb as same
        from local_import.origins where source_key = $1`, [event.source_key, JSON.stringify(event)]);
      if (existing.rows.length) {
        const origin = existing.rows[0];
        assert.ok(origin.event_id === event.id && origin.same, `Source edition changed: ${event.source_key}`);
        continue;
      }
      const duplicate = await tx.query(`select id from public.course_events
        where type = 'sector_event' and lower(btrim(title)) = lower(btrim($1))
          and event_country = $2 and lower(btrim(event_city)) = lower(btrim($3))
          and (starts_at is null or extract(year from starts_at at time zone 'UTC') = $4::int)
        limit 1`, [event.title, event.event_country, event.event_city, event.start_date.slice(0,4)]);
      assert.equal(duplicate.rows.length, 0, `Review existing local fair before importing ${event.title}`);
      await tx.exec('set local role authenticated');
      // The Events calendar reads civil days in UTC. These boundaries represent complete fair days.
      await tx.query(`insert into public.course_events
          (id, training_provider_id, created_by_profile_id, type, status, title, description,
           event_city, event_country, location, external_registration_url, starts_at, ends_at, published_at)
        values ($1,$2,$3,'sector_event','draft',$4,$5,$6,$7,$8,$9,
          $10::date::timestamp at time zone 'UTC', ($11::date + 1)::timestamp at time zone 'UTC', null)`,
        [event.id, owner.providerId, owner.profileId, event.title, event.description, event.event_city,
          event.event_country, event.location, event.external_registration_url, event.start_date, event.end_date_inclusive]);
      await tx.exec('reset role');
      await tx.query('insert into local_import.origins (source_key, source_url, event_id, original) values ($1,$2,$3,$4::jsonb)',
        [event.source_key, event.source_url, event.id, JSON.stringify(event)]);
      inserted++;
    }
    return {inserted, existing: packet.events.length - inserted};
  });
}

async function rehearse(packet) {
  const review = await createEventsDb();
  const { db, ids } = review;
  const owner = {profileId: ids.training_provider, providerId: ids.providerEntity};
  try {
    await prepareLocalSchema(review);
    // Only the disposable auth fixture uses this setting. The importer itself checks auth.uid().
    await db.query("select set_config('review.uid', $1, false)", [owner.profileId]);
    // Force a real occupied ID as the second row: neither the first row nor its ledger entry may survive.
    if (packet.events.length > 1) {
      const collision = {version: 1, events: [packet.events[0], {...packet.events[1], id: ids.event}]};
      await assert.rejects(importDrafts(db, collision, owner), error => error.code === '23505');
      assert.equal((await db.query('select 1 from local_import.origins')).rows.length, 0);
      assert.equal((await db.query('select 1 from public.course_events where id=$1', [packet.events[0].id])).rows.length, 0);
    }
    const first = await importDrafts(db, packet, owner);
    const second = await importDrafts(db, packet, owner);
    assert.equal(first.inserted, packet.events.length);
    assert.equal(second.existing, packet.events.length);
    const eventIds = packet.events.map(event => event.id);
    const loaded = await review.as(owner.profileId, `select id, type, status, published_at,
      training_provider_id, created_by_profile_id, title, description, event_city, event_country,
      location, external_registration_url, to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') as starts,
      to_char((ends_at at time zone 'UTC') - interval '1 day', 'YYYY-MM-DD HH24:MI:SS') as inclusive_end
      from public.course_events where id = any($1::uuid[])`, [eventIds]);
    const savedById = new Map(loaded.rows.map(row => [row.id, row]));
    for (const event of packet.events) {
      const saved = savedById.get(event.id);
      assert.ok(saved, `Missing ${event.source_key}`);
      for (const key of ['type', 'status', 'title', 'description', 'event_city', 'event_country', 'location', 'external_registration_url']) {
        assert.equal(saved[key], event[key], `Field mismatch for ${event.source_key}: ${key}`);
      }
      assert.equal(saved.training_provider_id, owner.providerId);
      assert.equal(saved.created_by_profile_id, owner.profileId);
      assert.equal(saved.published_at, null);
      assert.equal(saved.starts, `${event.start_date} 00:00:00`);
      assert.equal(saved.inclusive_end, `${event.end_date_inclusive} 00:00:00`);
    }
    for (const actor of [null, ids.professional]) {
      const visible = await review.as(actor, 'select id from public.course_events where id = any($1::uuid[])', [eventIds]);
      assert.equal(visible.rows.length, 0);
    }
    return {environment: 'disposable-local-pglite', first, second, fieldsVerified: savedById.size,
      visibleToVisitors: 0, visibleToOtherMembers: 0, owner: 'local school test fixture'};
  } finally {
    await db.close();
  }
}

module.exports = { importDrafts };

if (require.main === module) {
  (async () => {
    if (process.argv.length !== 3) throw new Error('Provide the path to the Weldoo draft packet');
    const packet = JSON.parse(await readFile(path.resolve(process.argv[2]), 'utf8'));
    process.chdir(appRoot); // Existing database fixtures resolve the bundled migrations from app/.
    console.log(JSON.stringify(await rehearse(packet), null, 2));
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}
