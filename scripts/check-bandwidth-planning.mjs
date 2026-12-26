import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {transferVolume,transferSeconds,requiredMbps,activityPlan} from "../src/networkCalcEngine.mjs";
import {planningSlugs,planningDetails,planningLocales,planningReferences} from "../src/bandwidthPlanningCopy.mjs";
import {networkCalculatorSlugs} from "../src/networkCalcCopy.mjs";
assert.equal(transferVolume(80,"Mbps",10,"minutes","GB"),6);
assert.equal(transferVolume(8,"Mbps",1,"seconds","MB"),1);
assert.equal(transferVolume(1,"MB/s",1,"hours","MB"),3600);
assert.equal(transferVolume(1,"MB/s",1073.741824,"seconds","GiB"),1);
assert.equal(transferSeconds(50,"GB",100,"Mbps"),4000);
assert.equal(transferSeconds(50,"GiB",100,"Mbps"),4294.967296);
assert.equal(requiredMbps(6,"GB",10,"minutes"),80);
for(const bad of ["",0,-1,Infinity,"abc"]){assert.equal(transferVolume(bad,"Mbps",1,"minutes","GB"),null);assert.equal(transferVolume(80,"Mbps",bad,"minutes","GB"),null);}
assert.equal(transferVolume(80,"__proto__",1,"minutes","GB"),null);
const row=(count,down,up)=>({count,down,up});
assert.deepEqual(activityPlan([row(0,3,0),row(2,5,0),row(1,15,0)],20),{down:25,up:0,totalDown:30,totalUp:0});
assert.deepEqual(activityPlan([row(2,3,3),row(1,5,0)],0),{down:11,up:6,totalDown:11,totalUp:6});
const gaming=activityPlan([row(1,25,2),row(1,5,1)],20);assert.equal(gaming.totalDown,36);assert(Math.abs(gaming.totalUp-3.6)<1e-10);
assert.deepEqual(activityPlan([row(0,"","")],20),{down:0,up:0,totalDown:0,totalUp:0});
for(const bad of ["",-1,Infinity,1001])assert.equal(activityPlan([row(1,5,0)],bad),null);
for(const bad of ["",-1,0.5,10001,Infinity])assert.equal(activityPlan([row(bad,5,0)],20),null);
assert.equal(activityPlan([row(1,-1,0)],20),null);assert.equal(activityPlan([row(1,5,"")],20),null);
const langs=Object.keys(planningLocales),titles=new Set(),descs=new Set(),sitemap=await readFile("dist/sitemap.xml","utf8"),origin="https://www.godafe.com";
const path=(s,l)=>l==="en"?s==="internet-speed-test"?"/products/test":"/"+s+"/":"/"+l+"/"+s+"/";
assert.equal(langs.length,16);assert.equal(networkCalculatorSlugs.length,9);
for(const lang of langs){
 assert.equal(Object.keys(planningLocales[lang]).length,21);
 for(const v of Object.values(planningLocales[lang]))assert(v?.trim().length>0);
 for(const slug of planningSlugs){
  const d=planningDetails(slug,lang),p=path(slug,lang),html=await readFile("dist"+p+"index.html","utf8");
  for(const v of Object.values(d))assert(v?.length>3);
  assert(!titles.has(d.title));titles.add(d.title);assert(!descs.has(d.description));descs.add(d.description);
  assert(html.includes('lang="'+lang+'"'));
  assert(html.includes('rel="canonical" href="'+origin+p+'"'));
  assert(sitemap.includes("<loc>"+origin+p+"</loc>"));
  for(const l of langs)assert(html.includes('hreflang="'+l+'" href="'+origin+path(slug,l)+'"'));
  for(const related of networkCalculatorSlugs.filter(x=>x!==slug))assert(html.includes('href="'+path(related,lang)+'"'));
  for(const [,url] of planningReferences(slug))assert(html.includes('href="'+url.replaceAll("&","&amp;")+'"'));
  assert(!/<meta[^>]+noindex/i.test(html));
 }
}
console.log("Verified data-volume conversion, binary units, simultaneous activity and headroom calculations, and "+titles.size+" localized planning pages.");
