import {useEffect,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {getNavigation} from "@/i18n/navigation";
import {seoLocales} from "@/i18n/seo";
import {networkCalcDetails,networkCalcLocales,networkCalculatorSlugs} from "@/networkCalcCopy.mjs";
import {planningDetails,planningLocales,planningReferences} from "@/bandwidthPlanningCopy.mjs";
import {networkDiagnosticLocales,diagnosticDetails} from "@/networkDiagnosticCopy.mjs";
import {fileUnits,rateUnits,timeUnits,transferSeconds,requiredMbps,transferVolume,activityPlan} from "@/networkCalcEngine.mjs";
type Lang=keyof typeof seoLocales;
type Row={id:string;count:string;down:string;up:string};
const control="w-full min-w-0 rounded-lg border border-line bg-panel px-3 py-3 text-text";
const frUnits:Record<string,string>={KB:"Ko",MB:"Mo",GB:"Go",TB:"To",KiB:"Kio",MiB:"Mio",GiB:"Gio","MB/s":"Mo/s"};
const defaults=(slug:string):Row[]=>{
 const list:([string,number,number,number])[]=slug==="streaming-speed-calculator"?[["hd",0,3,0],["fhd",1,5,0],["uhd",1,15,0]]:slug==="gaming-speed-calculator"?[["multiplayer",1,5,1],["cloud",0,25,2],["live",0,1,6]]:[["web",1,3,1],["calls",1,3,3],["video",1,5,0],["multiplayer",0,5,1]];
 return list.map(([id,count,down,up])=>({id,count:String(count),down:String(down),up:String(up)}));
};
export function BandwidthPlanning({slug,locale}:{slug:string;locale:Lang}){
 const d=planningDetails(slug,locale),p=planningLocales[locale],c=networkCalcLocales[locale],diag=networkDiagnosticLocales[locale];
 const transfer=slug==="data-transfer-calculator",gb=slug==="gb-download-time-calculator",stream=slug==="streaming-speed-calculator",gaming=slug==="gaming-speed-calculator",refs=planningReferences(slug);
 const [mode,setMode]=useState<"volume"|"duration"|"speed">("volume"),[size,setSize]=useState(gb?"50":"6"),[sizeUnit,setSizeUnit]=useState("GB"),[rate,setRate]=useState(gb?"100":"80"),[rateUnit,setRateUnit]=useState("Mbps"),[duration,setDuration]=useState("10"),[timeUnit,setTimeUnit]=useState("minutes"),[outUnit,setOutUnit]=useState("GB");
 const [rows,setRows]=useState(()=>defaults(slug)),[headroom,setHeadroom]=useState("20");
 const plan=activityPlan(rows,headroom);
 const value=gb||mode==="duration"?transferSeconds(size,sizeUnit,rate,rateUnit):mode==="speed"?requiredMbps(size,sizeUnit,duration,timeUnit):transferVolume(rate,rateUnit,duration,timeUnit,outUnit);
 const nf=new Intl.NumberFormat(locale,{maximumSignificantDigits:7}),fmt=(n:number|null|undefined,unit="")=>n==null||!Number.isFinite(n)?"—":nf.format(n)+(unit?" "+unit:"");
 const unitText=(u:string)=>locale==="fr"?frUnits[u]??u:u;
 const timeText=(s:number|null)=>s===null?"—":s>=3600?fmt(s/3600,c.hours):s>=60?fmt(s/60,c.minutes):fmt(s,c.seconds);
 const resultUnit=gb||mode==="duration"?c.seconds:mode==="speed"?"Mbps":unitText(outUnit);
 const numberUnit=(label:string,v:string,set:(s:string)=>void,u:string,setU:(s:string)=>void,units:string[],isTime=false)=><div><span className="mb-2 block font-semibold">{label}</span><div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,9rem)] gap-2"><input className={control} aria-label={label} dir="ltr" type="number" min="0" step="any" value={v} onChange={e=>set(e.target.value)}/><select className={control} aria-label={label+" — "+(isTime?c.deadline:c.speed)} value={u} onChange={e=>setU(e.target.value)}>{units.map(x=><option key={x} value={x}>{isTime?c[x]:unitText(x)}</option>)}</select></div></div>;
 const update=(i:number,key:"count"|"down"|"up",v:string)=>setRows(old=>old.map((r,j)=>i===j?{...r,[key]:v}:r));
 const field=(r:Row,i:number,k:"count"|"down"|"up",label:string)=><input aria-label={p[r.id]+" — "+label} type="number" min="0" max={k==="count"?10000:undefined} step={k==="count"?1:"any"} inputMode={k==="count"?"numeric":"decimal"} className={control} dir="ltr" value={r[k]} onChange={e=>update(i,k,e.target.value)}/>;
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  const canonical=siteOrigin+toolPath(slug,locale);
  const meta=(attr:string,name:string,content:string)=>{let e=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!e){e=document.createElement("meta");e.setAttribute(attr,name);document.head.append(e);}e.content=content;};
  meta("name","description",d.description);meta("property","og:title",document.title);meta("property","og:description",d.description);meta("property","og:url",canonical);meta("name","twitter:title",document.title);meta("name","twitter:description",d.description);
  let e=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!e){e=document.createElement("link");e.rel="canonical";document.head.append(e);}e.href=canonical;
 },[slug,locale,d.title,d.description]);
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{c.test}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 <section className="glass mt-8 max-w-3xl rounded-card p-5 sm:p-7">
 {transfer||gb?<><div className="grid gap-5">
 {transfer&&<label className="block font-semibold">{p.calculate}<select className={control+" mt-2"} value={mode} onChange={e=>setMode(e.target.value as typeof mode)}><option value="volume">{p.volume}</option><option value="duration">{p.duration}</option><option value="speed">{c.speed}</option></select></label>}
 {(gb||mode!=="volume")&&numberUnit(c.size,size,setSize,sizeUnit,setSizeUnit,gb?["GB","GiB"]:Object.keys(fileUnits))}
 {(gb||mode!=="speed")&&numberUnit(gb?c.downloadSpeed:c.speed,rate,setRate,rateUnit,setRateUnit,Object.keys(rateUnits))}
 {transfer&&mode!=="duration"&&numberUnit(p.duration,duration,setDuration,timeUnit,setTimeUnit,Object.keys(timeUnits),true)}
 {transfer&&mode==="volume"&&<label className="block font-semibold">{c.result}<select className={control+" mt-2"} value={outUnit} onChange={e=>setOutUnit(e.target.value)}>{Object.keys(fileUnits).map(u=><option key={u} value={u}>{unitText(u)}</option>)}</select></label>}
 </div><div className="mt-6 rounded-xl border border-line bg-panel p-5" role="status" aria-live="polite"><span className="text-sm text-mute">{c.result}</span><output className="wide mt-2 block break-words text-3xl text-cyan" dir="auto">{value===null?c.invalid:fmt(value,resultUnit)}</output>{value!==null&&(gb||mode==="duration")&&value>=60&&<p className="mt-2 text-mute">{timeText(value)}</p>}</div>
 {gb&&<section className="mt-6"><h2 className="wide text-xl">{p.compare}</h2><table className="mt-3 w-full text-sm"><thead><tr className="border-b border-line"><th className="p-2 text-start">{c.size}</th><th className="p-2 text-end">{p.duration}</th></tr></thead><tbody>{[1,10,50,100].map(n=><tr key={n} className="border-b border-line"><td className="p-2">{nf.format(n)} {unitText(sizeUnit)}</td><td className="p-2 text-end">{timeText(transferSeconds(n,sizeUnit,rate,rateUnit))}</td></tr>)}</tbody></table></section>}
 </>:<>
 <div className="space-y-4">{rows.map((r,i)=><fieldset key={r.id} className="rounded-xl border border-line p-3 sm:p-4"><legend className="px-2 font-semibold">{p[r.id]}</legend><div className={stream?"grid grid-cols-2 gap-3":"grid grid-cols-1 gap-3 sm:grid-cols-3"}><label className="text-sm text-mute">{p.count}{field(r,i,"count",p.count)}</label><label className="text-sm text-mute">{p.down} (Mbps){field(r,i,"down",p.down)}</label>{!stream&&<label className="text-sm text-mute">{p.up} (Mbps){field(r,i,"up",p.up)}</label>}</div></fieldset>)}</div>
 <label className="mt-5 block font-semibold">{p.headroom} (%)<input className={control+" mt-2"} type="number" min="0" max="1000" step="any" value={headroom} onChange={e=>setHeadroom(e.target.value)} dir="ltr"/></label>
 <div className={"mt-6 grid gap-3"+(!stream?" sm:grid-cols-2":"")} aria-live="polite">{([["totalDown",c.downloadSpeed],...(!stream?[["totalUp",c.uploadSpeed]]:[])] as [keyof NonNullable<typeof plan>,string][]).map(([key,label])=><div className="rounded-xl border border-line bg-panel p-5" key={key}><span className="text-sm text-mute">{p.total} — {label}</span><output className="wide mt-2 block break-words text-3xl text-cyan" dir="auto">{fmt(plan?.[key],"Mbps")}</output></div>)}</div>
 </>}
 <p className="mt-4 text-sm leading-relaxed text-mute">{d.limits}</p>
 </section>
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{c.methodLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.method}</p><h2 className="wide mt-8 text-2xl">{c.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><p className="mt-4"><a className="text-cyan underline" href={toolPath("internet-speed-test",locale)}>{c.test}</a></p>{refs.length>0&&<><h2 className="wide mt-8 text-2xl">{diag.references}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{refs.map(([name,url])=><li key={url}><a className="text-cyan underline" href={url}>{name}</a></li>)}</ul></>}</article>
 <section className="mt-10 max-w-3xl"><h2 className="wide text-2xl">{c.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{networkCalculatorSlugs.filter(x=>x!==slug).map(x=><li key={x}><a className="block rounded-xl border border-line p-4 hover:border-cyan" href={toolPath(x,locale)}><span className="font-semibold text-cyan">{networkCalcDetails(x,locale).title}</span><span className="mt-2 block text-sm text-mute">{networkCalcDetails(x,locale).description}</span></a></li>)}{gaming&&["ping-test","jitter-test"].map(x=><li key={x}><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath(x,locale)}>{diagnosticDetails(x,locale).title}</a></li>)}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
