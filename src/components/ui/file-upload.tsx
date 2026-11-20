"use client";
/* eslint-disable @next/next/no-img-element -- Local upload previews may use temporary blob URLs. */
import { useId, useRef, useState } from "react";

type UploadItem = { id: string; name: string; size: number; previewUrl?: string };
type Props = {
 label: string; constraints: string; accept: string; multiple?: boolean; disabled?: boolean;
 files: readonly UploadItem[]; onFiles: (files: File[]) => void; onRemove: (id: string) => void;
 validate: (file: File) => string | undefined;
};
export function FileUpload({ label, constraints, accept, multiple, disabled, files, onFiles, onRemove, validate }: Props) {
 const id = useId(); const input = useRef<HTMLInputElement>(null); const [dragging,setDragging]=useState(false); const [error,setError]=useState("");
 function choose(selected: File[]) { if(disabled)return;const candidates=multiple?selected:selected.slice(0,1);const invalid=candidates.map(validate).find(Boolean);setError(invalid??"");if(!invalid&&candidates.length)onFiles(candidates); }
 return <div className="torch-upload">
  <input ref={input} id={id} className="sr-only" type="file" accept={accept} multiple={multiple} disabled={disabled} aria-label={label} aria-describedby={`${id}-constraints`} onChange={e=>{choose(Array.from(e.target.files??[]));e.target.value="";}}/>
  <button type="button" disabled={disabled} className={`torch-upload-zone${dragging?" dragging":""}`} onClick={()=>input.current?.click()} onDragOver={e=>{e.preventDefault();if(!disabled)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);choose(Array.from(e.dataTransfer.files));}}>
   {files.length===1&&files[0].previewUrl ? <><img src={files[0].previewUrl} alt={`${label} preview`}/><span>Change</span></> : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg><span>{label}</span></>}
   <span className="torch-upload-constraints" id={`${id}-constraints`}>{constraints}</span>
  </button>
  {error?<p role="alert" className="torch-field-error">{error}</p>:null}
  {files.length?<ul className="torch-upload-files">{files.map(file=><li key={file.id}><span>{file.name}</span><small>{(file.size/1024).toFixed(1)} KB</small><button type="button" disabled={disabled} aria-label={`Remove ${file.name}`} onClick={()=>onRemove(file.id)}>×</button></li>)}</ul>:null}
 </div>;
}
