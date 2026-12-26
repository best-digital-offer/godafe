import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {connectionSlugs,connectionLocales,connectionDetails,connectionRelated,connectionReferences} from "../src/connectionCopy.mjs";
import {summarizeProbes,runProbes,PROBE_COUNT} from "../src/networkDiagnosticEngine.mjs";
import {planPercentage} from "../src/speedFocusEngine.mjs";
const probeResults=await runProbes({probe:async({url})=>url.endsWith("=11")?{status:"timeout"}:{status:"ok",ms:20},wait:async()=>{}});
const summary=summarizeProbes(probeResults);
assert.equal(PROBE_COUNT,12);assert.equal(summary.attempted,12);assert.equal(summary.succeeded,11);assert.equal(summary.failed,1);
assert.equal(summary.median,20);assert.equal(summary.p95,20);assert.equal(summary.failurePercent,1/12*100);assert.equal(summary.variation,0);
assert.equal(planPercentage(82,100),82);assert.equal(planPercentage(16,20),80);assert.equal(planPercentage(10,12),10/12*100);
assert.equal(planPercentage(50,25),200);assert.equal(planPercentage(0,25),0);assert.equal(planPercentage(null,25),null);assert.equal(planPercentage(10,0),null);
const langs=Object.keys(connectionLocales),titles=new Set(),descs=new Set(),sitemap=await readFile("dist/sitemap.xml","utf8");
assert.equal(langs.length,16);
const path=(slug,l)=>l==="en"?slug==="internet-speed-test"?"/products/test":"/"+slug+"/":"/"+l+"/"+slug+"/";
const htmlEscape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
for(const lang of langs){
 for(const x of Object.values(connectionLocales[lang]))assert(x?.trim().length>0);
 for(const slug of connectionSlugs){
  const d=connectionDetails(slug,lang),p=path(slug,lang),html=await readFile("dist"+p+"index.html","utf8");
  for(const x of Object.values(d))assert(x?.length>5);
  assert(!titles.has(d.title),d.title);titles.add(d.title);assert(!descs.has(d.description),d.description);descs.add(d.description);
  assert(html.includes(htmlEscape(d.title)));assert(html.includes('lang="'+lang+'"'));
  assert(html.includes('rel="canonical" href="https://www.godafe.com'+p+'"'));
  assert(sitemap.includes("<loc>https://www.godafe.com"+p+"</loc>"));
  for(const l of langs)assert(html.includes('hreflang="'+l+'" href="https://www.godafe.com'+path(slug,l)+'"'));
  for(const related of connectionRelated(slug))assert(html.includes('href="'+path(related,lang)+'"'),related);
  for(const [,url] of connectionReferences(slug,lang))assert(html.includes('href="'+url+'"'));
  assert(!/<meta[^>]+noindex/i.test(html));
 }
 const base=await readFile("dist"+path("internet-speed-test",lang).replace(/\/$/,"")+"/index.html","utf8");
 for(const slug of connectionSlugs)assert(base.includes('href="'+path(slug,lang)+'"'));
}
console.log("Verified 12-probe metrics, rate comparisons, "+titles.size+" localized titles/descriptions, canonicals, hreflang, sitemap and related links.");
