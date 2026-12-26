import {useEffect,useRef,useState} from "react";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Closing";
import {siteOrigin,toolPath,languageEntries} from "@/seo";
import {seoLocales} from "@/i18n/seo";
import {getNavigation} from "@/i18n/navigation";
import {networkDiagnosticLocales} from "@/networkDiagnosticCopy.mjs";
import {networkLookupSlugs,networkLookupLocales,lookupDetails,lookupReferences} from "@/networkLookupCopy.mjs";
import {recordTypes,parseIP,normalizeName,reverseName,compareDNS,type DNSResult} from "@/networkLookupEngine.mjs";
type Lang=keyof typeof seoLocales;
type Visitor={ip:string;version:number;country:string|null;region:string|null;city:string|null};
type Network={ip:string;prefix:string|null;networks:{asn:string;name:string|null}[]};
type ResolverName="google"|"cloudflare";
const resolverNames={google:"Google Public DNS",cloudflare:"Cloudflare"};
const control="w-full min-w-0 rounded-lg border border-line bg-panel px-3 py-3 text-text";
async function request<T>(body:Record<string,string>,signal:AbortSignal):Promise<T>{
 const response=await fetch("/api/network-lookup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",signal});
 if(!response.ok)throw new Error("request");
 return response.json();
}
export function NetworkLookup({slug,locale}:{slug:string;locale:Lang}){
 const c=networkLookupLocales[locale],labels=networkDiagnosticLocales[locale],d=lookupDetails(slug,locale);
 const dns=slug.startsWith("dns-"),propagation=slug==="dns-propagation-checker",validator=slug==="ipv4-checker"||slug==="ipv6-checker",ipLookup=slug==="ip-address-lookup",isp=slug==="my-isp",location=slug==="ip-location";
 const [value,setValue]=useState(""),[type,setType]=useState("A"),[resolver,setResolver]=useState<ResolverName>("google");
 const [dnsResults,setDnsResults]=useState<{name:ResolverName;data:DNSResult|null}[]>([]),[resultType,setResultType]=useState("A");
 const [visitor,setVisitor]=useState<Visitor|null>(null),[network,setNetwork]=useState<Network|null>(null),[status,setStatus]=useState<"idle"|"running"|"failed"|"invalid"|"special">("idle");
 const [copied,setCopied]=useState(false),active=useRef<AbortController|null>(null);
 const parsed=validator?parseIP(value):null,valid=parsed?.version===(slug==="ipv4-checker"?4:6);
 useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
 useEffect(()=>{
  document.title=d.title+" | Godafe";document.documentElement.lang=locale;document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  const meta=(attr:string,name:string,content:string)=>{let e=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);if(!e){e=document.createElement("meta");e.setAttribute(attr,name);document.head.append(e);}e.content=content;};
  const canonical=siteOrigin+toolPath(slug,locale);
  meta("name","description",d.description);meta("property","og:title",document.title);meta("property","og:url",canonical);meta("property","og:description",d.description);meta("name","twitter:title",document.title);meta("name","twitter:description",d.description);
  let link=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!link){link=document.createElement("link");link.rel="canonical";document.head.append(link);}link.href=canonical;
 },[slug,locale,d.title,d.description]);
 const reset=()=>{active.current?.abort();active.current=null;setStatus("idle");setDnsResults([]);setVisitor(null);setNetwork(null);setCopied(false);};
 const change=(next:string)=>{reset();setValue(next);};
 const run=async()=>{
  if(active.current)return;reset();
  let target:string|null=null;
  if(dns){target=type==="PTR"?(reverseName(value)??normalizeName(value)):normalizeName(value);if(!target){setStatus("invalid");return;}}
  if(ipLookup){const ip=parseIP(value);if(!ip){setStatus("invalid");return;}if(ip.special){setStatus("special");return;}target=ip.canonical;}
  const controller=new AbortController();active.current=controller;setStatus("running");const signal=controller.signal;
  try{
   if(dns){
    const names:ResolverName[]=propagation?["google","cloudflare"]:[resolver];
    const r=await Promise.all(names.map(async name=>{try{return {name,data:await request<DNSResult>({action:"dns",name:target!,type,resolver:name},signal)};}catch{return {name,data:null};}}));
    if(!signal.aborted){setDnsResults(r);setResultType(type);}
   }else if(ipLookup){const n=await request<Network>({action:"network",ip:target!},signal);if(!signal.aborted)setNetwork(n);}
   else{
    const v=await request<Visitor>({action:"visitor"},signal);
    if(signal.aborted)return;setVisitor(v);
    if(isp){const n=await request<Network>({action:"network",ip:v.ip},signal);if(!signal.aborted)setNetwork(n);}
   }
   if(!signal.aborted)setStatus("idle");
  }catch{if(!signal.aborted)setStatus("failed");}
  finally{if(active.current===controller)active.current=null;}
 };
 const compare=propagation&&dnsResults.length===2?compareDNS(dnsResults[0].data,dnsResults[1].data,resultType):null;
 const comparisonText=compare==="empty"?c.emptyCompare:compare?c[compare]:null;
 const country=(code:string|null)=>{if(!code)return c.unavailable;try{return new Intl.DisplayNames([locale],{type:"region"}).of(code)||code;}catch{return code;}};
 const copy=async(s:string)=>{try{await navigator.clipboard.writeText(s);setCopied(true);}catch{setCopied(false);}};
 const info=(label:string,val:string|null,mono=false)=><div className="rounded-xl border border-line bg-panel p-4"><div className="text-sm text-mute">{label}</div><div className={"mt-2 break-words font-semibold "+(mono?"font-mono text-cyan":"text-text")} dir={mono?"ltr":"auto"}>{val||c.unavailable}</div></div>;
 return <><Header/><main id="main" className="shell py-12 sm:py-16">
 <nav className="mb-5 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{labels.speed}</a> / {d.title}</nav>
 <h1 className="wide max-w-3xl text-4xl sm:text-5xl">{d.title}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{d.description}</p>
 <section className="glass mt-8 max-w-4xl rounded-card p-5 sm:p-7">
 <p className="text-sm leading-relaxed text-mute">{d.limits}</p>
 <form onSubmit={e=>{e.preventDefault();if(!validator)void run();}} className="mt-5 grid gap-4">
 {(dns||validator||ipLookup)&&<label className="block font-semibold">{dns&&type!=="PTR"?c.domain:dns?c.domain+" / "+c.ip:c.ip}<input className={control+" mt-2"} dir="ltr" value={value} onChange={e=>change(e.target.value)} maxLength={253} autoComplete="off" spellCheck={false} placeholder={dns?(type==="PTR"?"8.8.8.8":"example.com"):slug==="ipv6-checker"?"2001:db8::1":validator?"192.168.1.1":"8.8.8.8"}/></label>}
 {dns&&<div className="grid gap-3 sm:grid-cols-2"><label className="font-semibold">{c.type}<select className={control+" mt-2"} value={type} onChange={e=>{reset();setType(e.target.value)}}>{recordTypes.map(t=><option key={t}>{t}</option>)}</select></label>{!propagation&&<label className="font-semibold">{c.resolver}<select className={control+" mt-2"} value={resolver} onChange={e=>{reset();setResolver(e.target.value as ResolverName)}}><option value="google">Google Public DNS</option><option value="cloudflare">Cloudflare</option></select></label>}</div>}
 {!validator&&<button className="key min-h-12 justify-self-start rounded-xl px-5 disabled:opacity-40" disabled={status==="running"||((dns||ipLookup)&&!value.trim())} type="submit">{status==="running"?c.running:c.run}</button>}
 </form>
 {validator&&value.trim()&&<div role="status" className="mt-5"><strong className={valid?"text-cyan":"text-warn"}>{valid?c.valid:c.invalidFormat}</strong>{valid&&parsed&&<div className="mt-3 grid gap-3 sm:grid-cols-2">{info(c.canonical,parsed.canonical,true)}{parsed.version===6&&info(c.expanded,parsed.expanded,true)}{info(parsed.special?c.special:c.other,"IPv"+parsed.version)}</div>}</div>}
 {["failed","invalid","special"].includes(status)&&<p role="alert" className="mt-4 text-warn">{status==="invalid"?c.invalid:status==="special"?c.special:c.failed}</p>}
 {dnsResults.length>0&&<div className="mt-6 space-y-4" aria-live="polite"><h2 className="wide text-2xl">{c.results}</h2>{comparisonText&&<p className="font-semibold text-cyan">{comparisonText}</p>}{dnsResults.map(({name,data})=><section key={name} className="rounded-xl border border-line p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{resolverNames[name]}</h3><span className="font-mono text-mute">{data?.status??c.failed}{data?.truncated?" · TC=1":""}</span></div>{data?.records.length?<div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-mute"><th className="p-2 text-start">{c.name}</th><th className="p-2 text-start">{c.type}</th><th className="p-2 text-start">{c.ttl}</th><th className="p-2 text-start">{c.value}</th></tr></thead><tbody>{data.records.map((record,i)=><tr key={i} className="border-b border-line"><td className="break-all p-2 font-mono" dir="ltr">{record.name}</td><td className="p-2">{record.type}</td><td className="p-2">{record.ttl}</td><td className="min-w-28 break-all p-2 font-mono" dir="ltr">{record.value}</td></tr>)}</tbody></table></div>:data&&<p className="mt-3 text-mute">{data.code===0?c.empty:c.unavailable}</p>}</section>)}</div>}
 {visitor&&<div className="mt-5 grid gap-3 sm:grid-cols-2" aria-live="polite">{info(c.publicIp,visitor.ip,true)}{info(c.type,"IPv"+visitor.version)}{location&&<>{info(c.country,country(visitor.country))}{info(c.region,visitor.region)}{info(c.city,visitor.city)}</>}<button type="button" className="self-center justify-self-start rounded-lg border border-line px-4 py-2" onClick={()=>void copy(visitor.ip)}>{copied?c.copied:c.copy}</button></div>}
 {network&&<div className="mt-5 grid gap-3 sm:grid-cols-2" aria-live="polite">{!visitor&&info(c.publicIp,network.ip,true)}{info(c.prefix,network.prefix,true)}<div className="rounded-xl border border-line bg-panel p-4"><span className="text-sm text-mute">{c.operator}</span><ul className="mt-2 space-y-2">{network.networks.length?network.networks.map(n=><li key={n.asn}><span className="font-mono text-cyan">{n.asn}</span>{n.name?" — "+n.name:""}</li>):<li>{c.unavailable}</li>}</ul><a className="mt-2 block text-sm text-cyan underline" href="https://stat.ripe.net/">RIPEstat</a></div></div>}
 </section>
 <article className="mt-12 max-w-3xl"><h2 className="wide text-2xl">{labels.methodLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.method}</p><h2 className="wide mt-8 text-2xl">{labels.exampleLabel}</h2><p className="mt-3 leading-relaxed text-mute">{d.example}</p><h2 className="wide mt-8 text-2xl">{labels.references}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{lookupReferences(slug).map(([label,url])=><li key={url}><a className="text-cyan underline" href={url} rel="noopener noreferrer">{label}</a></li>)}</ul></article>
 <section className="mt-10 max-w-4xl"><h2 className="wide text-2xl">{labels.related}</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2"><li><a className="block rounded-xl border border-line p-4 text-cyan hover:border-cyan" href={toolPath("internet-speed-test",locale)}>{labels.speed}</a></li>{networkLookupSlugs.filter(x=>x!==slug).map(x=>{const t=lookupDetails(x,locale);return <li key={x}><a className="block rounded-xl border border-line p-4 hover:border-cyan" href={toolPath(x,locale)}><span className="font-semibold text-cyan">{t.title}</span><span className="mt-2 block text-sm text-mute">{t.description}</span></a></li>})}</ul></section>
 <nav className="mt-10 border-t border-line pt-5" aria-label={getNavigation(locale).choose}><h2 className="wide text-xl">{getNavigation(locale).choose}</h2><div className="mt-3 flex flex-wrap gap-3">{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={code===locale?"font-semibold text-text":"text-cyan underline"}>{name}</a>)}</div></nav>
 </main><Footer/></>;
}
