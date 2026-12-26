import {useEffect,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {getNavigation} from "@/i18n/navigation";
import {seoLocales} from "@/i18n/seo";
import {speedFocusDetails,speedFocusLocales,speedFocusSlugs,speedFocusRelated,speedFocusReferences,isSpeedFocus} from "@/speedFocusCopy.mjs";
import {estimateTransferSeconds,planPercentage} from "@/speedFocusEngine.mjs";
import {networkDiagnosticLocales,diagnosticDetails,isNetworkDiagnostic} from "@/networkDiagnosticCopy.mjs";
import {networkCalcLocales,networkCalcDetails,isNetworkCalculator} from "@/networkCalcCopy.mjs";
import {useTest,startTest,stopTest,isRunning} from "@/engine/store";
import type {TestResult} from "@/engine/types";
type Lang=keyof typeof seoLocales;
export function SpeedFocus({slug,locale}:{slug:string;locale:Lang}){
 const d=speedFocusDetails(slug,locale),c=speedFocusLocales[locale],diag=networkDiagnosticLocales[locale],calc=networkCalcLocales[locale];
 const test=useTest(x=>x),running=isRunning(test.phase),result=test.result;
 const [amount,setAmount]=useState("500"),[plan,setPlan]=useState("100"),[previous,setPrevious]=useState<TestResult|null>(null);
 const download=slug===speedFocusSlugs[0],upload=slug===speedFocusSlugs[1],broadband=slug===speedFocusSlugs[2],mobile=slug===speedFocusSlugs[3];
 const seconds=estimateTransferSeconds(amount,(upload?result?.upload:result?.download)??null);
 const percent=planPercentage(result?.download??null,plan);
 const nf=new Intl.NumberFormat(locale,{maximumFractionDigits:2}),format=(v:number|null|undefined,u:string)=>v==null||!Number.isFinite(v)?"—":nf.format(v)+" "+u;
 const label=(s:string)=>isSpeedFocus(s)?speedFocusDetails(s,locale).title:isNetworkDiagnostic(s)?diagnosticDetails(s,locale).title:isNetworkCalculator(s)?networkCalcDetails(s,locale).title:seoLocales[locale][s==="wifi-speed-test"?"wifi":"speed"][0].replace(/\s*\|\s*Godafe\s*$/i,"");
 const metrics=[["download",calc.downloadSpeed,"Mbps"],["upload",calc.uploadSpeed,"Mbps"],["ping","HTTP Ping","ms"],["jitter",diag.variation,"ms"]] as const;
 const order=upload?[metrics[1],metrics[0],metrics[2],metrics[3]]:metrics;
 const status=running?diag.running+" · "+(test.phase==="download"?calc.downloadSpeed:test.phase==="upload"?calc.uploadSpeed:test.phase==="latency"?"HTTP Ping":diag.ready)+" · "+nf.format(test.progress*100)+"%":test.phase==="error"?c.failed:result?diag.completed:diag.ready;
 const start=()=>{if(result&&mobile)setPrevious(result);void startTest();};
 const inputClass="mt-2 w-full rounded-lg border border-line bg-panel px-3 py-3 text-text";
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  const canonical=siteOrigin+toolPath(slug,locale);
  const meta=(attr:string,name:string,value:string)=>{let e=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!e){e=document.createElement("meta");e.setAttribute(attr,name);document.head.append(e);}e.content=value;};
  meta("name","description",d.description);meta("property","og:title",document.title);meta("property","og:description",d.description);meta("property","og:url",canonical);meta("name","twitter:title",document.title);meta("name","twitter:description",d.description);
  let e=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!e){e=document.createElement("link");e.rel="canonical";document.head.append(e);}e.href=canonical;
 },[slug,locale,d.title,d.description]);
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{diag.speed}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 <section className="glass mt-8 max-w-3xl rounded-card p-5 sm:p-7">
 <p className="text-sm leading-relaxed text-mute">{d.limits}</p>{mobile&&<p className="mt-3 font-semibold text-text">{d.method}</p>}
 <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={running} onClick={start} className="rounded-xl bg-cyan px-5 py-3 font-semibold text-slate-950 disabled:opacity-40">{c.run}</button>{running&&<button type="button" className="rounded-xl border border-line px-5 py-3" onClick={stopTest}>{diag.stop}</button>}</div>
 <p role="status" aria-live="polite" className="mt-4 text-sm text-mute">{status}</p>
 <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{order.map(([key,title,unit])=><div key={key} className={`rounded-xl border p-4 ${(download&&key==="download"||upload&&key==="upload")?"border-cyan bg-panel":"border-line bg-panel"}`}><span className="text-sm text-mute">{title}</span><output className="wide mt-2 block text-2xl text-cyan" dir="auto">{format(result?.[key]??test.measured[key],unit)}</output></div>)}</div>
 {result?.mode==="limited"&&<p className="mt-4 rounded-lg border border-line p-3 text-warn">{c.limited}</p>}
 {result&&<p className="mt-4 text-sm text-mute">{c.payload}: {format(result.bytesUsed/1e6,"MB")} · {result.serverName}</p>}
 {(download||upload)&&<section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{c.estimate}</h2><label className="mt-3 block text-sm font-semibold">{calc.size} ({locale==="fr"?"Mo":"MB"})<input className={inputClass} dir="ltr" type="number" min="0" step="any" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label><output className="wide mt-3 block text-2xl text-cyan" dir="auto">{format(seconds,calc.seconds)}{seconds!==null&&seconds>=60?" ("+format(seconds/60,calc.minutes)+")":""}</output><p className="mt-2 text-sm text-mute">{c.estimateNote}</p></section>}
 {broadband&&<section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{c.share}</h2><label className="mt-3 block text-sm font-semibold">{c.plan} (Mbps)<input className={inputClass} dir="ltr" type="number" min="0" step="any" inputMode="decimal" value={plan} onChange={e=>setPlan(e.target.value)}/></label><output className="wide mt-3 block text-2xl text-cyan">{format(percent,"%")}</output></section>}
 {mobile&&previous&&<section className="mt-6 border-t border-line pt-5"><h2 className="wide text-xl">{diag.compare}</h2><table className="mt-3 w-full text-sm"><thead><tr className="border-b border-line"><th className="p-2 text-start"></th><th className="p-2 text-start">{c.previous}</th><th className="p-2 text-start">{c.current}</th></tr></thead><tbody>{metrics.map(([key,label,unit])=><tr key={key} className="border-b border-line"><th className="p-2 text-start font-normal">{label}</th><td className="p-2">{format(previous[key],unit)}</td><td className="p-2">{format(result?.[key],unit)}</td></tr>)}</tbody></table></section>}
 </section>
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{diag.methodLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.method}</p><h2 className="wide mt-8 text-2xl">{diag.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><h2 className="wide mt-8 text-2xl">{diag.references}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{speedFocusReferences(locale).map(([name,url])=><li key={url}><a className="text-cyan underline" href={url}>{name}</a></li>)}</ul></article>
 <section className="mt-10 max-w-3xl"><h2 className="wide text-2xl">{diag.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{speedFocusRelated(slug).map(s=><li key={s}><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath(s,locale)}>{label(s)}</a></li>)}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
