import {useEffect,useState} from "react";
import {fileText} from "./fileLocales.mjs";
import {pdfPageCopy} from "./pdfPageCopy.mjs";
import type {PdfPageResult,PdfSplitMode} from "./pdfPageTools.mjs";

export function PdfPageTools({locale,slug}:{locale:string;slug:string}){
 const c=pdfPageCopy(locale),t=fileText(locale),merging=slug==="pdf-merger";
 const [files,setFiles]=useState<File[]>([]),[total,setTotal]=useState(0),[mode,setMode]=useState<PdfSplitMode>("extract"),[range,setRange]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [result,setResult]=useState<(Omit<PdfPageResult,"bytes">&{url:string})|null>(null);
 useEffect(()=>()=>{if(result)URL.revokeObjectURL(result.url);},[result]);
 const fmt=new Intl.NumberFormat(locale);
 function reset(){setResult(null);setError("");}
 function report(e:unknown){
  const code=e instanceof Error?e.message:"";
  setError(code==="needTwo"?c.needTwo:code==="rangeError"?c.rangeError:code==="limits"?c.limits:t.failed);
 }
 async function select(newFiles:File[]){
  reset();
  if(merging){setFiles(old=>[...old,...newFiles]);return;}
  setFiles(newFiles.slice(0,1));setTotal(0);setRange("");
  if(!newFiles[0])return;
  setBusy(true);
  try{const {countPdfPages}=await import("./pdfPageTools.mjs");setTotal(await countPdfPages(newFiles[0]));}
  catch(e){report(e);}
  finally{setBusy(false);}
 }
 function move(i:number,delta:number){
  reset();setFiles(old=>{const list=[...old];[list[i],list[i+delta]]=[list[i+delta],list[i]];return list;});
 }
 async function run(){
  if(busy||!files.length)return;
  reset();setBusy(true);
  try{
   const {mergePdfFiles,splitPdf}=await import("./pdfPageTools.mjs");
   const {bytes,...output}=merging?await mergePdfFiles(files):await splitPdf(files[0],mode,range);
   setResult({...output,url:URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:output.mime}))});
  }catch(e){report(e);}finally{setBusy(false);}
 }
 return <section className="glass mt-8 max-w-2xl rounded-card p-6 space-y-5">
  <label className="block text-sm text-mute">{merging?c.add:t.choose}
   <input type="file" accept=".pdf,application/pdf" multiple={merging} disabled={busy} onChange={e=>{const picked=Array.from(e.target.files??[]);e.target.value="";if(picked.length)void select(picked);}} className="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text"/>
  </label>
  {files.length>0&&<ol className="space-y-2" aria-label={c.outputs}>{files.map((file,i)=><li key={i+":"+file.name} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-ink p-3">
   <span className="flex-1 min-w-0 break-all"><span className="text-mute">{fmt.format(i+1)}. </span>{file.name}</span>
   {merging&&<><button type="button" disabled={busy||i===0} aria-label={c.up+" "+file.name} onClick={()=>move(i,-1)} className="key-quiet rounded-lg px-3 py-2 disabled:opacity-40">↑</button>
   <button type="button" disabled={busy||i===files.length-1} aria-label={c.down+" "+file.name} onClick={()=>move(i,1)} className="key-quiet rounded-lg px-3 py-2 disabled:opacity-40">↓</button></>}
   <button type="button" disabled={busy} aria-label={c.remove+" "+file.name} onClick={()=>{reset();setFiles(old=>old.filter((_,n)=>n!==i));if(!merging){setTotal(0);setRange("");}}} className="key-quiet rounded-lg px-3 py-2 text-sm">{c.remove}</button>
  </li>)}</ol>}
  {!merging&&<fieldset disabled={busy} className="space-y-3">
   {total>0&&<p className="text-mute text-sm">{c.pages}: {fmt.format(total)}</p>}
   <legend className="text-sm font-semibold">{t.output}</legend>
   {(["extract","ranges","each"] as const).map(m=><label key={m} className="flex items-center gap-3 rounded-lg border border-line p-3"><input type="radio" name="pdf-split-mode" checked={mode===m} onChange={()=>{setMode(m);reset();}}/>{c[m]}</label>)}
   {mode!=="each"&&<label className="block text-sm text-mute">{c.rangeLabel}
    <input type="text" value={range} onChange={e=>{setRange(e.target.value);reset();}} placeholder="1, 3-5" dir="ltr" maxLength={500} className="mt-2 h-12 w-full rounded-lg border border-line bg-ink px-3 text-text"/>
   </label>}
  </fieldset>}
  <p className="text-sm text-mute">{c.limits}</p>
  <button type="button" disabled={busy||(merging?files.length<2:!total||(mode!=="each"&&!range.trim()))} onClick={()=>void run()} className="key min-h-12 rounded-xl px-5 disabled:opacity-50">{busy?t.busy:merging?c.mergeName:c.splitName}</button>
  {error&&<p role="alert" className="text-amber-300">{error}</p>}
  {result&&<div aria-live="polite" className="rounded-xl border border-line bg-ink p-4 space-y-3">
   <p>{t.done}</p><p className="text-sm text-mute">{c.pages}: {fmt.format(result.pages)} · {c.outputs}: {fmt.format(result.outputs)}</p>
   <a href={result.url} download={result.name} className="key inline-block rounded-lg px-4 py-3">{t.download} {result.mime==="application/zip"?"ZIP":"PDF"}</a>
  </div>}
  <p className="text-sm text-mute">{t.local}</p>
 </section>;
}
export function PdfPageGuide({locale,slug}:{locale:string;slug:string}){
 const c=pdfPageCopy(locale);
 return <p className="leading-relaxed text-mute mt-4">{slug==="pdf-merger"?c.mergeGuide:c.splitGuide}</p>;
}
