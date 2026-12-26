import {useEffect,useState} from "react";
import {pdfImageCopy,pdfImageDetails} from "./pdfImageCopy.mjs";
import {fileText} from "./fileLocales.mjs";
import {pdfPageCopy} from "./pdfPageCopy.mjs";
import {photoCopy} from "./photoCopy.mjs";
import {PDF_IMAGE_LIMITS,RESOLUTIONS,checkImagePdfFiles} from "./pdfImageCore.mjs";
import type {ImagePdfOptions} from "./pdfImageCore.mjs";
import type {RasterItem} from "./pdfImageConversion";
const field="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text";
const panel="glass mt-8 max-w-3xl rounded-card p-6 space-y-5";
type Result={type:"pdf";url:string;name:string;size:number;pages:number}|{type:"images";items:(RasterItem&{url:string})[];zip?:string};
export function PdfImageTools({slug,locale}:{slug:string;locale:string}){
 const c=pdfImageCopy(locale),t=fileText(locale),p=pdfPageCopy(locale),photo=photoCopy(locale),detail=pdfImageDetails(slug,locale),toPdf=slug.endsWith("-to-pdf"),kind=(toPdf?slug.split("-")[0]:slug.split("-")[2]) as "jpg"|"png";
 const [files,setFiles]=useState<File[]>([]),[total,setTotal]=useState(0),[range,setRange]=useState(""),[dpi,setDpi]=useState(150),[quality,setQuality]=useState(90);
 const [options,setOptions]=useState<ImagePdfOptions>({size:"a4",orientation:"auto",margin:10});
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(""),[error,setError]=useState(""),[result,setResult]=useState<Result|null>(null);
 useEffect(()=>()=>{if(result?.type==="pdf")URL.revokeObjectURL(result.url);else if(result?.type==="images"){result.items.forEach(i=>URL.revokeObjectURL(i.url));if(result.zip)URL.revokeObjectURL(result.zip);}},[result]);
 const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
 const bytes=(n:number)=>n>=1024*1024?fmt.format(n/(1024*1024))+" MB":fmt.format(n/1024)+" KB";
 function reset(){setResult(null);setError("");setProgress("");}
 function report(e:unknown){const msg=e instanceof Error?e.message:"";setError(msg==="limits"?detail.note:msg==="rangeError"?p.rangeError:c.formatError);}
 async function select(picked:File[]){
  if(!picked.length)return;
  reset();
  const next=toPdf?[...files,...picked]:picked.slice(0,1);
  try{checkImagePdfFiles(next,toPdf?PDF_IMAGE_LIMITS.images:1);}catch(e){report(e);return;}
  setFiles(next);if(toPdf)return;
  setTotal(0);setRange("");setBusy(true);
  try{const {countRasterPages}=await import("./pdfImageConversion");setTotal(await countRasterPages(next[0]));}catch(e){report(e);}finally{setBusy(false);}
 }
 function move(index:number,delta:number){reset();setFiles(old=>{const a=[...old];[a[index],a[index+delta]]=[a[index+delta],a[index]];return a;});}
 function setOption<K extends keyof ImagePdfOptions>(key:K,value:ImagePdfOptions[K]){reset();setOptions(old=>({...old,[key]:value}));}
 async function run(){
  if(busy||!files.length)return;
  reset();setBusy(true);
  const onProgress=(i:number,n:number)=>setProgress(t.busy+" "+fmt.format(i)+"/"+fmt.format(n));
  try{
   const {rasterToPdf,pdfToRaster}=await import("./pdfImageConversion");
   if(toPdf){const output=await rasterToPdf(files,kind,options,quality,onProgress);setResult({type:"pdf",url:URL.createObjectURL(output.blob),name:output.name,size:output.blob.size,pages:output.pages});}
   else {const output=await pdfToRaster(files[0],kind,range,dpi,quality,onProgress);setResult({type:"images",items:output.items.map(i=>({...i,url:URL.createObjectURL(i.blob)})),zip:output.zip?URL.createObjectURL(output.zip):undefined});}
  }catch(e){report(e);}finally{setBusy(false);setProgress("");}
 }
 return <section className={panel}>
  <label className="block text-sm text-mute">{toPdf?t.chooseMany:t.choose}
   <input type="file" className={field} multiple={toPdf} disabled={busy} accept={!toPdf?".pdf,application/pdf":kind==="jpg"?".jpg,.jpeg,image/jpeg":".png,image/png"} onChange={e=>{const next=Array.from(e.target.files??[]);e.target.value="";void select(next);}}/>
  </label>
  {files.length>0&&<ol className="space-y-2">{files.map((f,i)=><li key={i+f.name} className="flex flex-wrap gap-2 items-center rounded-lg border border-line bg-ink p-3">
   <span className="flex-1 min-w-0 break-all">{fmt.format(i+1)}. {f.name} <span className="text-sm text-mute">({bytes(f.size)})</span></span>
   {toPdf&&<><button type="button" disabled={busy||i===0} aria-label={p.up+" "+f.name} className="key-quiet rounded-lg px-3 py-2 disabled:opacity-40" onClick={()=>move(i,-1)}>↑</button><button type="button" disabled={busy||i===files.length-1} aria-label={p.down+" "+f.name} className="key-quiet rounded-lg px-3 py-2 disabled:opacity-40" onClick={()=>move(i,1)}>↓</button></>}
   <button type="button" disabled={busy} aria-label={p.remove+" "+f.name} className="key-quiet rounded-lg px-3 py-2 text-sm" onClick={()=>{reset();setFiles(old=>old.filter((_,n)=>n!==i));if(!toPdf){setTotal(0);setRange("");}}}>{p.remove}</button>
  </li>)}</ol>}
  {toPdf?<div className="grid gap-4 sm:grid-cols-3">
   <label className="block text-sm text-mute">{c.paper}<select className={field} disabled={busy} value={options.size} onChange={e=>setOption("size",e.target.value as ImagePdfOptions["size"])}><option value="a4">A4</option><option value="letter">Letter</option><option value="fit">{c.fit}</option></select></label>
   <label className="block text-sm text-mute">{c.orientation}<select className={field} disabled={busy||options.size==="fit"} value={options.orientation} onChange={e=>setOption("orientation",e.target.value as ImagePdfOptions["orientation"])}>{["auto","portrait","landscape"].map(k=><option key={k} value={k}>{c[k]}</option>)}</select></label>
   <label className="block text-sm text-mute">{c.margin}<select className={field} disabled={busy} value={options.margin} onChange={e=>setOption("margin",Number(e.target.value) as ImagePdfOptions["margin"])}>{[0,10,20].map(m=><option key={m} value={m}>{fmt.format(m)}</option>)}</select></label>
  </div>:<div className="space-y-4">
   {total>0&&<p className="text-sm text-mute">{p.pages}: {fmt.format(total)}</p>}
   <label className="block text-sm text-mute">{c.range}<input className={field} dir="ltr" type="text" maxLength={500} placeholder="1, 3-5" disabled={busy} value={range} onChange={e=>{reset();setRange(e.target.value);}}/></label>
   <label className="block text-sm text-mute">{c.resolution}<select className={field} disabled={busy} value={dpi} onChange={e=>{reset();setDpi(Number(e.target.value));}}>{RESOLUTIONS.map(n=><option key={n} value={n}>{fmt.format(n)} DPI</option>)}</select></label>
  </div>}
  {kind==="jpg"&&<label className="block text-sm text-mute">{photo.quality}: {fmt.format(quality)}%<input type="range" min="30" max="100" step="5" className="mt-3 block w-full accent-cyan" disabled={busy} value={quality} onChange={e=>{reset();setQuality(Number(e.target.value));}}/></label>}
  <p className="text-sm text-mute">{detail.note}</p>
  <button type="button" disabled={busy||!files.length||!toPdf&&!total} className="key min-h-12 rounded-xl px-5 disabled:opacity-50" onClick={()=>void run()}>{busy?t.busy:detail.name}</button>
  {progress&&<p className="text-cyan" aria-live="polite">{progress}</p>}{error&&<p role="alert" className="text-amber-300">{error}</p>}
  {result?.type==="pdf"&&<div className="rounded-xl bg-ink border border-line p-4 space-y-3" aria-live="polite"><p>{t.done}</p><p className="text-sm text-mute">{p.pages}: {fmt.format(result.pages)} · {photo.size}: {bytes(result.size)}</p><a href={result.url} download={result.name} className="key inline-block rounded-lg px-4 py-3">{t.download} PDF</a></div>}
  {result?.type==="images"&&<div aria-live="polite" className="space-y-3">
   <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="wide text-xl">{photo.results} ({fmt.format(result.items.length)})</h2>{result.zip&&<a href={result.zip} download="godafe-pdf-pages.zip" className="key rounded-lg px-4 py-3">{photo.downloadAll}</a>}</div>
   {result.items.map(i=><div key={i.name} className="rounded-lg border border-line bg-ink p-3 flex flex-wrap gap-4 items-center"><img src={i.url} alt={i.name} className="h-24 w-20 object-contain bg-white rounded-lg" loading="lazy"/><div className="flex-1 min-w-0"><p className="break-all">{i.name}</p><p className="text-sm text-mute">{photo.dims}: {fmt.format(i.width)} × {fmt.format(i.height)} px · {bytes(i.blob.size)}</p></div><a href={i.url} download={i.name} className="key-quiet px-4 py-3 rounded-lg">{t.download} {kind.toUpperCase()}</a></div>)}
  </div>}
  <p className="text-sm text-mute">{t.local}</p>
 </section>;
}
export function PdfImageGuide({slug,locale}:{slug:string;locale:string}){return <p className="mt-3 text-mute leading-relaxed">{pdfImageDetails(slug,locale).guide}</p>;}
