import { readdir, readFile, writeFile } from "node:fs/promises";
import { renderRoute } from "../.ssr-build/prerender-entry.js";

{
  const files = async dir => (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?files(dir+"/"+e.name):e.name==="index.html"?[dir+"/"+e.name]:[]))).flat();
  let count=0;
  for (const file of await files("dist")) {
    const html = await readFile(file,"utf8");
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (!canonical) throw new Error("Missing canonical in "+file);
    const pathname = new URL(canonical).pathname;
    const rootStart=html.indexOf('<div id="root">');
    const rootEnd=html.lastIndexOf("</div>",html.indexOf("<noscript>"))+6;
    if(rootStart<0||rootEnd<=rootStart) throw new Error("Missing root in "+file);
    const rendered=await renderRoute(pathname);
    if(!rendered.includes("<h1")) throw new Error("Missing rendered heading "+pathname);
    const next=html.slice(0,rootStart)+'<div id="root" data-rendered="app">'+rendered+'</div>'+html.slice(rootEnd);
    await writeFile(file,next);
    count++;
  }
  console.log("Rendered the actual interactive UI into "+count+" static pages.");
}
