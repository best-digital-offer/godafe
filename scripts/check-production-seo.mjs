import {readdir,readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const origin="https://www.godafe.com",root="dist";
const crawl=async dir=>(await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?crawl(dir+"/"+e.name):dir+"/"+e.name))).flat();
let checked=0;
for(const path of (await crawl(root)).filter(p=>p.endsWith("/index.html"))){
 const html=await readFile(path,"utf8");
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??"";
 const tag='https://www.googletagmanager.com/gtm.js?id=GTM-KGDQ5GZC';
 assert.equal(html.split(tag).length-1,1,path+" must contain one Google Tag Manager loader");
 assert(head.trimStart().startsWith(`<script async src="${tag}"></script>`),path+" Google Tag Manager must immediately follow the opening head tag");
 assert(head.includes("window.dataLayer = window.dataLayer || []")&&head.includes("function gtag(){dataLayer.push(arguments);}")&&head.includes("gtag('js', new Date())"),path+" missing Google Tag Manager initialization in head");
 const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
 assert(canonical?.startsWith(origin+"/"),path+" wrong canonical");
 assert(!/noindex/i.test(html.match(/<meta name="robots"[^>]*>/)?.[0]??""),path+" noindex");
 assert(!html.includes('href="https://godafe.vercel.app'),path+" preview URL");
 checked++;
}
const robots=await readFile(root+"/robots.txt","utf8");assert(robots.includes("Allow: /")&&robots.includes("Sitemap: "+origin+"/sitemap.xml"));
assert(!robots.includes("Disallow: /\n"));
const sitemap=await readFile(root+"/sitemap.xml","utf8");const locs=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);assert(locs.length>2500);assert(locs.every(x=>x.startsWith(origin+"/")));assert.equal(new Set(locs).size,locs.length);
console.log(`Verified ${checked} HTML pages with one Google Tag Manager head snippet, production canonical URLs, no blocking robots meta tags, and ${locs.length} production sitemap URLs.`);
