import {useEffect,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {getNavigation} from "@/i18n/navigation";
import {seoLocales} from "@/i18n/seo";
import {localNetworkDetails,localNetworkLocales,localNetworkRelated,localNetworkReferences,isLocalNetworkTool} from "@/localNetworkCopy.mjs";
import {networkDiagnosticLocales,diagnosticDetails,isNetworkDiagnostic} from "@/networkDiagnosticCopy.mjs";
import {networkCalcLocales} from "@/networkCalcCopy.mjs";
import {speedFocusLocales,speedFocusDetails,isSpeedFocus} from "@/speedFocusCopy.mjs";
import {connectionDetails,isConnectionTool} from "@/connectionCopy.mjs";
import {lookupDetails,isNetworkLookup} from "@/networkLookupCopy.mjs";
import {localCommands,traceRows,signalNoise,lowestChannel,linkRatio} from "@/localNetworkEngine.mjs";
import {pingNonresponse} from "@/networkDiagnosticEngine.mjs";
import {useTest,startTest,stopTest,isRunning} from "@/engine/store";
import type {TestResult} from "@/engine/types";
type Lang=keyof typeof seoLocales;
const control="mt-2 w-full min-w-0 rounded-lg border border-line bg-panel px-3 py-3 text-text";
const btn="rounded-xl bg-cyan px-5 py-3 font-semibold text-slate-950 disabled:opacity-40";
function Metric({label,value}:{label:string;value:string}){return <div className="rounded-xl border border-line bg-panel p-4"><span className="text-sm text-mute">{label}</span><output className="wide mt-2 block break-words text-2xl text-cyan" dir="auto">{value}</output></div>;}
export function LocalNetworkTools({slug,locale}:{slug:string;locale:Lang}){
 const d=localNetworkDetails(slug,locale),c=localNetworkLocales[locale],diag=networkDiagnosticLocales[locale],calc=networkCalcLocales[locale],focus=speedFocusLocales[locale];
 const speed=slug==="network-speed-test",ping=slug==="ip-ping-test",trace=slug==="traceroute",port=slug==="port-checker",signal=slug==="wifi-signal-strength",channel=slug==="wifi-channel-guide",command=ping||trace||port;
 const [host,setHost]=useState(""),[portValue,setPortValue]=useState("443"),[copied,setCopied]=useState(""),[sent,setSent]=useState(""),[received,setReceived]=useState(""),[traceText,setTraceText]=useState(""),[outcome,setOutcome]=useState<""|"success"|"refused"|"timeout">(""),[signalValue,setSignalValue]=useState(""),[noiseValue,setNoiseValue]=useState(""),[channels,setChannels]=useState(["","",""]),[link,setLink]=useState(""),[download,setDownload]=useState(""),[previous,setPrevious]=useState<TestResult|null>(null);
 const test=useTest(x=>x),running=isRunning(test.phase),result=test.result;
 const commands=command?localCommands(ping?"ping":trace?"trace":"port",host,portValue):null;
 const parsed=traceRows(traceText),pingResult=pingNonresponse(sent,received),snr=signalNoise(signalValue,noiseValue),lowest=lowestChannel(channels),ratio=linkRatio(download,link);
 const nf=new Intl.NumberFormat(locale,{maximumFractionDigits:2}),fmt=(n:number|null|undefined,unit="")=>n==null||!Number.isFinite(n)?"—":nf.format(n)+(unit?" "+unit:"");
 const input=(label:string,v:string,set:(x:string)=>void,min=0,max?:number,step="any")=><label className="block text-sm font-semibold">{label}<input className={control} type="number" min={min} max={max} step={step} dir="ltr" inputMode="decimal" value={v} onChange={e=>set(e.target.value)}/></label>;
 const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);setCopied(value);}catch{setCopied("");}};
 const name=(s:string)=>isLocalNetworkTool(s)?localNetworkDetails(s,locale).title:isNetworkDiagnostic(s)?diagnosticDetails(s,locale).title:isNetworkLookup(s)?lookupDetails(s,locale).title:isSpeedFocus(s)?speedFocusDetails(s,locale).title:isConnectionTool(s)?connectionDetails(s,locale).title:seoLocales[locale][s==="wifi-speed-test"?"wifi":"speed"][0].replace(/\s*\|\s*Godafe\s*$/i,"");
 const start=()=>{if(result)setPrevious(result);void startTest();};
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";const canonical=siteOrigin+toolPath(slug,locale);
  const meta=(attr:string,name:string,value:string)=>{let el=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!el){el=document.createElement("meta");el.setAttribute(attr,name);document.head.append(el);}el.content=value;};
  meta("name","description",d.description);meta("property","og:title",document.title);meta("property","og:description",d.description);meta("property","og:url",canonical);meta("name","twitter:title",document.title);meta("name","twitter:description",d.description);
  let el=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!el){el=document.createElement("link");el.rel="canonical";document.head.append(el);}el.href=canonical;
 },[slug,locale,d.title,d.description]);
 const metrics=[["download",calc.downloadSpeed,"Mbps"],["upload",calc.uploadSpeed,"Mbps"],["ping","HTTP Ping","ms"],["jitter",diag.variation,"ms"]] as const;
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{diag.speed}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 <section className="glass mt-8 max-w-3xl rounded-card p-5 sm:p-7">
 <p className="text-sm leading-relaxed text-mute">{d.limits}</p>
 {speed?<><p className="mt-3 text-sm text-mute">{focus.limits}</p><div className="mt-5 flex flex-wrap gap-3"><button className={btn} disabled={running} onClick={start}>{focus.run}</button>{running&&<button className="rounded-xl border border-line px-5 py-3" onClick={stopTest}>{diag.stop}</button>}</div>
 <p role="status" className="mt-4 text-sm text-mute">{running?diag.running+" · "+nf.format(test.progress*100)+"%":test.phase==="error"?focus.failed:result?diag.completed:diag.ready}</p>
 <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{metrics.map(([key,label,unit])=><Metric key={key} label={label} value={fmt(result?.[key]??test.measured[key],unit)}/>)}</div>
 {result?.mode==="limited"&&<p className="mt-4 rounded-lg border border-line p-3 text-warn">{focus.limited}</p>}{result&&<p className="mt-4 text-sm text-mute">{focus.payload}: {fmt(result.bytesUsed/1e6,"MB")} · {result.serverName}</p>}
 {previous&&result&&<section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{diag.compare}</h2><table className="mt-3 w-full text-sm"><thead><tr className="border-b border-line"><th className="p-2 text-start"></th><th className="p-2 text-start">{c.previous}</th><th className="p-2 text-start">{c.current}</th></tr></thead><tbody>{metrics.map(([k,label,unit])=><tr key={k} className="border-b border-line"><th className="p-2 text-start font-normal">{label}</th><td className="p-2">{fmt(previous[k],unit)}</td><td className="p-2">{fmt(result[k],unit)}</td></tr>)}</tbody></table><div className="mt-4"><Metric label={c.compare+" — "+calc.downloadSpeed} value={fmt(previous.download===null||result.download===null?null:linkRatio(result.download,previous.download),"%")}/></div></section>}
 </>:command?<><div className={"mt-5 grid gap-4"+(port?" sm:grid-cols-2":"")}><label className="block text-sm font-semibold">{ping?c.ip:c.host}<input className={control} dir="ltr" autoComplete="off" spellCheck={false} maxLength={253} value={host} onChange={e=>{setHost(e.target.value);setCopied("");setOutcome("");}}/></label>{port&&input(c.port,portValue,v=>{setPortValue(v);setOutcome("");setCopied("");},1,65535,"1")}</div>
 {host.trim()&&!commands&&<p className="mt-3 text-sm text-warn" role="status">{c.invalid}</p>}
 {commands&&<section className="mt-5"><h2 className="wide text-xl">{c.command}</h2><div className="mt-3 space-y-3">{commands.map(([os,value])=><div key={os} className="rounded-xl border border-line p-3"><div className="flex items-center justify-between gap-3"><span className="font-semibold">{os}</span><button className="rounded-lg border border-line px-3 py-2 text-sm text-cyan" onClick={()=>void copy(value)}>{copied===value?c.copied:c.copy}</button></div><code className="mt-2 block select-all break-all rounded bg-panel p-3" dir="ltr">{value}</code></div>)}</div></section>}
 {ping&&<section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{diag.missing}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{input(diag.sent,sent,setSent,1,undefined,"1")}{input(diag.received,received,setReceived,0,undefined,"1")}</div><div className="mt-4"><Metric label={diag.missing} value={pingResult?fmt(pingResult.percent,"%")+" ("+pingResult.missing+"/"+pingResult.sent+")":"—"}/></div>{(sent||received)&&!pingResult&&<p className="mt-2 text-sm text-warn">{c.invalid}</p>}</section>}
 {trace&&<section className="mt-6 border-t border-line pt-5"><label className="block font-semibold">{c.paste}<textarea dir="ltr" maxLength={65536} rows={7} className={control+" font-mono text-sm"} value={traceText} onChange={e=>setTraceText(e.target.value)}/></label>{parsed&&parsed.length>0?<div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line"><th className="p-2 text-start">{c.hop}</th><th className="p-2 text-start">{c.line}</th></tr></thead><tbody>{parsed.map((r,i)=><tr key={i} className="border-b border-line"><td className="p-2">{r.hop}</td><td className="break-all p-2 font-mono" dir="ltr">{r.line}</td></tr>)}</tbody></table></div>:traceText.trim()&&<p className="mt-3 text-sm text-warn">{c.invalid}</p>}</section>}
 {port&&<section className="mt-6 border-t border-line pt-5"><label className="block font-semibold">{c.outcome}<select className={control} value={outcome} onChange={e=>setOutcome(e.target.value as typeof outcome)}><option value="">—</option>{(["success","refused","timeout"] as const).map(k=><option key={k} value={k}>{c[k]}</option>)}</select></label>{outcome&&<p role="status" className="mt-4 rounded-xl bg-panel p-4 leading-relaxed text-text">{c[outcome+"Advice"]}</p>}</section>}
 </>:signal?<><div className="mt-5 grid gap-3 sm:grid-cols-2">{input(c.signal,signalValue,setSignalValue,-150,0)}{input(c.noise,noiseValue,setNoiseValue,-150,0)}</div><div className="mt-4"><Metric label={c.snr} value={fmt(snr,"dB")}/></div>{(signalValue||noiseValue)&&snr===null&&<p className="mt-2 text-sm text-mute">{c.invalid}</p>}</>
 :channel?<><div className="mt-5 grid gap-3 sm:grid-cols-3">{[1,6,11].map((n,i)=><div key={n}>{input("2.4 GHz · "+n+" — "+c.utilization,channels[i],v=>setChannels(old=>old.map((x,j)=>i===j?v:x)),0,100)}</div>)}</div><div className="mt-4"><Metric label={c.lowest} value={lowest?fmt(lowest.value,"%")+" · "+lowest.channels.map(n=>"CH "+n).join(" / "):"—"}/></div>{channels.some(x=>x!=="")&&!lowest&&<p className="mt-3 text-sm text-mute">{c.invalid}</p>}</>
 :<><div className="mt-5 grid gap-3 sm:grid-cols-2">{input(c.linkRate+" (Mbps)",link,setLink)}{input(c.measured+" (Mbps)",download,setDownload)}</div><div className="mt-4"><Metric label={c.ratio} value={fmt(ratio,"%")}/></div><a className="mt-4 inline-block text-cyan underline" href={toolPath("wifi-speed-test",locale)}>{name("wifi-speed-test")}</a></>}
 </section>
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{diag.methodLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.method}</p><h2 className="wide mt-8 text-2xl">{diag.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><h2 className="wide mt-8 text-2xl">{diag.references}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{localNetworkReferences(slug,locale).map(([label,url])=><li key={url}><a className="text-cyan underline" href={url}>{label}</a></li>)}</ul></article>
 <section className="mt-10 max-w-3xl"><h2 className="wide text-2xl">{diag.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{localNetworkRelated(slug).map(s=><li key={s}><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath(s,locale)}>{name(s)}</a></li>)}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
