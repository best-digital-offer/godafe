import {useEffect,useRef,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {getNavigation} from "@/i18n/navigation";
import {seoLocales} from "@/i18n/seo";
import {diagnosticDetails,diagnosticReferences,networkDiagnosticLocales,networkDiagnosticSlugs} from "@/networkDiagnosticCopy.mjs";
import {lookupDetails} from "@/networkLookupCopy.mjs";
import {PROBE_COUNT,runProbes,summarizeProbes,pingNonresponse,speedComparison,type ProbeSample,type ProbeSummary} from "@/networkDiagnosticEngine.mjs";

type Lang=keyof typeof seoLocales;
type Phase="ready"|"running"|"completed"|"stopped";
const control="w-full min-w-0 rounded-lg border border-line bg-panel px-3 py-3 text-text";
export function NetworkDiagnostic({slug,locale}:{slug:string;locale:Lang}){
 const c=networkDiagnosticLocales[locale],d=diagnosticDetails(slug,locale);
 const wifi=slug==="wifi-troubleshooter",packet=slug==="packet-loss-test";
 const [samples,setSamples]=useState<ProbeSample[]>([]),[phase,setPhase]=useState<Phase>("ready");
 const active=useRef<AbortController|null>(null);
 const [sent,setSent]=useState(""),[received,setReceived]=useState("");
 const [near,setNear]=useState(""),[room,setRoom]=useState(""),[wired,setWired]=useState("");
 const summary=summarizeProbes(samples),missing=pingNonresponse(sent,received),speeds=speedComparison(near,room,wired);
 const nf=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const format=(v:number|null,unit="ms")=>v===null?"—":nf.format(v)+" "+unit;
 const metrics:([keyof ProbeSummary,string,string?])[]=slug==="ping-test"?[["mean",c.mean],["min",c.min],["max",c.max]]:slug==="latency-test"?[["median",c.median],["p95",c.p95],["min",c.min],["max",c.max]]:slug==="jitter-test"?[["variation",c.variation],["mean",c.mean]]:[["failurePercent",c.failure,"%"],["failed",c.failure,""],["succeeded",c.ok,""]];
 const start=async()=>{
  if(active.current)return;
  const controller=new AbortController();active.current=controller;setSamples([]);setPhase("running");
  try{await runProbes({signal:controller.signal,onSample:(_,all)=>{if(active.current===controller)setSamples(all);}});}
  finally{if(active.current===controller){active.current=null;setPhase(controller.signal.aborted?"stopped":"completed");}}
 };
 useEffect(()=>()=>{const controller=active.current;active.current=null;controller?.abort();},[]);
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  const meta=(attr:string,name:string,content:string)=>{let e=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!e){e=document.createElement("meta");e.setAttribute(attr,name);document.head.append(e);}e.content=content;};
  const canonical=siteOrigin+toolPath(slug,locale);
  meta("name","description",d.description);meta("property","og:title",document.title);meta("property","og:url",canonical);meta("property","og:description",d.description);meta("name","twitter:title",document.title);meta("name","twitter:description",d.description);
  let link=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!link){link=document.createElement("link");link.rel="canonical";document.head.append(link);}link.href=canonical;
 },[slug,locale,d.title,d.description]);
 const input=(label:string,v:string,set:(x:string)=>void,integer=false)=><label className="block font-semibold">{label}<input className={control+" mt-2"} dir="ltr" type="number" min="0" step={integer?"1":"any"} inputMode={integer?"numeric":"decimal"} value={v} onChange={e=>set(e.target.value)}/></label>;
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{c.speed}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 {!wifi?<section className="glass mt-8 max-w-3xl rounded-card p-5 sm:p-7">
 <p className="text-sm leading-relaxed text-mute">{d.method}</p>
 <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={phase==="running"} onClick={start} className="rounded-xl bg-cyan px-5 py-3 font-semibold text-slate-950 disabled:opacity-40">{c.start}</button>{phase==="running"&&<button type="button" className="rounded-xl border border-line px-5 py-3" onClick={()=>active.current?.abort()}>{c.stop}</button>}</div>
 <div role="status" aria-live="polite" className="mt-4 text-sm text-mute">{c[phase]} · {summary.attempted}/{PROBE_COUNT} {c.requests}</div>
 <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{metrics.map(([key,label,unit="ms"])=>{const v=summary[key];return <div key={key} className="rounded-xl border border-line bg-panel p-4"><div className="text-sm text-mute">{label}{key==="failed"?" (#)":""}</div><output className="wide mt-2 block text-2xl text-cyan" dir="auto">{summary.attempted?format(v,unit):"—"}</output></div>})}</div>
 {samples.length>0&&<div className="mt-6 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-mute"><th className="p-2 text-start">#</th><th className="p-2 text-start">{c.requests}</th><th className="p-2 text-end">ms</th></tr></thead><tbody>{samples.map((s,i)=><tr key={i} className="border-b border-line"><td className="p-2">{i+1}</td><td className="p-2">{c[s.status]}{s.status==="http"?" ("+s.code+")":""}</td><td className="p-2 text-end">{s.status==="ok"?nf.format(s.ms):"—"}</td></tr>)}</tbody></table></div>}
 <p className="mt-5 text-sm leading-relaxed text-mute">{d.limits}</p>
 </section>:<section className="glass mt-8 max-w-3xl rounded-card p-5 sm:p-7">
 <h2 className="wide text-2xl">{c.compare}</h2><p className="mt-3 text-mute">{d.method}</p><p className="mt-4"><a className="text-cyan underline" href={toolPath("internet-speed-test",locale)}>{c.speed}</a></p>
 <div className="mt-5 grid gap-4 sm:grid-cols-3">{input(c.near+" (Mbps)",near,setNear)}{input(c.room+" (Mbps)",room,setRoom)}{input(c.wired+" (Mbps)",wired,setWired)}</div>
 <div className="mt-5 grid gap-3 sm:grid-cols-2" aria-live="polite">{([["roomVsNear",c.roomVsNear],["roomVsWired",c.roomVsWired]] as const).map(([k,l])=><div key={k} className="rounded-xl border border-line bg-panel p-4"><span className="text-mute">{l}</span><output dir="auto" className="wide mt-2 block text-2xl text-cyan">{format(speeds[k],"%")}</output></div>)}</div><p className="mt-4 text-sm text-mute">{d.limits}</p>
 </section>}
 {packet&&<section className="mt-8 max-w-3xl rounded-card border border-line p-5 sm:p-7"><h2 className="wide text-2xl">ICMP — {c.missing}</h2><p className="mt-3 text-mute">{d.manual}</p><div dir="ltr" className="mt-4 grid gap-2"><code className="overflow-x-auto rounded bg-panel p-3">Windows: ping -n 20 192.168.1.1</code><code className="overflow-x-auto rounded bg-panel p-3">macOS / Linux: ping -c 20 192.168.1.1</code></div><div className="mt-5 grid gap-4 sm:grid-cols-2">{input(c.sent,sent,setSent,true)}{input(c.received,received,setReceived,true)}</div><div aria-live="polite" className="mt-5 rounded-xl bg-panel p-4"><span className="text-sm text-mute">{c.missing}</span><output dir="auto" className="wide mt-2 block text-2xl text-cyan">{missing?format(missing.percent,"%"):sent||received?c.invalidCounts:"—"}</output>{missing&&<p className="mt-1 text-mute">{missing.missing}/{missing.sent}</p>}</div></section>}
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{c.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><h2 className="wide mt-8 text-2xl">{c.references}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{diagnosticReferences(slug).map(([label,url])=><li key={url}><a className="text-cyan underline" href={url} rel="noopener noreferrer">{label}</a></li>)}</ul></article>
 <section className="mt-10 max-w-3xl"><h2 className="wide text-2xl">{c.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2"><li><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath("internet-speed-test",locale)}>{c.speed}</a></li>{["dns-lookup","what-is-my-ip"].map(x=><li key={x}><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath(x,locale)}>{lookupDetails(x,locale).title}</a></li>)}{networkDiagnosticSlugs.filter(x=>x!==slug).map(x=>{const t=diagnosticDetails(x,locale);return <li key={x}><a className="block rounded-xl border border-line p-4 hover:border-cyan" href={toolPath(x,locale)}><span className="font-semibold text-cyan">{t.title}</span><span className="mt-2 block text-sm text-mute">{t.description}</span></a></li>})}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
