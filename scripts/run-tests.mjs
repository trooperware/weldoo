// Runs every scripts/test-*.cjs plus the node:test suites in tests/.
// Entries in tests/known-failing.json are expected to fail until fixed.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

const known = JSON.parse(readFileSync('tests/known-failing.json', 'utf8')).known;
const scripts = readdirSync('scripts').filter((name) => /^test-.*\.cjs$/.test(name)).sort();
const run = (args) => spawnSync(process.execPath, ['--experimental-strip-types', ...args], { encoding: 'utf8', timeout: 180_000, env: { ...process.env, WELDOO_FEATURES_DEFAULT: 'off' } });
const failures = [], unexpectedPasses = [];
let passed = 0, expected = 0;

const suite = run(['--import', './tests/support/register-alias.mjs', '--test', 'tests/site-access.test.mjs']);
if (suite.status === 0) passed++; else failures.push(['tests/site-access.test.mjs', suite.stdout + suite.stderr]);

for (const name of scripts) {
  const result = run([`scripts/${name}`]);
  const ok = result.status === 0;
  if (known[name]) { if (ok) unexpectedPasses.push(name); else expected++; continue; }
  if (ok) passed++; else failures.push([name, result.stdout + result.stderr]);
}

for (const [name, output] of failures) console.error(`\nFAIL ${name}\n${output.split('\n').filter((l) => !/^\s+at /.test(l)).slice(-12).join('\n')}`);
for (const name of unexpectedPasses) console.error(`\nNOW PASSING ${name}: remove it from tests/known-failing.json`);
console.log(`\n${passed} passed, ${failures.length} failed, ${expected} known failing, ${unexpectedPasses.length} unexpectedly passing`);
process.exitCode = failures.length || unexpectedPasses.length ? 1 : 0;
