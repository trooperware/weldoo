import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
// Run from app/. Verify generated consumers as well as token isolation.
const file = 'src/app/globals.css';
const classes = 'bg-torch-indigo text-torch-body rounded-torch-md rounded-md p-torch-14 h-torch-touch z-torch-modal duration-torch-fast torch-mobile:hidden torch-tablet:flex torch-desktop:grid';
const input = await fs.readFile(file, 'utf8');
const result = await postcss([tailwind()]).process(input + '\n@source inline("' + classes + '");', { from: file });
for (const declaration of [
  'background-color: var(--torch-indigo)', 'font-size: var(--torch-fs-body)',
  'line-height: var(--tw-leading, var(--torch-lh-body))', 'border-radius: var(--torch-radius-md)',
  'padding: var(--torch-space-14)', 'height: var(--torch-h-touch)',
  'z-index: var(--torch-z-modal)', 'transition-duration: var(--torch-dur-fast)',
  'width <= 760px', '760px < width <= 960px', 'width >= 961px',
]) assert.ok(result.css.includes(declaration), `Missing compiled declaration: ${declaration}`);
const tokens = await fs.readFile('src/styles/torch-tokens.css', 'utf8');
const original = await fs.readFile('../prototype/weldoo-codex-handoff/torch/tokens.css', 'utf8');
assert.ok(tokens.endsWith(original.replace(/--([a-z][a-z0-9-]*)/g, '--torch-$1')), 'Export must match client tokens after namespacing');
assert.ok(tokens.includes('--torch-radius-md: 12px;'));
assert.ok(!/^\s*--radius-md:/m.test(tokens), 'Torch must not override Tailwind radius-md');
assert.ok(!/--([\w-]+):\s*var\(--\1\)/.test(result.css), 'Self-referencing CSS variable');
assert.ok(result.css.includes('prefers-reduced-motion: reduce'));
console.log('PASS: colors, type, spacing, touch height, radius isolation, layers, motion and 760/960/961 boundaries.');
