import { unzipSync, strFromU8 } from 'fflate';
import type { DocumentLine } from './document-import';

export function readDocx(bytes: Uint8Array): DocumentLine[] {
  const files = unzipSync(bytes, {filter: entry => {
    if (!['word/document.xml', 'word/styles.xml'].includes(entry.name)) return false;
    if (entry.originalSize > 20 * 1024 * 1024) throw new Error('Document too large');
    return true;
  }});
  function xml(name: string) {
    const data = files['word/' + name + '.xml'];
    if (!data) throw new Error('Missing document data');
    const doc = new DOMParser().parseFromString(strFromU8(data), 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Invalid document');
    return doc;
  }
  const doc = xml('document');
  const ns = doc.documentElement.namespaceURI!;
  const descendants = (node: Document | Element, tag: string) => Array.from(node.getElementsByTagNameNS(ns, tag));
  const attr = (node: Element, key: string) => node.getAttributeNS(ns, key) ?? '';
  const styles = new Map<string, number>();
  if (files['word/styles.xml']) for (const style of descendants(xml('styles'), 'style')) {
    const outline = descendants(style, 'outlineLvl')[0], name = descendants(style, 'name')[0];
    const named = name && /^heading\s*(\d)$/i.exec(attr(name, 'val'));
    if (outline || named) styles.set(attr(style, 'styleId'), outline ? Number(attr(outline, 'val')) + 1 : Number(named![1]));
  }
  return descendants(doc, 'p').map(p => {
    const style = descendants(p, 'pStyle')[0], outline = descendants(p, 'outlineLvl')[0];
    const styleId = style ? attr(style,'val') : '';
    const named = /^Heading(\d)$/i.exec(styleId);
    const level = outline ? Number(attr(outline, 'val')) + 1 : styles.get(styleId) ?? (named ? Number(named[1]) : 0);
    const text = descendants(p,'*').filter(el => ['t','tab','br','cr'].includes(el.localName));
    return {text: text.map(el => el.localName === 't' ? el.textContent : ' ').join(''), level: level <= 9 ? level : 0};
  });
}
