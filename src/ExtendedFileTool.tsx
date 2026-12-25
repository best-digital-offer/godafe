import {useState} from "react";
import {extendedToolGuide} from "./fileToolAvailability";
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
function Calculator({slug}:{slug:string}){
 const zakat=slug==="zakat-calculator";const [amount,setAmount]=useState(""),[liabilities,setLiabilities]=useState(""),[threshold,setThreshold]=useState(""),[rate,setRate]=useState("2.5"),[brackets,setBrackets]=useState(""),[result,setResult]=useState("");
 function calculate(){try{
  if(!amount.trim()||!Number.isFinite(+amount)||+amount<0)throw new Error("Enter a non-negative amount.");
  if(zakat){if(!liabilities.trim()||!threshold.trim()||!rate.trim()||[liabilities,threshold,rate].some(v=>!Number.isFinite(+v)||+v<0)||+rate>100)throw new Error("Enter valid non-negative assumptions and a rate from 0 to 100.");
   const net=Math.max(0,+amount-+liabilities),due=net>=+threshold?net*+rate/100:0;setResult("Net assets: "+net.toFixed(2)+" · Estimated zakat: "+due.toFixed(2)+" (same currency).");
  }else{const b=brackets.trim().split(/\r?\n/).map(l=>l.split(/[:,]/).map(x=>Number(x.trim())));if(!brackets.trim()||!b.length||b[0][0]!==0||b.some((r,i)=>r.length!==2||r.some(x=>!Number.isFinite(x))||r[0]<0||r[1]<0||r[1]>100||i>0&&r[0]<=b[i-1][0]))throw new Error("Enter ascending thresholds starting at 0, each followed by a rate (0–100).");
   let tax=0;for(let i=0;i<b.length;i++)tax+=Math.max(0,Math.min(+amount,b[i+1]?.[0]??+amount)-b[i][0])*b[i][1]/100;
   setResult("Estimated tax: "+tax.toFixed(2)+" · After-tax salary: "+(+amount-tax).toFixed(2)+" · Effective rate: "+(+amount?100*tax/+amount:0).toFixed(2)+"%.");
  }
 }catch(e){setResult(e instanceof Error?e.message:String(e));}}
 const number=(label:string,v:string,set:(s:string)=>void)=><label className="block text-sm text-mute">{label}<input value={v} onChange={e=>set(e.target.value)} type="number" min="0" step="any" className={field}/></label>;
 return <section className="glass mt-8 max-w-2xl rounded-card p-6 space-y-4">{number(zakat?"Eligible assets (same currency)":"Annual taxable salary (same currency)",amount,setAmount)}{zakat?<>{number("Deductible liabilities",liabilities,setLiabilities)}{number("Nisab threshold",threshold,setThreshold)}{number("Rate you use (%)",rate,setRate)}</>:<label className="block text-sm text-mute">Your marginal tax brackets, one threshold:rate per line<textarea value={brackets} onChange={e=>setBrackets(e.target.value)} className={field} rows={5} placeholder={"0:0\n10000:10\n50000:20"}/><span className="text-xs">The example is illustrative, not a country's tax schedule. Enter the rules for your jurisdiction and year.</span></label>}<button className="key rounded-lg px-5 py-3" onClick={calculate}>Calculate estimate</button><p aria-live="polite" className="text-cyan">{result}</p><p className="text-sm text-mute">{extendedToolGuide(slug,"")}</p></section>;
}
export function ExtendedFileTool({slug}:{slug:string}){
 const [files,setFiles]=useState<File[]>([]),[opts,setOpts]=useState<Options>({}),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[result,setResult]=useState<{url:string;name:string;size:number}|null>(null);
 if(slug==="salary-tax-calculator"||slug==="zakat-calculator")return <Calculator slug={slug}/>;
 function clearResult(){if(result)URL.revokeObjectURL(result.url);setResult(null);}
 const num=(k:keyof Options,label:string,placeholder:string)=><label className="block text-sm text-mute">{label}<input type="number" min="0" value={(opts[k] as number|undefined)??""} onChange={e=>setOpts(o=>({...o,[k]:e.target.value===""?undefined:Number(e.target.value)}))} className={field} placeholder={placeholder}/></label>;
 const str=(k:keyof Options,label:string,placeholder:string)=><label className="block text-sm text-mute">{label}<input value={(opts[k] as string|undefined)??""} onChange={e=>setOpts(o=>({...o,[k]:e.target.value}))} className={field} placeholder={placeholder}/></label>;
 async function process(){if(busy||!files.length)return;clearResult();setBusy(true);setMessage("Processing locally… Larger files can take time.");
 try{const {runFileEngine}=await import("./fileEngines");const r=await runFileEngine(slug,files,opts);if(!r.blob.size)throw new Error("Conversion produced an empty output.");const url=URL.createObjectURL(r.blob);setResult({url,name:r.name,size:r.blob.size});setMessage("Conversion complete. Review your downloaded result before relying on it.");}catch(e){setMessage(e instanceof Error?e.message:typeof e==="object"&&e&&"message" in e?String(e.message):"This file could not be converted. Check the format and limits.");}finally{setBusy(false);}}
 return <section className="glass mt-8 max-w-2xl rounded-card p-6 space-y-4"><label className="block text-sm text-mute">Choose {multi.has(slug)?"one or more files":"a file"}<input type="file" multiple={multi.has(slug)} accept={sourceAccept(slug)} disabled={busy} onChange={e=>{setFiles(Array.from(e.target.files??[]));clearResult();setMessage("");}} className={field}/></label>
 {slug==="gif-resizer"&&<div className="grid gap-3 sm:grid-cols-2">{num("width","Width (px)","640")}{num("height","Height (px; blank keeps ratio)","Auto")}</div>}
 {slug==="gif-rotator"&&<label className="block text-sm text-mute">Rotation<select className={field} value={opts.angle??90} onChange={e=>setOpts(o=>({...o,angle:+e.target.value}))}><option value={90}>90° clockwise</option><option value={180}>180°</option><option value={270}>90° counter-clockwise</option></select></label>}
 {slug==="gif-trimmer"&&<div className="grid gap-3 sm:grid-cols-2">{num("start","First frame (1-based)","1")}{num("end","Last frame (inclusive)","Last")}</div>}
 {slug==="video-to-gif"&&<div className="grid gap-3 sm:grid-cols-2">{num("start","Start seconds","0")}{num("end","End seconds (15s max clip)","10")}</div>}
 {["gif-maker","ppt-to-gif","ppt-to-video"].includes(slug)&&num("delay","Frame duration (milliseconds)",slug==="gif-maker"?"300":"1000")}
 {["ebook-converter","bmp-batch-converter"].includes(slug)&&<label className="block text-sm text-mute">Output format<select className={field} value={opts.format??(slug==="ebook-converter"?"txt":"png")} onChange={e=>setOpts(o=>({...o,format:e.target.value}))}>{(slug==="ebook-converter"?["txt","pdf"]:["png","jpg"]).map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select></label>}
 {["csv-to-qbo","ofx-to-qfx"].includes(slug)&&str("institutionId","Financial institution ID (INTU.BID)","As provided by institution")}
 {slug==="csv-to-qbo"&&<>{str("currency","ISO currency code","USD / INR / EUR")}{str("bankId","Bank ID","From statement")}{str("accountId","Account identifier","From statement")}{str("balance","Closing balance","0.00")}</>}
 <button disabled={!files.length||busy} onClick={()=>void process()} className="key min-h-12 rounded-xl px-5 disabled:opacity-50">{busy?"Processing…":"Process file"}</button>
 <p aria-live="polite" className="text-cyan">{message}</p>{result&&<a className="inline-block rounded-lg key px-4 py-3" href={result.url} download={result.name}>Download {result.name} ({(result.size/1024).toFixed(1)} KB)</a>}
 <p className="text-sm text-mute">Files stay in your browser. Limit: 25 MB per file, 80 MB total, 30 files. Some conversions have additional limits.</p></section>;
}
