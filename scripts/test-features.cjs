/* eslint-disable @typescript-eslint/no-require-imports */
// A production build must show every feature with no configuration at all.
// In December 2026 a deployment lost 35 features because their variables were missing.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const file = path.join(root, 'src/lib/features.ts');
const compiled = new Module(file);
compiled._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, file);
const { FEATURES, featureEnabled } = compiled.exports;

for (const key of Object.keys(process.env)) if (key.startsWith('WELDOO_')) delete process.env[key];
const off = () => FEATURES.filter((name) => !featureEnabled(name));

process.env.NODE_ENV = 'production';
assert.ok(FEATURES.includes('MARKETPLACE_V23'));
assert.deepEqual(off(), [], 'production: every feature is on without configuration');

// Leftover variables from the old rollout must not hide anything.
process.env.WELDOO_MARKETPLACE_V23_ENABLED = 'false';
process.env.WELDOO_FEATURES_DEFAULT = 'off';
assert.deepEqual(off(), [], 'production ignores the old variables');

process.env.WELDOO_DISABLED_FEATURES = 'MARKETPLACE_V23, FEED_VIDEO_V23';
assert.deepEqual(off().sort(), ['FEED_VIDEO_V23', 'MARKETPLACE_V23'], 'the emergency switch turns off only what it lists');
delete process.env.WELDOO_DISABLED_FEATURES;

process.env.NODE_ENV = 'development';
delete process.env.WELDOO_FEATURES_DEFAULT;
assert.deepEqual(off(), ['MARKETPLACE_V23'], 'development: on by default, a local variable can turn one off');

// No screen may go back to reading a feature variable on its own.
const allowed = new Set(['WELDOO_DISABLED_FEATURES', 'WELDOO_FEATURES_DEFAULT', 'WELDOO_FREEMIUM_V29_ENABLED', 'WELDOO_PERFORMANCE_DIAGNOSTICS', 'WELDOO_TEST_ACCOUNT_TOOLS_ENABLED']);
for (const entry of fs.readdirSync(path.join(root, 'src'), { recursive: true })) {
  if (!/\.tsx?$/.test(entry)) continue;
  for (const [, name] of fs.readFileSync(path.join(root, 'src', entry), 'utf8').matchAll(/process\.env(?:\.|\[["'])(WELDOO_[A-Z0-9_]+)/g))
    assert.ok(allowed.has(name), `src/${entry} reads ${name}: add the feature to src/lib/features.ts instead`);
}
console.log(`PASS ${FEATURES.length} features on by default`);
