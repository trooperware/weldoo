// Resolves the "@/..." tsconfig alias (and extensionless TS imports) for
// node:test runs, and loads JSON modules imported without an import attribute.
import { statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = new URL('../../src/', import.meta.url);
const candidates = (base) => [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`];

export async function resolve(specifier, context, next) {
  if (specifier.startsWith('@/')) {
    const base = fileURLToPath(new URL(specifier.slice(2), src));
    const file = candidates(base).find((path) => statSync(path, { throwIfNoEntry: false })?.isFile());
    if (file) return next(pathToFileURL(file).href, context);
  }
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (url.endsWith('.json')) return next(url, { ...context, importAttributes: { ...context.importAttributes, type: 'json' } });
  return next(url, context);
}
