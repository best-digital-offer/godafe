import {readdir,readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const files=async dir=>(await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?files(dir+"/"+e.name):e.name==="index.html"?[dir+"/"+e.name]:[]))).flat();
let count=0;
for(const file of await files("dist")){
 const html=await readFile(file,"utf8");
 assert(html.includes('<div id="root" data-rendered="app">'),file+" static app markup");
 const body=html.slice(html.indexOf('<div id="root"'));
 assert(body.includes("<header")&&body.includes("<main")&&body.includes("<footer"),file+" complete layout");
 assert.equal((body.match(/<h1(?:\s|>)/g)||[]).length,1,file+" exactly one heading");
 assert(!body.includes(">Page not found</h1>"),file+" unexpected missing page");
 count++;
}
const home=await readFile("dist/index.html","utf8");
assert(home.includes("Start Test")||home.includes("Start test"),"homepage speed test is already rendered");
assert(!home.includes("<canvas"),"3D is opt-in");
assert(home.includes("id=\"speed-test\""),"initial hero layout");
console.log("Verified complete first-paint UI and one heading on "+count+" static pages.");
