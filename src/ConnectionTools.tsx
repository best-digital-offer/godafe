import {useEffect,useRef,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {getNavigation} from "@/i18n/navigation";
import {seoLocales} from "@/i18n/seo";
import {connectionDetails,connectionLocales,connectionRelated,connectionReferences,isConnectionTool} from "@/connectionCopy.mjs";
import {diagnosticDetails,networkDiagnosticLocales,isNetworkDiagnostic} from "@/networkDiagnosticCopy.mjs";
import {speedFocusDetails,speedFocusLocales,isSpeedFocus} from "@/speedFocusCopy.mjs";
import {lookupDetails,isNetworkLookup} from "@/networkLookupCopy.mjs";
import {networkCalcLocales} from "@/networkCalcCopy.mjs";
import {runProbes,summarizeProbes,PROBE_COUNT,type ProbeSample} from "@/networkDiagnosticEngine.mjs";
import {planPercentage} from "@/speedFocusEngine.mjs";
import {useTest,startTest,stopTest,isRunning} from "@/engine/store";
type Lang=keyof typeof seoLocales;
const control="mt-2 w-full min-w-0 rounded-lg border border-line bg-panel px-3 py-3 text-text";
const primary="rounded-xl bg-cyan px-5 py-3 font-semibold text-slate-950 disabled:opacity-40";
function Metric({label,value}:{label:string;value:string}){return <div className="rounded-xl border border-line bg-panel p-4"><span className="text-sm text-mute">{label}</span><output className="wide mt-2 block text-2xl text-cyan" dir="auto">{value}</output></div>}
export function ConnectionTools({slug,locale}:{slug:string;locale:Lang}){
 const d=connectionDetails(slug,locale),c=connectionLocales[locale],diag=networkDiagnosticLocales[locale],focus=speedFocusLocales[locale],calc=networkCalcLocales[locale];
 const quality=slug==="network-quality-test",probe=quality||slug==="internet-connection-test",dsl=slug==="adsl-speed-test",speed=dsl||slug==="isp-speed-test";
 const [samples,setSamples]=useState<ProbeSample[]>([]),[phase,setPhase]=useState<"ready"|"running"|"completed"|"stopped">("ready"),active=useRef<AbortController|null>(null);
 const summary=summarizeProbes(samples),test=useTest(x=>x),running=isRunning(test.phase),result=test.result;
 const [down,setDown]=useState(""),[up,setUp]=useState(""),[before,setBefore]=useState(""),[after,setAfter]=useState(""),[symptom,setSymptom]=useState<"wifi"|"all"|"drops">("wifi");
 const nf=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const fmt=(n:number|null|undefined,unit="")=>n==null||!Number.isFinite(n)?"—":nf.format(n)+(unit?" "+unit:"");
 const count=(status:ProbeSample["status"])=>samples.filter(s=>s.status===status).length;
 const safeRatio=(measured:number|null|undefined,reference:string)=>planPercentage(measured??null,reference);
 const compare=before.trim()!==""&&after.trim()!==""?safeRatio(Number(after),before):null;
 const input=(label:string,v:string,set:(x:string)=>void)=><label className="block text-sm font-semibold">{label} (Mbps)<input className={control} type="number" min="0" step="any" dir="ltr" inputMode="decimal" value={v} onChange={e=>set(e.target.value)}/></label>;
 const run=async()=>{
  if(active.current)return;
  const controller=new AbortController();active.current=controller;setSamples([]);setPhase("running");
  try{await runProbes({signal:controller.signal,onSample:(_,all)=>{if(active.current===controller)setSamples(all);}});}
  finally{if(active.current===controller){active.current=null;setPhase(controller.signal.aborted?"stopped":"completed");}}
 };
 useEffect(()=>()=>{const controller=active.current;active.current=null;controller?.abort();},[]);
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  const canonical=siteOrigin+toolPath(slug,locale);
  const meta=(attr:string,name:string,value:string)=>{let el=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!el){el=document.createElement("meta");el.setAttribute(attr,name);document.head.append(el);}el.content=value;};
  meta("name","description",d.description);meta("property","og:title",document.title);meta("property","og:description",d.description);meta("property","og:url",canonical);meta("name","twitter:title",document.title);meta("name","twitter:description",d.description);
  let el=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!el){el=document.createElement("link");el.rel="canonical";document.head.append(el);}el.href=canonical;
 },[slug,locale,d.title,d.description]);
 const name=(s:string)=>isConnectionTool(s)?connectionDetails(s,locale).title:isNetworkDiagnostic(s)?diagnosticDetails(s,locale).title:isNetworkLookup(s)?lookupDetails(s,locale).title:isSpeedFocus(s)?speedFocusDetails(s,locale).title:seoLocales[locale][s==="wifi-speed-test"?"wifi":"speed"][0].replace(/\s*\|\s*Godafe\s*$/i,"");
 const reference=dsl?c.sync:c.plan;
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{diag.speed}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 <section className="glass mt-8 max-w-3xl rounded-card p-5 sm:p-7">
 <p className="text-sm leading-relaxed text-mute">{d.limits}</p>
 {probe?<><div className="mt-5 flex gap-3"><button className={primary} disabled={phase==="running"} onClick={()=>void run()}>{diag.start}</button>{phase==="running"&&<button onClick={()=>active.current?.abort()} className="rounded-xl border border-line px-5 py-3">{diag.stop}</button>}</div>
 <p role="status" className="mt-4 text-sm text-mute">{diag[phase]} · {summary.attempted}/{PROBE_COUNT} {diag.requests}</p>
 <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
 {quality&&<><Metric label={diag.median} value={fmt(summary.median,"ms")}/><Metric label={diag.p95} value={fmt(summary.p95,"ms")}/><Metric label={diag.variation} value={fmt(summary.variation,"ms")}/></>}
 <Metric label={diag.ok} value={samples.length?fmt(summary.succeeded):"—"}/><Metric label={diag.failure} value={samples.length?fmt(summary.failed):"—"}/><Metric label={diag.failure+" (%)"} value={fmt(summary.failurePercent,"%")}/>
 {!quality&&(["timeout","network","http","invalid"] as const).map(status=><Metric key={status} label={diag[status]} value={samples.length?fmt(count(status)):"—"}/>)}
 </div>
 {samples.length>0&&<div className="mt-6 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-mute"><th className="p-2 text-start">#</th><th className="p-2 text-start">{diag.requests}</th><th className="p-2 text-end">ms</th></tr></thead><tbody>{samples.map((s,i)=><tr key={i} className="border-b border-line"><td className="p-2">{i+1}</td><td className="p-2">{diag[s.status]}{s.status==="http"?" ("+s.code+")":""}</td><td className="p-2 text-end">{s.status==="ok"?nf.format(s.ms):"—"}</td></tr>)}</tbody></table></div>}</>:speed?<><p className="mt-3 text-sm text-mute">{focus.limits}</p>
 <div className="mt-5 flex flex-wrap gap-3"><button disabled={running} className={primary} onClick={()=>void startTest()}>{focus.run}</button>{running&&<button className="rounded-xl border border-line px-5 py-3" onClick={stopTest}>{diag.stop}</button>}</div>
 <p role="status" className="mt-4 text-sm text-mute">{running?diag.running+" · "+nf.format(test.progress*100)+"%":test.phase==="error"?focus.failed:result?diag.completed:diag.ready}</p>
 <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4"><Metric label={calc.downloadSpeed} value={fmt(result?.download??test.measured.download,"Mbps")}/><Metric label={calc.uploadSpeed} value={fmt(result?.upload??test.measured.upload,"Mbps")}/><Metric label="HTTP Ping" value={fmt(result?.ping??test.measured.ping,"ms")}/><Metric label={diag.variation} value={fmt(result?.jitter??test.measured.jitter,"ms")}/></div>
 {result?.mode==="limited"&&<p className="mt-4 rounded-lg border border-line p-3 text-warn">{focus.limited}</p>}
 {result&&<p className="mt-4 text-sm text-mute">{focus.payload}: {fmt(result.bytesUsed/1e6,"MB")} · {result.serverName}</p>}
 <section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{c.ratio} (%)</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><div>{input(reference+" — "+calc.downloadSpeed,down,setDown)}<output className="wide mt-3 block text-2xl text-cyan">{fmt(safeRatio(result?.download,down),"%")}</output></div><div>{input(reference+" — "+calc.uploadSpeed,up,setUp)}<output className="wide mt-3 block text-2xl text-cyan">{fmt(safeRatio(result?.upload,up),"%")}</output></div></div></section>
 </>:<><div className="mt-5 flex flex-wrap gap-3">{(["wifi","all","drops"] as const).map(key=><button key={key} type="button" aria-pressed={symptom===key} onClick={()=>setSymptom(key)} className={symptom===key?"rounded-xl bg-cyan px-4 py-3 font-semibold text-slate-950":"rounded-xl border border-line px-4 py-3"}>{c[key]}</button>)}</div>
 <p className="mt-4 text-text" aria-live="polite">{c[symptom+"Advice"]}</p><a className="mt-3 inline-block text-cyan underline" href={toolPath(symptom==="drops"?"internet-connection-test":"internet-speed-test",locale)}>{name(symptom==="drops"?"internet-connection-test":"internet-speed-test")}</a>
 <section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{diag.compare}</h2><p className="mt-2 text-sm text-mute">{d.method}</p><div className="mt-4 grid gap-4 sm:grid-cols-2">{input(c.before+" — "+calc.downloadSpeed,before,setBefore)}{input(c.after+" — "+calc.downloadSpeed,after,setAfter)}</div><div className="mt-4" aria-live="polite"><Metric label={c.change} value={fmt(compare,"%")}/></div></section></>}
 </section>
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{diag.methodLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.method}</p><h2 className="wide mt-8 text-2xl">{diag.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><h2 className="wide mt-8 text-2xl">{diag.references}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{connectionReferences(slug,locale).map(([label,url])=><li key={url}><a className="text-cyan underline" href={url}>{label}</a></li>)}</ul></article>
 <section className="mt-10 max-w-3xl"><h2 className="wide text-2xl">{diag.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{connectionRelated(slug).map(s=><li key={s}><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath(s,locale)}>{name(s)}</a></li>)}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
