import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {fileUnits,rateUnits,transferSeconds,requiredMbps,convertRate} from "../src/networkCalcEngine.mjs";
import {networkCalculatorSlugs,networkCalcLocales,networkCalcDetails} from "../src/networkCalcCopy.mjs";
assert.equal(transferSeconds(2,"GB",100,"Mbps"),160);
assert.equal(transferSeconds(2,"GB",20,"Mbps"),800);
assert.equal(transferSeconds(1,"GiB",1,"MB/s"),1073.741824);
assert.equal(transferSeconds(1,"GB",1,"Gbps"),8);
assert.equal(requiredMbps(2,"GB",5,"minutes"),16000/300);
assert.equal(requiredMbps(2,"GB",1,"hours"),16000/3600);
assert.equal(convertRate(100,"Mbps","MB/s"),12.5);
assert.equal(convertRate(12.5,"MB/s","Mbps"),100);
for(const [k,v] of Object.entries(rateUnits))assert.equal(convertRate(1,k,"Mbps"),v/1e6);
for(const [k,v] of Object.entries(fileUnits))assert.equal(transferSeconds(1,k,1,"MB/s"),v/1e6);
for(const bad of [0,-1,Infinity,"","abc",NaN]){assert.equal(transferSeconds(1,"GB",bad,"Mbps"),null);assert.equal(requiredMbps(bad,"GB",5,"minutes"),null);assert.equal(convertRate(bad,"Mbps","MB/s"),null);}
assert.equal(convertRate(1,"__proto__","MB/s"),null);
const origin="https://www.godafe.com";
const route=(slug,lang)=>lang==="en"?(slug==="internet-speed-test"?"/products/test":`/${slug}/`):`/${lang}/${slug}/`;
const sitemap=await readFile("dist/sitemap.xml","utf8");
let checked=0;
for(const [lang,c] of Object.entries(networkCalcLocales)){
 assert.equal(Object.values(c).filter(Boolean).length,30);
 for(const slug of networkCalculatorSlugs){
  const d=networkCalcDetails(slug,lang); assert(d.title&&d.description&&d.method&&d.example);
  const p=route(slug,lang),html=await readFile(`dist${p}index.html`,"utf8");
  assert(html.includes(`<html lang="${lang}"`));
  assert(html.includes(`<link rel="canonical" href="${origin+p}"`));
  assert(sitemap.includes(`<loc>${origin+p}</loc>`));
  for(const other of Object.keys(networkCalcLocales)){
   assert(html.includes(`hreflang="${other}" href="${origin+route(slug,other)}"`));
  }
  for(const related of networkCalculatorSlugs.filter(x=>x!==slug))assert(html.includes(`href="${route(related,lang)}"`));
  assert(html.includes(`href="${route("internet-speed-test",lang)}"`));
  assert(!html.includes("undefined"));checked++;
 }
 const speed=await readFile(`dist${route("internet-speed-test",lang).replace(/\/$/,"")}/index.html`,"utf8");
 for(const slug of networkCalculatorSlugs)assert(speed.includes(`href="${route(slug,lang)}"`));
}
console.log(`Verified conversion arithmetic, invalid inputs, canonical paths, reciprocal hreflang, sitemap entries and contextual links for ${checked} localized calculator pages.`);
