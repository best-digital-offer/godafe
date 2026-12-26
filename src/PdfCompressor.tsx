import {useEffect,useState} from "react";
import {fileText,fileNote} from "./fileLocales.mjs";
import {pdfCompressionCopy} from "./pdfCompressionCopy.mjs";
import {pdfTargetPresets,targetBytesFromKB,MAX_TARGET_KB} from "./pdfCompression.mjs";
import type {CompressionResult} from "./pdfCompression.mjs";

export function PdfCompressor({locale="en"}:{locale?:string}){
 const c=pdfCompressionCopy(locale),t=fileText(locale);
 const [file,setFile]=useState<File|null>(null),[target,setTarget]=useState(""),[busy,setBusy]=useState(false),[progress,setProgress]=useState(""),[message,setMessage]=useState("");
 const [result,setResult]=useState<(CompressionResult&{url:string;name:string;inputSize:number;targetBytes:number|null})|null>(null);
 useEffect(()=>()=>{if(result)URL.revokeObjectURL(result.url);},[result]);
 const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const integer=new Intl.NumberFormat(locale);
 const size=(bytes:number)=>fmt.format(bytes/1000)+" KB ("+integer.format(bytes)+" B)";
 const reset=()=>{setResult(null);setMessage("");setProgress("");};
 function selectGoal(v:string){setTarget(v);reset();}
 let valid=true;try{targetBytesFromKB(target);}catch{valid=false;}
 async function run(){
  if(!file||busy)return;
  let targetBytes:number|null;
  try{targetBytes=targetBytesFromKB(target);}catch{setMessage(c.invalid);return;}
  reset();setBusy(true);setProgress(t.busy);
  try{
   const {compressPdf}=await import("./filePdfEngine");
   const value=await compressPdf(file,targetBytes,(stage,i,total)=>setProgress((stage==="render"?c.render:c.encode)+" "+integer.format(i)+"/"+integer.format(total)));
   const name=value.original?file.name:file.name.replace(/\.pdf$/i,"")+"-compressed.pdf";
   setResult({...value,url:URL.createObjectURL(value.blob),name,inputSize:file.size,targetBytes});
  }catch(e){
   const detail=e instanceof Error?e.message:typeof e==="object"&&e&&"message" in e?String(e.message):String(e);
   setMessage(t.failed+" "+detail);
  }finally{setBusy(false);setProgress("");}
 }
 return <section className="glass mt-8 max-w-2xl rounded-card p-6 space-y-5">
  <label className="block text-sm text-mute">{t.choose}
   <input type="file" accept=".pdf,application/pdf" disabled={busy} className="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text" onChange={e=>{setFile(e.target.files?.[0]??null);reset();}}/>
  </label>
  {file&&<p className="text-sm text-mute">{c.original}: <span className="text-text">{size(file.size)}</span></p>}
  <fieldset disabled={busy} className="space-y-3">
   <legend className="text-sm font-semibold text-text">{c.presets}</legend>
   <div className="flex flex-wrap gap-2">
    <button type="button" aria-pressed={target===""} onClick={()=>selectGoal("")} className={(target===""?"key":"key-quiet")+" rounded-lg px-3 py-2 text-sm"}>{c.auto}</button>
    {pdfTargetPresets.map(kb=><button type="button" key={kb} aria-pressed={target===String(kb)} onClick={()=>selectGoal(String(kb))} className={(target===String(kb)?"key":"key-quiet")+" rounded-lg px-3 py-2 text-sm"}>{kb>=1000?fmt.format(kb/1000)+" MB":integer.format(kb)+" KB"}</button>)}
   </div>
   <label className="block text-sm text-mute">{c.target}
    <input type="number" min={10} max={MAX_TARGET_KB} step={1} value={target} onChange={e=>selectGoal(e.target.value)} placeholder={c.auto} aria-invalid={!valid} className="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text"/>
   </label>
   {!valid&&<p role="alert" className="text-sm text-amber-300">{c.invalid}</p>}
  </fieldset>
  <p className="text-sm leading-relaxed text-mute">{fileNote("pdf-compressor",locale)}</p>
  <button disabled={!file||busy||!valid} onClick={()=>void run()} className="key min-h-12 rounded-xl px-5 disabled:opacity-50">{busy?t.busy:t.process}</button>
  <p aria-live="polite" className="text-sm text-cyan">{progress||message}</p>
  {result&&<div className="rounded-xl border border-line bg-ink p-4 space-y-4" aria-live="polite">
   <div className="grid grid-cols-2 gap-3">
    <div><p className="text-sm text-mute">{c.original}</p><p className="text-lg font-semibold">{size(result.inputSize)}</p></div>
    <div><p className="text-sm text-mute">{c.output}</p><p className="text-lg font-semibold">{size(result.blob.size)}</p></div>
    <div><p className="text-sm text-mute">{c.reduction}</p><p className="text-lg font-semibold">{fmt.format(100*(1-result.blob.size/result.inputSize))}%</p></div>
    {result.targetBytes!==null&&<div><p className="text-sm text-mute">{c.target}</p><p className="text-lg font-semibold">{size(result.targetBytes)}</p></div>}
   </div>
   <p className={result.targetMet===false?"text-amber-300":"text-cyan"}>
    {result.targetMet===true?(result.original?c.already:c.met):result.targetMet===false?(c.miss+(result.original?" "+c.kept:"")):result.original?c.kept:t.done}
   </p>
   <a className="key inline-block rounded-lg px-4 py-3" href={result.url} download={result.name}>{t.download} PDF</a>
  </div>}
  <p className="text-sm text-mute">{t.local} {t.fileLimits}</p>
 </section>;
}

export function PdfCompressionGuide({locale}:{locale:string}){
 const c=pdfCompressionCopy(locale);
 return <section className="mt-8 space-y-3">
  <h2 className="wide text-xl">{c.howTitle}</h2>
  <p className="leading-relaxed text-mute">{c.how}</p>
  <details className="border-y border-line py-4"><summary className="cursor-pointer font-semibold">{c.question}</summary><p className="mt-3 text-mute">{c.answer}</p></details>
 </section>;
}
