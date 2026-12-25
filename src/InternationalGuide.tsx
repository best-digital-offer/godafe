import { useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Closing";
import corpus from "@/content/international-guides.json";
import { seoLocales } from "@/i18n/seo";
import { toolPath, siteOrigin, isStaging } from "@/seo";

type Article = {slug:string;title:string;description:string;intro:string;tool:string;sections:string[][];sources:string[][]};
type GuideGroup = {title:string;description:string;sourcesLabel:string;byline:string;published:string;relatedLabel:string;allLabel:string;moreLabel:string;method:string;methodLabel:string;articles:Article[]};
export const guideGroups = corpus as Record<string,GuideGroup>;
export const internationalGuidePath = (locale:string,slug="") => `/${locale}/guides/${slug ? slug + "/" : ""}`;
export function GuideLinks({locale}:{locale:string}) {
 const group=guideGroups[locale];
 if(!group)return null;
 return <section className="mt-10 max-w-3xl border-t border-line pt-6">
  <h2 className="wide text-2xl">{group.title}</h2>
  <div className="mt-4 grid gap-4 sm:grid-cols-2">{group.articles.map(a=><a className="glass rounded-card p-5 hover:border-cyan" href={internationalGuidePath(locale,a.slug)} key={a.slug}><h3 className="wide text-lg text-cyan">{a.title}</h3><p className="mt-2 text-sm leading-relaxed text-mute">{a.description}</p></a>)}</div>
  <a className="mt-4 inline-block text-cyan underline" href={internationalGuidePath(locale)}>{group.allLabel}</a>
 </section>;
}
export function InternationalGuide({locale,slug=""}:{locale:keyof typeof seoLocales;slug?:string}) {
 const group=guideGroups[locale];
 const article=group.articles.find(a=>a.slug===slug);
 const title=(article?.title??group.title)+" | Godafe",description=article?.description??group.description;
 const canonical=siteOrigin+internationalGuidePath(locale,slug);
 useEffect(()=>{
  document.documentElement.lang=locale;
  document.documentElement.dir=locale==="ar"?"rtl":"ltr";
  document.title=title;
  const set=(attribute:"name"|"property",name:string,value:string)=>{let t=document.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`);if(!t){t=document.createElement("meta");t.setAttribute(attribute,name);document.head.append(t)}t.content=value};
  set("name","description",description);
  set("property","og:title",title);set("property","og:description",description);set("property","og:url",canonical);set("property","og:type",article?"article":"website");
  set("name","twitter:title",title);set("name","twitter:description",description);
  if(isStaging)set("name","robots","noindex,follow");
  let link=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if(!link){link=document.createElement("link");link.rel="canonical";document.head.append(link)}
  link.href=canonical;
 },[locale,slug,title,description,canonical,article]);
 const toolName=(tool:string)=>seoLocales[locale][tool==="wifi-speed-test"?"wifi":tool==="ping-test"?"ping":"speed"][0].replace(/\s*\|\s*Godafe\s*$/i,"");
 return <><Header/><main id="main" className="shell py-14" dir={locale==="ar"?"rtl":"ltr"}>
  <nav className="mb-7 text-sm text-mute"><a className="underline" href={toolPath("internet-speed-test",locale)}>{toolName("internet-speed-test")}</a><span className="mx-2">/</span><a className="underline" href={internationalGuidePath(locale)}>{group.allLabel}</a></nav>
  {article?<article className="max-w-3xl">
   <h1 className="wide text-[clamp(2rem,5vw,3.2rem)] leading-tight">{article.title}</h1>
   <p className="mt-3 text-sm text-mute">{group.byline} · {group.published}</p>
   <p className="mt-6 text-lg leading-relaxed text-mute">{article.intro}</p>
   {article.sections.map(([heading,body])=><section className="mt-9" key={heading}><h2 className="wide text-2xl">{heading}</h2><p className="mt-3 leading-relaxed text-mute">{body}</p></section>)}
   <section className="glass mt-10 rounded-card p-6"><h2 className="wide text-xl">{group.relatedLabel}</h2><a className="key mt-4 inline-flex min-h-12 items-center rounded-xl px-5 py-2" href={toolPath(article.tool,locale)}>{toolName(article.tool)}</a></section>
   <section className="mt-10"><h2 className="wide text-xl">{group.sourcesLabel}</h2><ul className="mt-3 list-disc space-y-2 ps-5">{article.sources.map(([label,href])=><li key={href}><a className="text-cyan underline" href={href}>{label}</a></li>)}</ul><p className="mt-5 text-sm leading-relaxed text-mute">{group.method} <a className="text-cyan underline" href="/methodology/">{group.methodLabel}</a></p></section>
   <section className="mt-9 border-t border-line pt-6"><h2 className="wide text-xl">{group.moreLabel}</h2>{group.articles.filter(a=>a.slug!==slug).map(a=><a key={a.slug} href={internationalGuidePath(locale,a.slug)} className="mt-3 block text-cyan underline">{a.title}</a>)}</section>
  </article>:<><h1 className="wide text-4xl">{group.title}</h1><p className="mt-4 max-w-3xl text-lg text-mute">{group.description}</p>
  <div className="mt-8 grid gap-5 md:grid-cols-2">{group.articles.map(a=><article key={a.slug} className="glass rounded-card p-6"><h2 className="wide text-2xl"><a className="text-cyan underline" href={internationalGuidePath(locale,a.slug)}>{a.title}</a></h2><p className="mt-3 leading-relaxed text-mute">{a.description}</p></article>)}</div></>}
 </main><Footer/></>;
}
