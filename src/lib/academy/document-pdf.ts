import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { DocumentLine } from './document-import';

export async function readPdf(bytes: Uint8Array): Promise<DocumentLine[]> {
  GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
  const task = getDocument({data: bytes, disableFontFace: true, useWasm: false});
  try {
    const pdf = await task.promise;
    const lines: {text: string; size: number}[] = [];
    let length = 0;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let previousY: number | undefined, previousEnd = 0;
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = item.transform[5], x = item.transform[4], size = Math.abs(item.height);
        if (item.str.trim()) {
          length += item.str.length;
          if (length > 1200000) throw new Error('Document too large');
          const line = lines.at(-1);
          if (line && previousY !== undefined && Math.abs(y - previousY) < Math.max(2, size * 0.25)) {
            line.text += (x - previousEnd > size * 0.14 && !line.text.endsWith(' ') ? ' ' : '') + item.str;
            line.size = Math.max(size, line.size);
          } else lines.push({text: item.str, size});
          previousY = y;
          previousEnd = x + item.width;
        } else if (item.str && previousY !== undefined) lines.at(-1)!.text += ' ';
        if (item.hasEOL) previousY = undefined;
      }
      page.cleanup();
    }
    const sizes = lines.map(l => l.size).sort((a,b) => a-b);
    const body = sizes[Math.floor((sizes.length - 1) / 2)] ?? 0;
    const largest = sizes.at(-1) ?? 0;
    return lines.map(({text, size}) => {
      const heading = text.length < 120 && size > body * 1.25;
      const capitals = text.length > 3 && text.length < 120 && /\p{Lu}/u.test(text) && text === text.toUpperCase();
      return {text, level: heading ? (size >= largest * 0.78 ? 1 : 2) : capitals ? 1 : 0};
    });
  } finally { await task.destroy(); }
}
