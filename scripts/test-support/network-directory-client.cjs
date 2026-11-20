// Controlled Supabase-shaped reads; no SQL or RLS emulation.
const id = (number) => '11000000-0000-4000-8000-' + String(number).padStart(12, '0');
const owner = id(1);
const stamp = '2026-10-17T09:00:00Z';
const profiles = Array.from({ length: 31 }, (_, index) => ({ id: id(index + 1), profile_type: 'professional', status: 'active', onboarding_completed: true, display_name: 'Professional ' + (index + 1), headline: 'Welding engineer', location: 'Barcelona', avatar_url: null, cover_url: index === 29 ? '/professional-cover.jpg' : null, created_at: stamp }));
const organisations = (type) => [1, 2].map((index) => ({ id: `${type === 'company' ? '22' : '33'}000000-0000-4000-8000-${String(index).padStart(12, '0')}`, owner_profile_id: id(index + (type === 'company' ? 101 : 201)), name: type + ' ' + index, sector: 'Fabrication', company_size: '11–50 employees', training_types: ['TIG training'], location: 'Girona', logo_url: '/logo.jpg', cover_url: '/organisation-cover.jpg', created_at: stamp }));
const tables = {
  profiles,
  professional_profiles: profiles.map((profile, index) => ({ profile_id: profile.id, availability: 'open_to_opportunities', welding_processes: [index < 24 ? 'MIG/MAG' : 'TIG'], materials: ['Stainless steel'], years_experience: 7 })),
  companies: organisations('company'), training_providers: organisations('school'),
  connections: [
    { id: id(901), requester_profile_id: owner, recipient_profile_id: id(30), status: 'accepted', created_at: stamp },
    { id: id(902), requester_profile_id: owner, recipient_profile_id: id(29), status: 'pending', created_at: stamp },
    { id: id(903), requester_profile_id: id(28), recipient_profile_id: owner, status: 'pending', created_at: stamp },
  ],
};
let fail = null;
const reads = [];
function split(value) {
  let depth = 0, start = 0, quoted = false; const parts = [];
  for (let i = 0; i < value.length; i++) { if (value[i] === '\\') { i++; continue; } if (value[i] === '"') quoted = !quoted; if (quoted) continue; if (value[i] === '(') depth++; if (value[i] === ')') depth--; if (value[i] === ',' && depth === 0) { parts.push(value.slice(start, i)); start = i + 1; } }
  parts.push(value.slice(start)); return parts;
}
function matches(row, term) {
  if (term.startsWith('and(')) return split(term.slice(4, -1)).every((part) => matches(row, part));
  const [, field, operator, value] = term.match(/^(\w+)\.(eq|in|ilike)\.(.*)$/) ?? [];
  if (!field) throw Error('Unsupported fixture expression: ' + term);
  if (operator === 'eq') return row[field] === value;
  if (operator === 'in') return value.slice(1, -1).split(',').includes(row[field]);
  const pattern = value.startsWith('"') ? JSON.parse(value) : value;
  return String(row[field] ?? '').toLowerCase().includes(pattern.replace(/^%|%$/g, '').replace(/\\(.)/g, '$1').toLowerCase());
}
function client() {
  return { from(table) {
    const checks = [], orders = []; let limit = Infinity, offset = 0, pendingOnly = false;
    const query = {
      select(columns) { reads.push({ table, columns }); return query; },
      eq(field, value) { if (field === 'status' && value === 'pending') pendingOnly = true; checks.push((row) => row[field] === value); return query; },
      neq(field, value) { checks.push((row) => row[field] !== value); return query; },
      in(field, values) { checks.push((row) => values.includes(row[field])); return query; },
      overlaps(field, values) { checks.push((row)=>values.some(value=>row[field]?.includes(value)));return query; },
      contains(field, values) { checks.push((row) => values.every((value) => row[field]?.includes(value))); return query; },
      ilike(field, value) { checks.push((row) => matches(row, `${field}.ilike.${value}`)); return query; },
      gte(field, value) { checks.push((row) => row[field] >= value); return query; },
      lte(field, value) { checks.push((row) => row[field] <= value); return query; },
      or(value) { checks.push((row) => split(value).some((term) => matches(row, term))); return query; },
      order(field, { ascending }) { orders.push([field, ascending]); return query; },
      limit(value) { limit = value; return query; },
      range(from, to) { offset = from; limit = to-from+1; return query; },
      then(resolve, reject) {
        try {
          if (fail === table || fail === 'invitations' && table === 'connections' && pendingOnly) return Promise.resolve({ data: null, error: { message: 'Controlled read failure' }, count: 0 }).then(resolve, reject);
          const rows = tables[table].filter((row) => checks.every((check) => check(row))).sort((a, b) => {
            for (const [field, ascending] of orders) { const comparison = String(a[field]).localeCompare(String(b[field])); if (comparison) return ascending ? comparison : -comparison; } return 0;
          });
          return Promise.resolve({ data: rows.slice(offset, offset + limit), error: null, count: rows.length }).then(resolve, reject);
        } catch (error) { return Promise.reject(error).then(resolve, reject); }
      },
    }; return query;
  } };
}

module.exports = { id, owner, stamp, tables, client, reads, setFailure: (value) => { fail=value; } };
