import {useEffect,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {getNavigation} from "@/i18n/navigation";
import {seoLocales} from "@/i18n/seo";
import {networkCalcDetails,networkCalcLocales,networkCalculatorSlugs} from "@/networkCalcCopy.mjs";
import {fileUnits,rateUnits,timeUnits,transferSeconds,requiredMbps,convertRate} from "@/networkCalcEngine.mjs";

type Lang=keyof typeof seoLocales;
const controlClass="min-w-0 rounded-lg border border-line bg-panel px-3 py-3 text-text";
const frUnits:Record<string,string>={KB:"Ko",MB:"Mo",GB:"Go",TB:"To",KiB:"Kio",MiB:"Mio",GiB:"Gio","MB/s":"Mo/s"};
const unitText=(unit:string,locale:string)=>locale==="fr"?frUnits[unit]??unit:unit;
export function NetworkCalculator({slug,locale}:{slug:string;locale:Lang}){
 const c=networkCalcLocales[locale],d=networkCalcDetails(slug,locale);
 const converter=slug==="mbps-to-mbs",bandwidth=slug==="bandwidth-calculator",upload=slug==="upload-time-calculator";
 const [size,setSize]=useState("2"),[sizeUnit,setSizeUnit]=useState("GB"),[value,setValue]=useState(converter?"100":bandwidth?"5":upload?"20":"100"),[rateUnit,setRateUnit]=useState("Mbps"),[timeUnit,setTimeUnit]=useState("minutes"),[targetRate,setTargetRate]=useState("MB/s");
 const result=converter?convertRate(value,rateUnit,targetRate):bandwidth?requiredMbps(size,sizeUnit,value,timeUnit):transferSeconds(size,sizeUnit,value,rateUnit);
 const nf=new Intl.NumberFormat(locale,{maximumSignificantDigits:7});
 const formatted=result===null?c.invalid:nf.format(result)+" "+(converter?unitText(targetRate,locale):bandwidth?"Mbps":c.seconds);
 const duration=result!==null&&!converter&&!bandwidth&&result>=60&&result<Number.MAX_SAFE_INTEGER?new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(result/60)+" "+c.minutes:"";
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  const setMeta=(attr:string,name:string,content:string)=>{let e=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!e){e=document.createElement("meta");e.setAttribute(attr,name);document.head.append(e);}e.content=content;};
  const canonical=siteOrigin+toolPath(slug,locale);
  setMeta("name","description",d.description);setMeta("property","og:title",document.title);setMeta("property","og:url",canonical);setMeta("property","og:description",d.description);setMeta("name","twitter:title",document.title);setMeta("name","twitter:description",d.description);
  let link=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!link){link=document.createElement("link");link.rel="canonical";document.head.append(link);}link.href=canonical;
 },[slug,locale,d.title,d.description]);
 const numberUnit=(label:string,v:string,change:(x:string)=>void,u:string,setU:(x:string)=>void,units:string[],time=false)=><div>
  <span className="mb-2 block font-semibold">{label}</span><span className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,9rem)] gap-2"><input aria-label={label} className={controlClass} dir="ltr" type="number" min="0" step="any" inputMode="decimal" value={v} onChange={e=>change(e.target.value)}/><select aria-label={label+" — "+(time?c.deadline:c.speed)} className={controlClass} value={u} onChange={e=>setU(e.target.value)}>{units.map(x=><option key={x} value={x}>{time?c[x]:unitText(x,locale)}</option>)}</select></span>
 </div>;
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{c.test}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 <section className="glass mt-8 max-w-2xl rounded-card p-5 sm:p-7">
 <div className="grid gap-5">
 {!converter&&numberUnit(c.size,size,setSize,sizeUnit,setSizeUnit,Object.keys(fileUnits))}
 {numberUnit(converter?c.speed:bandwidth?c.deadline:upload?c.uploadSpeed:c.downloadSpeed,value,setValue,bandwidth?timeUnit:rateUnit,bandwidth?setTimeUnit:setRateUnit,Object.keys(bandwidth?timeUnits:rateUnits),bandwidth)}
 {converter&&<label className="block font-semibold">{c.result} <select aria-label={c.result} className={controlClass+" mt-2 block w-full"} value={targetRate} onChange={e=>setTargetRate(e.target.value)}>{Object.keys(rateUnits).map(x=><option key={x} value={x}>{unitText(x,locale)}</option>)}</select></label>}
 </div>
 <div role="status" aria-live="polite" className="mt-6 rounded-xl border border-line bg-panel p-5"><div className="text-sm text-mute">{c.result}</div><output dir="auto" className="wide mt-2 block break-words text-3xl text-cyan">{formatted}</output>{duration&&<p className="mt-1 text-mute">{duration}</p>}</div>
 <p className="mt-4 text-sm leading-relaxed text-mute">{c.limits}</p>
 </section>
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{c.methodLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.method}</p><h2 className="wide mt-8 text-2xl">{c.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><p className="mt-4"><a className="text-cyan underline" href={toolPath("internet-speed-test",locale)}>{c.test}</a></p></article>
 <section className="mt-10 max-w-3xl"><h2 className="wide text-2xl">{c.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{networkCalculatorSlugs.filter(x=>x!==slug).map(x=>{const t=networkCalcDetails(x,locale);return <li key={x}><a className="block rounded-xl border border-line p-4 hover:border-cyan" href={toolPath(x,locale)}><span className="font-semibold text-cyan">{t.title}</span><span className="mt-2 block text-sm text-mute">{t.description}</span></a></li>})}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
