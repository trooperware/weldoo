import init, { WasmDocument } from 'office-oxide-wasm/web';
import type { DocumentLine } from './document-import';

type WordElement = { type: string; level?: number; content?: {text?: string}[] };
type WordSection = { elements: WordElement[] };

export async function readLegacyDoc(bytes: Uint8Array): Promise<DocumentLine[]> {
  await init();
  const document = new WasmDocument(bytes, 'doc');
  try {
    const sections = document.toIr().sections as WordSection[];
    const headings = new Map<string, number>();
    for (const section of sections) for (const el of section.elements) {
      if (el.type === 'heading') headings.set((el.content ?? []).map(run => run.text ?? '').join('').trim(), el.level ?? 1);
    }
    return document.plainText().split(/[\r\n]+/).map(text => ({text, level: headings.get(text.trim())}));
  } finally { document.free(); }
}
