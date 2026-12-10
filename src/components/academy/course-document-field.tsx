'use client';
import { useRef, useState } from 'react';
import { importCourseDocument, type ImportedDocument } from '@/lib/academy/document-import';

export function CourseDocumentField({value, onChange, onBusy}: {
  value: ImportedDocument | null;
  onChange: (document: ImportedDocument | null) => void;
  onBusy: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const processing = useRef(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  async function select(file?: File) {
    if (!file || processing.current || input.current?.matches(':disabled')) return;
    processing.current = true;
    setReading(true); onBusy(true); setError('');
    try { onChange(await importCourseDocument(file)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not read the document.'); }
    finally { processing.current = false; setReading(false); onBusy(false); }
  }
  return <section aria-label="Import document">
    <h2 className="flex items-center gap-torch-8 text-[13.5px] font-bold text-weldoo-ink"><svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-weldoo-indigo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"/></svg><span>Import document <span className="font-normal text-weldoo-muted">— optional</span></span></h2>
    <p className="my-torch-12 text-size-meta leading-torch-1-4 text-weldoo-muted">Upload a PDF or Word document and Weldoo will create an online course structure in draft mode. You can then edit, rename or reorder the content freely.</p>
    <input ref={input} hidden type="file" aria-label="Course document" accept=".pdf,.doc,.docx" onChange={event => {
      const file = event.target.files?.[0]; event.target.value = ''; void select(file);
    }}/>
    <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void select(e.dataTransfer.files[0]); }}
      className="flex items-center justify-center rounded-torch-md border-2 border-dashed border-[var(--torch-border-focus)] bg-weldoo-bg px-torch-16 py-torch-20 text-center hover:border-weldoo-indigo">
      <button type="button" disabled={reading} onClick={() => input.current?.click()} className="min-w-0 flex-1 text-sm font-semibold text-weldoo-ink">
        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-torch-8 text-weldoo-muted"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6"/></svg>
        <span className="block break-words" role="status">{reading ? 'Reading document…' : value?.name ?? 'Drag & drop or click to upload'}</span>
        <span className="mt-torch-4 block text-xs font-normal text-weldoo-muted">{value ? (value.size / 1024).toFixed(1) + ' KB' : 'PDF or Word (.doc, .docx) · Max 20 MB'}</span>
      </button>
      {value && <button type="button" disabled={reading} aria-label="Remove document" onClick={() => {setError(''); onChange(null);}} className="min-h-11 min-w-11 text-weldoo-muted">×</button>}
    </div>
    {error && <p role="alert" className="torch-field-error">{error}</p>}
  </section>;
}
