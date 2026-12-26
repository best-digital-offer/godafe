import {useState} from "react";
import {fileText,fileNote} from "./fileLocales.mjs";
import type {Options} from "./fileEngineCommon";
const field="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text";
const multi=new Set(["jpg-to-pdf","png-to-pdf","bmp-to-pdf","jfif-to-pdf","heic-to-pdf","jpg-to-powerpoint","gif-maker","bmp-batch-converter","jpg-to-webp-bulk","jpg-to-zip"]);
function sourceAccept(slug:string){
 if(slug==="gif-maker")return "image/*";
 if(slug==="video-to-gif")return "video/*";
 if(slug.startsWith("word-"))return ".docx";
 if(slug.startsWith("ppt-"))return ".pptx";
 if(slug.startsWith("excel-"))return ".xlsx";
 if(slug==="bank-statement-to-excel"||slug.startsWith("pdf-"))return ".pdf,application/pdf";
 if(slug==="ebook-converter"||slug.startsWith("epub-"))return ".epub";
 if(slug.startsWith("markdown-"))return ".md,.markdown,.txt";
 if(slug.startsWith("ipynb-"))return ".ipynb";
 if(slug.startsWith("html-"))return ".html,.htm";
 const e=slug.split("-")[0];return ["jpg","png","gif","heic","webp","avif","jfif","bmp"].includes(e)?e==="heic"?".heic,.heif":e==="jpg"?".jpg,.jpeg":"."+e:"."+e;
}
function Calculator({slug,locale}:{slug:string,locale:string}){
 const t=fileText(locale); const n=new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
 const zakat=slug==="zakat-calculator";const [amount,setAmount]=useState(""),[liabilities,setLiabilities]=useState(""),[threshold,setThreshold]=useState(""),[rate,setRate]=useState("2.5"),[brackets,setBrackets]=useState(""),[result,setResult]=useState("");
 function calculate(){try{
  if(!amount.trim()||!Number.isFinite(+amount)||+amount<0)throw new Error("Enter a non-negative amount.");
  if(zakat){if(!liabilities.trim()||!threshold.trim()||!rate.trim()||[liabilities,threshold,rate].some(v=>!Number.isFinite(+v)||+v<0)||+rate>100)throw new Error("Enter valid non-negative assumptions and a rate from 0 to 100.");
   const net=Math.max(0,+amount-+liabilities),due=net>=+threshold?net*+rate/100:0;setResult(t.netAssets+": "+n.format(net)+" · "+t.estimatedZakat+": "+n.format(due));
  }else{const b=brackets.trim().split(/\r?\n/).map(l=>l.split(/[:,]/).map(x=>Number(x.trim())));if(!brackets.trim()||!b.length||b[0][0]!==0||b.some((r,i)=>r.length!==2||r.some(x=>!Number.isFinite(x))||r[0]<0||r[1]<0||r[1]>100||i>0&&r[0]<=b[i-1][0]))throw new Error("Enter ascending thresholds starting at 0, each followed by a rate (0–100).");
   let tax=0;for(let i=0;i<b.length;i++)tax+=Math.max(0,Math.min(+amount,b[i+1]?.[0]??+amount)-b[i][0])*b[i][1]/100;
   setResult(t.estimatedTax+": "+n.format(tax)+" · "+t.afterTax+": "+n.format(+amount-tax)+" · "+t.effectiveRate+": "+n.format(+amount?100*tax/+amount:0)+"%.");
  }
 }catch(e){setResult(locale==="en"?(e instanceof Error?e.message:String(e)):t.failed+" ("+(e instanceof Error?e.message:String(e))+")");}}
 const number=(label:string,v:string,set:(s:string)=>void)=><label className="block text-sm text-mute">{label}<input value={v} onChange={e=>set(e.target.value)} type="number" min="0" step="any" className={field}/></label>;
 return <section className="glass mt-8 max-w-2xl rounded-card p-6 space-y-4">{number(zakat?t.assets:t.salary,amount,setAmount)}{zakat?<>{number(t.debts,liabilities,setLiabilities)}{number(t.nisab,threshold,setThreshold)}{number(t.rate,rate,setRate)}</>:<label className="block text-sm text-mute">{t.brackets}<textarea value={brackets} onChange={e=>setBrackets(e.target.value)} className={field} rows={5} placeholder={"0:0\n10000:10\n50000:20"}/><span className="text-xs">{t.taxExample}</span></label>}<button className="key rounded-lg px-5 py-3" onClick={calculate}>{t.calc}</button><p aria-live="polite" className="text-cyan">{result}</p><p className="text-sm text-mute">{fileNote(slug,locale)}</p></section>;
}
export function ExtendedFileTool({slug,locale="en"}:{slug:string,locale?:string}){
 const t=fileText(locale);
 const [files,setFiles]=useState<File[]>([]),[opts,setOpts]=useState<Options>({}),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[result,setResult]=useState<{url:string;name:string;size:number}|null>(null);
 if(slug==="salary-tax-calculator"||slug==="zakat-calculator")return <Calculator slug={slug} locale={locale}/>;
 function clearResult(){if(result)URL.revokeObjectURL(result.url);setResult(null);}
 const num=(k:keyof Options,label:string,placeholder:string)=><label className="block text-sm text-mute">{label}<input type="number" min="0" value={(opts[k] as number|undefined)??""} onChange={e=>setOpts(o=>({...o,[k]:e.target.value===""?undefined:Number(e.target.value)}))} className={field} placeholder={placeholder}/></label>;
 const str=(k:keyof Options,label:string,placeholder:string)=><label className="block text-sm text-mute">{label}<input value={(opts[k] as string|undefined)??""} onChange={e=>setOpts(o=>({...o,[k]:e.target.value}))} className={field} placeholder={placeholder}/></label>;
 async function process(){if(busy||!files.length)return;clearResult();setBusy(true);setMessage(t.busy);
 try{const {runFileEngine}=await import("./fileEngines");const r=await runFileEngine(slug,files,opts);if(!r.blob.size)throw new Error("Conversion produced an empty output.");const url=URL.createObjectURL(r.blob);setResult({url,name:r.name,size:r.blob.size});setMessage(t.done);}catch(e){setMessage((locale==="en"?"":t.failed+" ")+(e instanceof Error?e.message:typeof e==="object"&&e&&"message" in e?String(e.message):t.failed));}finally{setBusy(false);}}
 return <section className="glass mt-8 max-w-2xl rounded-card p-6 space-y-4"><label className="block text-sm text-mute">{multi.has(slug)?t.chooseMany:t.choose}<input type="file" multiple={multi.has(slug)} accept={sourceAccept(slug)} disabled={busy} onChange={e=>{setFiles(Array.from(e.target.files??[]));clearResult();setMessage("");}} className={field}/></label>
 {slug==="gif-resizer"&&<div className="grid gap-3 sm:grid-cols-2">{num("width",t.width,"640")}{num("height",t.height,t.auto)}</div>}
 {slug==="gif-rotator"&&<label className="block text-sm text-mute">{t.rotation}<select className={field} value={opts.angle??90} onChange={e=>setOpts(o=>({...o,angle:+e.target.value}))}><option value={90}>{t.clockwise}</option><option value={180}>180°</option><option value={270}>{t.counterclockwise}</option></select></label>}
 {slug==="gif-trimmer"&&<div className="grid gap-3 sm:grid-cols-2">{num("start",t.firstFrame,"1")}{num("end",t.lastFrame,t.last)}</div>}
 {slug==="video-to-gif"&&<div className="grid gap-3 sm:grid-cols-2">{num("start",t.startSec,"0")}{num("end",t.endSec,"10")}</div>}
 {["gif-maker","ppt-to-gif","ppt-to-video"].includes(slug)&&num("delay",t.frameDuration,slug==="gif-maker"?"300":"1000")}
 {["ebook-converter","bmp-batch-converter"].includes(slug)&&<label className="block text-sm text-mute">{t.output}<select className={field} value={opts.format??(slug==="ebook-converter"?"txt":"png")} onChange={e=>setOpts(o=>({...o,format:e.target.value}))}>{(slug==="ebook-converter"?["txt","pdf"]:["png","jpg"]).map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select></label>}
 {["csv-to-qbo","ofx-to-qfx"].includes(slug)&&str("institutionId",t.institution,"")}
 {slug==="csv-to-qbo"&&<>{str("currency",t.currency,"USD / INR / EUR")}{str("bankId",t.bankId,"")}{str("accountId",t.accountId,"")}{str("balance",t.balance,"0.00")}</>}
 <p className="text-sm text-mute">{fileNote(slug,locale)}</p>
 <button disabled={!files.length||busy} onClick={()=>void process()} className="key min-h-12 rounded-xl px-5 disabled:opacity-50">{busy?t.busy:t.process}</button>
 <p aria-live="polite" className="text-cyan">{message}</p>{result&&<a className="inline-block rounded-lg key px-4 py-3" href={result.url} download={result.name}>{t.download} {result.name} ({new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(result.size/1024)} KB)</a>}
 <p className="text-sm text-mute">{t.fileLimits}</p></section>;
}
