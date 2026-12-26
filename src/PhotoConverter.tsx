import {useEffect,useState} from "react";
import {fileText} from "./fileLocales.mjs";
import {photoCopy,photoDetails} from "./photoCopy.mjs";
import type {PhotoResult,PhotoSource,PhotoTarget} from "./photoConversion";

const accept:Record<PhotoSource,string>={heic:".heic,.heif,image/heic,image/heif",jfif:".jfif,.jpg,.jpeg,image/jpeg",jpg:".jpg,.jpeg,.jfif,image/jpeg",webp:".webp,image/webp"};
type Download=PhotoResult&{url:string};
type Batch={items:Download[];failures:{name:string;reason:string}[];zip?:string};
const inputClass="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text";
export function PhotoConverter({slug,locale}:{slug:string;locale:string}){
 const c=photoCopy(locale),t=fileText(locale);
 const [src,dst]=slug.split("-to-"),source=src as PhotoSource,target=(dst==="webp-bulk"?"webp":dst) as PhotoTarget;
 const single=slug==="jpg-to-webp",jfif=slug==="jfif-to-jpg";
 const [files,setFiles]=useState<File[]>([]),[quality,setQuality]=useState(90),[preserve,setPreserve]=useState(true);
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(""),[message,setMessage]=useState(""),[result,setResult]=useState<Batch|null>(null);
 const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
 const size=(bytes:number)=>bytes>=1024*1024?fmt.format(bytes/1024/1024)+" MB":fmt.format(bytes/1024)+" KB";
 const reset=()=>{setMessage("");setProgress("");setResult(null);};
 useEffect(()=>()=>{if(result){result.items.forEach(i=>URL.revokeObjectURL(i.url));if(result.zip)URL.revokeObjectURL(result.zip);}},[result]);
 function select(picked:File[]){
  if(!picked.length)return;
  const next=single?picked.slice(0,1):[...files,...picked];
  if(next.length>30||next.some(f=>!f.size||f.size>25*1024*1024)||next.reduce((n,f)=>n+f.size,0)>80*1024*1024){reset();setMessage(c.limits);return;}
  reset();setFiles(next);
 }
 async function run(){
  if(!files.length||busy)return;
  reset();setBusy(true);
  const items:Download[]=[],failures:Batch["failures"]=[];
  let zip:string|undefined,total=0;
  try{
   const {convertPhoto,checkPhotoFiles,photoZip,uniquePhotoName,PHOTO_LIMITS}=await import("./photoConversion");
   checkPhotoFiles(files,single?1:30);
   const used=new Set<string>();
   for(let i=0;i<files.length;i++){
    setProgress(t.busy+" "+fmt.format(i+1)+"/"+fmt.format(files.length));
    const file=files[i];
    try{
     const item=await convertPhoto(file,source,target,quality,jfif&&preserve);
     if(total+item.blob.size>PHOTO_LIMITS.output){failures.push({name:file.name,reason:c.outputLimit});continue;}
     total+=item.blob.size;item.name=uniquePhotoName(item.name,used);
     items.push({...item,url:URL.createObjectURL(item.blob)});
    }catch(e){failures.push({name:file.name,reason:e instanceof Error&&e.message==="limits"?c.limits:c.formatError});}
   }
   if(items.length>1){try{zip=URL.createObjectURL(await photoZip(items));}catch{setMessage(t.failed);}}
   setResult({items,failures,zip});if(items.length&&!failures.length)setMessage(old=>old||t.done);
  }catch{items.forEach(i=>URL.revokeObjectURL(i.url));if(zip)URL.revokeObjectURL(zip);setMessage(t.failed+" "+c.limits);}
  finally{setBusy(false);setProgress("");}
 }
 return <section className="glass mt-8 max-w-3xl rounded-card p-6 space-y-5">
  <label className="block text-sm text-mute">{single?t.choose:t.chooseMany}
   <input type="file" accept={accept[source]} multiple={!single} disabled={busy} onChange={e=>{const picked=Array.from(e.target.files??[]);e.target.value="";select(picked);}} className={inputClass}/>
  </label>
  {files.length>0&&<ol className="space-y-2">{files.map((file,i)=><li key={i+file.name} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-ink p-3"><span className="min-w-0 flex-1 break-all">{file.name} <span className="text-sm text-mute">({size(file.size)})</span></span><button type="button" className="key-quiet rounded-lg px-3 py-2 text-sm" disabled={busy} aria-label={c.remove+" "+file.name} onClick={()=>{reset();setFiles(old=>old.filter((_,n)=>n!==i));}}>{c.remove}</button></li>)}</ol>}
  {jfif&&<div className="space-y-2"><label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={preserve} disabled={busy} onChange={e=>{reset();setPreserve(e.target.checked);}}/>{c.preserve}</label><p className="text-sm text-mute">{c.preserveHint}</p></div>}
  {target!=="png"&&!(jfif&&preserve)&&<label className="block text-sm text-mute">{c.quality}: <span className="font-semibold text-text">{fmt.format(quality)}%</span><input type="range" min="30" max="100" step="5" value={quality} disabled={busy} onChange={e=>{reset();setQuality(+e.target.value);}} className="mt-3 block w-full accent-cyan"/></label>}
  <p className="text-sm text-mute">{c.limits} {c.outputLimit}</p>
  <button type="button" disabled={!files.length||busy} className="key min-h-12 rounded-xl px-5 disabled:opacity-50" onClick={()=>void run()}>{busy?t.busy:photoDetails(slug,locale).name}</button>
  <p aria-live="polite" className="text-sm text-cyan">{progress||message}</p>
  {result&&<div className="space-y-3">
   {result.items.length>0&&<div className="flex flex-wrap gap-3 items-center justify-between"><h2 className="wide text-xl">{c.results} ({fmt.format(result.items.length)})</h2>{result.zip&&<a className="key rounded-lg px-4 py-3" href={result.zip} download="godafe-converted-images.zip">{c.downloadAll}</a>}</div>}
   {result.items.map(item=><div key={item.name} className="rounded-lg border border-line bg-ink p-3 flex flex-wrap items-center gap-4">
    <img src={item.url} alt={item.name} className="h-24 w-24 rounded-lg object-contain bg-white" loading="lazy"/>
    <div className="flex-1 min-w-0"><p className="font-semibold break-all">{item.name}</p><p className="text-sm text-mute">{c.dims}: {fmt.format(item.width)} × {fmt.format(item.height)} px</p><p className="text-sm text-mute">{c.original}: {size(item.inputSize)} · {c.size}: {size(item.blob.size)}</p>{item.preserved&&<p className="text-sm text-cyan">{c.preserve}</p>}</div>
    <a className="key-quiet rounded-lg px-4 py-3" href={item.url} download={item.name}>{t.download} {target.toUpperCase()}</a>
   </div>)}
   {result.failures.map((f,i)=><p key={i} role="alert" className="text-sm text-amber-300 break-all">{f.name}: {f.reason}</p>)}
  </div>}
  <p className="text-sm text-mute">{t.local}</p>
 </section>;
}
export function PhotoGuide({slug,locale}:{slug:string;locale:string}){
 return <p className="mt-4 leading-relaxed text-mute">{photoDetails(slug,locale).guide}</p>;
}
