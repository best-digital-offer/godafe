import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {speedFocusSlugs,speedFocusLocales,speedFocusDetails,speedFocusRelated} from "../src/speedFocusCopy.mjs";
import {estimateTransferSeconds,planPercentage} from "../src/speedFocusEngine.mjs";
assert.equal(estimateTransferSeconds("500",100),40);
assert.equal(estimateTransferSeconds("500",10),400);
assert.equal(estimateTransferSeconds("",100),null);
assert.equal(estimateTransferSeconds("500",null),null);
assert.equal(estimateTransferSeconds(500,0),null);
assert.equal(planPercentage(180,"200"),90);
assert.equal(planPercentage(0,200),0);
assert.equal(planPercentage(250,200),125);
assert.equal(planPercentage(null,200),null);
assert.equal(planPercentage(100,0),null);
assert.equal(planPercentage(100,""),null);
const sitemap=await readFile("dist/sitemap.xml","utf8"),langs=Object.keys(speedFocusLocales);
const path=(slug,l)=>l==="en"?slug==="internet-speed-test"?"/products/test":"/"+slug+"/":"/"+l+"/"+slug+"/";
const titles=new Set(),descriptions=new Set();
for(const lang of langs)for(const slug of speedFocusSlugs){
 const d=speedFocusDetails(slug,lang),p=path(slug,lang),html=await readFile("dist"+p+"index.html","utf8");
 for(const x of Object.values(d))assert(x?.length>5);
 for(const x of Object.values(speedFocusLocales[lang]))assert(x?.length>2);
 assert(!titles.has(d.title),d.title);titles.add(d.title);
 assert(!descriptions.has(d.description),d.description);descriptions.add(d.description);
 assert(html.includes(d.title.replaceAll("&","&amp;")));
 assert(html.includes('lang="'+lang+'"'));
 assert(html.includes('rel="canonical" href="https://www.godafe.com'+p+'"'));
 assert(sitemap.includes("<loc>https://www.godafe.com"+p+"</loc>"));
 for(const l of langs)assert(html.includes('hreflang="'+l+'" href="https://www.godafe.com'+path(slug,l)+'"'));
 for(const related of speedFocusRelated(slug))assert(html.includes('href="'+path(related,lang)+'"'),related);
 assert(!/<meta[^>]+noindex/i.test(html));
}
for(const lang of langs){let pathHome=path("internet-speed-test",lang);let html=await readFile("dist"+pathHome.replace(/\/$/,"")+"/index.html","utf8");for(const s of speedFocusSlugs)assert(html.includes('href="'+path(s,lang)+'"'));}
console.log("Verified focused transfer/plan calculations, "+titles.size+" unique localized titles and descriptions, canonical URLs, hreflang and related links.");
