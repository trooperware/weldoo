/* eslint-disable @typescript-eslint/no-require-imports -- Isolated PostgreSQL tests of connection policies and the bounded mutual RPC. */
const fs = require('node:fs'), assert = require('node:assert/strict');
const { createReviewDb } = require('./test-support/profile-tabs-db.cjs');
(async () => {
  const { db, ids } = await createReviewDb();
  async function as(id, sql, values = []) {
    await db.exec('reset role');
    await db.query("select set_config('review.uid',$1,false)", [id ?? '']);
    await db.exec('set role ' + (id === null ? 'anon' : 'authenticated'));
    return (await db.query(sql, values)).rows;
  }
  async function rpc(id, targets, detail = null, page = 1) {
    return (await as(id, 'select public.network_mutual_connections_v21($1::uuid[],$2::uuid,$3::integer) as result', [targets, detail, page]))[0].result;
  }
  try {
    const preflight = fs.readFileSync('src/db/checks/n03-network-preflight.sql', 'utf8');
    assert.equal((await db.exec(preflight))[0].rows[0].present, false);
    await db.exec(fs.readFileSync('src/db/migrations/0019_network_mutual_connections.sql', 'utf8'));
    await db.exec(fs.readFileSync('src/db/migrations/0021_network_mutual_member_identity.sql', 'utf8'));
    const ready = await db.exec(preflight);
    assert.equal(ready[0].rows[0].present, true); assert.equal(ready[1].rows.length, 2); assert.equal(ready[2].rows[0].connections_rls_enabled, true);
    const metadata = (await db.query("select prosecdef,proconfig,has_function_privilege('anon',oid,'execute') as anon,has_function_privilege('authenticated',oid,'execute') as member from pg_proc where proname='network_mutual_connections_v21'")).rows[0];
    assert.equal(metadata.prosecdef, true); assert.ok(metadata.proconfig.includes('search_path=""')); assert.equal(metadata.anon, false); assert.equal(metadata.member, true);
    let result = await rpc(ids.professional, [ids.company, ids.connected, ids.inactive, ids.professional, ids.other], ids.connected);
    assert.deepEqual(result.counts.map(c => [c.profileId,c.count]), [[ids.company,1],[ids.connected,2],[ids.other,0]]);
    assert.deepEqual(new Set(result.members.map(m => m.href)), new Set(['/companies/'+ids.companyEntity,'/training-providers/'+ids.providerEntity]));
    assert.ok(result.members.every(m => Object.keys(m).sort().join(',') === 'avatarUrl,headline,href,name,profileId'));
    // Direct table reads still cannot inspect edges between two other accounts.
    const hidden = await as(ids.professional, 'select id from public.connections where requester_profile_id=$1 and recipient_profile_id=$2', [ids.company,ids.connected]);
    assert.equal(hidden.length,0);
    assert.equal((await rpc(ids.other,[ids.professional],ids.professional)).members.length,0);
    assert.equal((await rpc(ids.company,[ids.professional],ids.professional)).counts[0].count,1);
    await assert.rejects(rpc(null,[ids.professional]), /permission denied/);
    await assert.rejects(rpc('',[ids.professional]), /active member/);
    await assert.rejects(rpc(ids.inactive,[ids.professional]), /active member/);
    await assert.rejects(rpc(ids.professional,Array(51).fill(ids.company)), /Invalid/);
    await assert.rejects(rpc(ids.professional,[ids.company],ids.other), /Invalid/);
    await assert.rejects(rpc(ids.professional,[ids.company],ids.company,0), /Invalid/);
    await assert.rejects(rpc(ids.professional,[null]), /Invalid/);
    await db.exec('reset role');
    await db.query("update public.profiles set onboarding_completed=false where id=$1",[ids.other]);
    await assert.rejects(rpc(ids.other,[ids.professional]), /active member/);
    await db.exec('reset role');
    await db.query("update public.profiles set onboarding_completed=true where id=$1",[ids.other]);
    // Pagination crosses twenty common members, ordered by name/id, with no repeated members.
    for (let i=100;i<124;i++) {
      const id='99000000-0000-4000-8000-'+String(i).padStart(12,'0');
      await db.query('insert into auth.users values($1)',[id]);
      await db.query("insert into public.profiles(id,profile_type,status,display_name,onboarding_completed)values($1,'professional','active',$2,true)",[id,'Common '+i]);
      await db.query("insert into public.connections(requester_profile_id,recipient_profile_id,status)values($1,$2,'accepted'),($3,$2,'accepted')",[ids.professional,id,ids.company]);
    }
    const first=await rpc(ids.professional,[ids.company],ids.company,1),second=await rpc(ids.professional,[ids.company],ids.company,2);
    assert.equal(first.counts[0].count,25); assert.equal(first.members.length,20); assert.equal(second.members.length,5);
    assert.equal(new Set([...first.members,...second.members].map(m=>m.profileId)).size,25);
    assert.equal((await rpc(ids.professional,[ids.company],ids.company,3)).members.length,0);
    // Remove one accepted edge: the intersection changes without a stale stored count.
    await db.exec('reset role');
    await db.query('delete from public.connections where requester_profile_id=$1 and recipient_profile_id=$2',[ids.company,ids.connected]);
    assert.equal((await rpc(ids.professional,[ids.company])).counts[0].count,24);
    // Existing participant policies and trigger remain in effect for transitions.
    await assert.rejects(as(ids.professional,"update public.connections set status='accepted' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.pending]));
    await assert.rejects(as(ids.pending,"update public.connections set requester_profile_id=$3,status='accepted' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.pending,ids.other]));
    assert.equal((await as(ids.other,"update public.connections set status='accepted' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.pending])).length,0);
    assert.equal((await as(ids.pending,"update public.connections set status='accepted' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.pending])).length,1);
    assert.equal((await as(ids.pending,"update public.connections set status='cancelled' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.pending])).length,0);
    assert.equal((await as(ids.professional,"update public.connections set status='cancelled' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.pending])).length,0);
    await assert.rejects(as(ids.professional,"insert into public.connections(requester_profile_id,recipient_profile_id)values($1,$1)",[ids.professional]));
    await assert.rejects(as(ids.professional,"insert into public.connections(requester_profile_id,recipient_profile_id)values($1,$2)",[ids.professional,ids.company]));
    // Cancel and reject close a pending pair; it can be requested again.
    await assert.rejects(as(ids.other,"insert into public.connections(requester_profile_id,recipient_profile_id)values($1,$2)",[ids.professional,ids.other]));
    await as(ids.professional,"insert into public.connections(requester_profile_id,recipient_profile_id)values($1,$2)",[ids.professional,ids.other]);
    assert.equal((await as(ids.professional,"update public.connections set status='cancelled' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.professional,ids.other])).length,1);
    await as(ids.other,"insert into public.connections(requester_profile_id,recipient_profile_id)values($1,$2)",[ids.other,ids.professional]);
    assert.equal((await as(ids.professional,"update public.connections set status='rejected' where requester_profile_id=$1 and recipient_profile_id=$2 returning id",[ids.other,ids.professional])).length,1);
    console.log('PASS temporary PostgreSQL: caller identity, restricted grants/search path, hidden graph, accepted/active mutuals, entity URLs, 25-member pagination, live recount, participant transitions and duplicate/self rejection');
  } finally { await db.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
