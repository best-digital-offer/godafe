import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {localTarget,localCommands,traceRows,signalNoise,lowestChannel,linkRatio} from "../src/localNetworkEngine.mjs";
import {localNetworkSlugs,localNetworkLocales,localNetworkDetails,localNetworkRelated,localNetworkReferences} from "../src/localNetworkCopy.mjs";
import {pingNonresponse} from "../src/networkDiagnosticEngine.mjs";
assert.deepEqual(localTarget(" 192.168.1.1 ",true),{host:"192.168.1.1",version:4});
assert.deepEqual(localTarget("2001:db8::1",true),{host:"2001:db8::1",version:6});
assert.deepEqual(localTarget("EXAMPLE.COM."),{host:"example.com",version:null});
for(const bad of ["","-x","--help","example.com;whoami","a & b","a|b","a\nb","$(whoami)","localhost:443","https://example.com","192.168.1.999","127.1","a..b","a_b","'a'"])assert.equal(localTarget(bad),null,bad);
assert.equal(localTarget("example.com",true),null);
assert.equal(localCommands("ping","2001:db8::1")[1][1],"ping6 -c 20 2001:db8::1");
assert.equal(localCommands("ping","192.168.1.1")[0][1],"ping -n 20 192.168.1.1");
assert.equal(localCommands("trace","example.com")[0][1],"tracert example.com");
assert.equal(localCommands("port","example.com",443)[0][1],"Test-NetConnection -ComputerName example.com -Port 443");
for(const bad of ["",0,-1,65536,22.5,"443; whoami"])assert.equal(localCommands("port","example.com",bad),null);
assert.deepEqual(traceRows("Tracing route to example.com\n  1  <1 ms *  1 ms  192.168.1.1\n  2 * * * Request timed out.\n  3  12 ms  13 ms  11 ms  203.0.113.1\nTrace complete."),[{hop:1,line:"<1 ms *  1 ms  192.168.1.1"},{hop:2,line:"* * * Request timed out."},{hop:3,line:"12 ms  13 ms  11 ms  203.0.113.1"}]);
assert.equal(traceRows("x".repeat(65537)),null);assert.deepEqual(traceRows(""),[]);
assert.equal(pingNonresponse("20","18").percent,10);
assert.equal(signalNoise(-68,-92),24);assert.equal(signalNoise(-95,-90),-5);
for(const bad of ["",1,-151,Infinity])assert.equal(signalNoise(bad,-92),null);
assert.deepEqual(lowestChannel(["35","70","20"]),{value:20,channels:[11]});
assert.deepEqual(lowestChannel(["0","30","0"]),{value:0,channels:[1,11]});
for(const bad of ["",-1,101,Infinity])assert.equal(lowestChannel([bad,30,40]),null);
assert.equal(linkRatio(100,400),25);assert.equal(linkRatio(0,400),0);assert.equal(linkRatio("",400),null);assert.equal(linkRatio(100,0),null);
const langs=Object.keys(localNetworkLocales),titles=new Set(),descs=new Set(),sitemap=await readFile("dist/sitemap.xml","utf8"),origin="https://www.godafe.com";
const path=(slug,lang)=>lang==="en"?slug==="internet-speed-test"?"/products/test":"/"+slug+"/":"/"+lang+"/"+slug+"/";
assert.equal(langs.length,16);
for(const lang of langs){
 for(const label of Object.values(localNetworkLocales[lang]))assert(label?.trim().length>0);
 for(const slug of localNetworkSlugs){
  const d=localNetworkDetails(slug,lang),p=path(slug,lang),html=await readFile("dist"+p+"index.html","utf8");
  for(const v of Object.values(d))assert(v?.length>4);
  assert(!titles.has(d.title));titles.add(d.title);assert(!descs.has(d.description));descs.add(d.description);
  assert(html.includes('lang="'+lang+'"'));assert(html.includes('rel="canonical" href="'+origin+p+'"'));
  assert(sitemap.includes("<loc>"+origin+p+"</loc>"));
  for(const l of langs)assert(html.includes('hreflang="'+l+'" href="'+origin+path(slug,l)+'"'));
  for(const related of localNetworkRelated(slug))assert(html.includes('href="'+path(related,lang)+'"'),related);
  for(const [,url] of localNetworkReferences(slug,lang))assert(html.includes('href="'+url+'"'));
  assert(!/<meta[^>]+noindex/i.test(html));
 }
 const base=await readFile("dist"+path("internet-speed-test",lang).replace(/\/$/,"")+"/index.html","utf8");
 for(const slug of localNetworkSlugs)assert(base.includes('href="'+path(slug,lang)+'"'));
}
console.log("Verified safe local commands, invalid-input handling, traceroute parsing, SNR, channel utilization and ratios, plus "+titles.size+" localized tool pages.");
