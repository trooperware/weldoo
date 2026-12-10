import type { CourseChapter, CourseLesson } from './curriculum';

export type DocumentLine = { text: string; level?: number };
export type ImportedDocument = {
  name: string;
  size: number;
  chapters: CourseChapter[];
  details: { title: string; description: string; duration: string; language: string };
};

const maxFileSize = 20 * 1024 * 1024;
const tooLarge = 'This document contains too much text for one course. Split it into smaller documents.';
const markers: Record<string, string[]> = {
  en: ['the', 'and', 'for', 'with', 'this', 'that', 'are', 'from', 'have'],
  es: ['el', 'los', 'las', 'una', 'del', 'con', 'por', 'son', 'este'],
  fr: ['les', 'des', 'du', 'une', 'pour', 'avec', 'dans', 'est'],
  de: ['der', 'die', 'das', 'ist', 'und', 'mit', 'den'],
  pt: ['uma', 'com', 'são', 'dos', 'para'],
  it: ['della', 'dello', 'degli', 'nella', 'sono', 'questa'],
};

function estimateLanguage(text: string) {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  let best = 'en', highest = 0;
  for (const [language, markersForLanguage] of Object.entries(markers)) {
    const score = markersForLanguage.reduce((total, word) => total + (counts.get(word) ?? 0), 0);
    if (score > highest) { highest = score; best = language; }
  }
  return best;
}

function lesson(title: string): CourseLesson {
  return { id: crypto.randomUUID(), title, type: 'reading', duration: '', blocks: [] };
}

export function structureDocument(lines: DocumentLine[], file: Pick<File, 'name' | 'size'>): ImportedDocument {
  const chapters: CourseChapter[] = [];
  let chapter: CourseChapter | undefined;
  let current: CourseLesson | undefined;
  let description = '', firstHeading = '', length = 0;
  const readable: string[] = [];
  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;
    length += text.length;
    if (length > 1200000) throw new Error(tooLarge);
    readable.push(text);
    const level = text.length > 240 ? 0 : line.level || (/^(chapter|section|part|module|unit|capítulo|capítol)\s+\d+/iu.test(text) ? 1 : 0);
    if (!chapter || level === 1) {
      chapter = { id: crypto.randomUUID(), title: level === 1 ? text : 'Content', lessons: [] };
      chapters.push(chapter);
      current = undefined;
    }
    if (level === 1 && !firstHeading) firstHeading = text;
    if (level > 1 || (!level && !current)) {
      current = lesson(level ? text : 'Introduction');
      chapter.lessons.push(current);
    }
    if (level || !current) continue;
    if (!description && text.length > 60) description = text.slice(0, 300);
    // Split before HTML escaping to keep every entity and Unicode character intact.
    for (const part of text.match(/[\s\S]{1,16000}/gu) ?? []) {
      const escaped = part.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      const paragraph = '<p>' + escaped + '</p>';
      const block = current.blocks.at(-1);
      if (block?.type === 'text' && block.text.length + paragraph.length <= 100000) block.text += paragraph;
      else current.blocks.push({type: 'text', text: paragraph});
    }
  }
  if (!chapters.length) throw new Error('No readable text was found. For a scanned document, use a copy with selectable text.');
  for (const item of chapters) {
    if (!item.lessons.length) item.lessons.push(lesson(item.title));
    for (const entry of item.lessons) if (!entry.blocks.length) entry.blocks.push({type: 'text', text: ''});
  }
  if (chapters.length > 100 || chapters.some(c => c.lessons.length > 100 || c.lessons.some(l => l.blocks.length > 100))
    || JSON.stringify(chapters).length > 1900000) throw new Error(tooLarge);
  const title = firstHeading.replace(/^(section|chapter|part|module)\s+\d+[\s\-:.]*/i, '') || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
  const allText = readable.join(' ');
  const minutes = Math.round(allText.split(/\s+/).length * 1.2 / 200);
  const hours = Math.round(minutes / 30) / 2;
  const duration = minutes < 15 ? '< 1 hour' : minutes < 60 ? Math.round(minutes / 15) * 15 + ' min' : hours + (hours === 1 ? ' hour' : ' hours');
  return { name: file.name, size: file.size, chapters, details: {title: title.slice(0, 180), description, duration, language: estimateLanguage(allText)} };
}

export async function importCourseDocument(file: File) {
  if (!file.size || file.size > maxFileSize) throw new Error('Choose a non-empty PDF or Word document of 20 MB or less.');
  const ext = file.name.split('.').at(-1)?.toLowerCase();
  if (ext !== 'pdf' && ext !== 'doc' && ext !== 'docx') throw new Error('Choose a PDF or Word document (.pdf, .doc or .docx).');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let lines: DocumentLine[];
  try {
    if (ext === 'pdf') lines = await (await import('./document-pdf')).readPdf(bytes);
    else if (ext === 'docx') lines = await (await import('./document-docx')).readDocx(bytes);
    else lines = await (await import('./document-doc')).readLegacyDoc(bytes);
  } catch {
    throw new Error('Could not read this document. Check that the file is valid and opens without a password.');
  }
  return structureDocument(lines, file);
}
