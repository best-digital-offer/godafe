// Run after build; exercises actual JPEG, WebP and PNG codecs using a Node canvas
// adapter, file signatures, JFIF byte preservation, ZIPs, and all localized pages.
// HEIC/HEIF decoding depends on browser support or heic2any and requires a browser smoke test.
import assert from "node:assert/strict";
import {createCanvas,Image,loadImage} from "@napi-rs/canvas";
import {build} from "esbuild";
import {readFile,unlink} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import JSZip from "jszip";
import {fileLanguages,filePath,localFileTool} from "../src/fileLocales.mjs";
import {photoCopy,photoDetails,photoSlugs} from "../src/photoCopy.mjs";

globalThis.document={createElement(name){assert.equal(name,"canvas");return createCanvas(1,1);}};
globalThis.Image=class extends Image {
 set src(value){fetch(value).then(r=>r.arrayBuffer()).then(bytes=>{super.src=Buffer.from(bytes);}).catch(e=>this.onerror?.(e));}
};
const tmp=resolve(".photo-test-"+process.pid+".mjs");
try{
 await build({entryPoints:["src/photoConversion.ts"],bundle:true,packages:"external",platform:"node",format:"esm",outfile:tmp,logLevel:"error"});
 const {convertPhoto,checkPhotoFiles,validPhotoSource,uniquePhotoName,photoZip}=await import(pathToFileURL(tmp).href);
 const c=createCanvas(64,48),g=c.getContext("2d");
 g.fillStyle="#ff0000";g.fillRect(0,0,32,48); // other half remains transparent
 const webp=new File([c.toBuffer("image/webp")],"test.webp",{type:"image/webp"});
 const jfif=new File([c.toBuffer("image/jpeg")],"test.jfif",{type:"image/jpeg"});
 const jpg=new File([await jfif.arrayBuffer()],"test.jpg",{type:"image/jpeg"});
 const bad=new File(["incorrect"],"bad.webp");
 assert.equal(await validPhotoSource(webp,"webp"),true);
 assert.equal(await validPhotoSource(jfif,"jfif"),true);
 assert.equal(await validPhotoSource(bad,"webp"),false);
 assert.equal(await validPhotoSource(webp,"heic"),false);
 const heicHeader=Uint8Array.from([0,0,0,24,102,116,121,112,104,101,105,99,0,0,0,0,109,105,102,49,104,101,105,99]);
 assert.equal(await validPhotoSource(new Blob([heicHeader]),"heic"),true);
 const h=heicHeader.slice();h.set([97,118,105,102],8);assert.equal(await validPhotoSource(new Blob([h]),"heic"),false);
 const preserved=await convertPhoto(jfif,"jfif","jpg",90,true);
 assert.equal(preserved.preserved,true);
 assert.deepEqual(new Uint8Array(await preserved.blob.arrayBuffer()),new Uint8Array(await jfif.arrayBuffer()));
 assert.equal(preserved.name,"test.jpg");
 const jpeg=await convertPhoto(webp,"webp","jpg",90);
 const png=await convertPhoto(webp,"webp","png",90);
 const newWebp=await convertPhoto(jpg,"jpg","webp",75);
 const reencoded=await convertPhoto(jfif,"jfif","jpg",70,false);
 for(const result of [preserved,jpeg,png,newWebp,reencoded]){assert.equal(result.width,64);assert.equal(result.height,48);assert(result.blob.size>0);}
 for(const [result,mime] of [[jpeg,"image/jpeg"],[png,"image/png"],[newWebp,"image/webp"]])assert.equal(result.blob.type,mime);
 const pngCanvas=createCanvas(64,48),pg=pngCanvas.getContext("2d");
 pg.drawImage(await loadImage(Buffer.from(await png.blob.arrayBuffer())),0,0);assert.equal(pg.getImageData(60,20,1,1).data[3],0);
 const jpgCanvas=createCanvas(64,48),jg=jpgCanvas.getContext("2d");jg.drawImage(await loadImage(Buffer.from(await jpeg.blob.arrayBuffer())),0,0);const px=jg.getImageData(60,20,1,1).data;assert(px[0]>235&&px[1]>235&&px[2]>235);
 await assert.rejects(convertPhoto(bad,"webp","png",90),/format/);
 assert.throws(()=>checkPhotoFiles([]),/limits/);
 assert.throws(()=>checkPhotoFiles(Array(31).fill(jpg)),/limits/);
 const used=new Set();assert.equal(uniquePhotoName("P.jpg",used),"P.jpg");assert.equal(uniquePhotoName("p.jpg",used),"p-2.jpg");assert.equal(uniquePhotoName("P-2.jpg",used),"P-2-2.jpg");
 const zip=await JSZip.loadAsync(await (await photoZip([jpeg,preserved,reencoded])).arrayBuffer());
 assert.equal(Object.keys(zip.files).length,3);
 assert(Object.keys(zip.files).includes("test-2.jpg"));
 const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
 let count=0;
 for(const locale of fileLanguages){
  const c=photoCopy(locale);assert(Object.values(c).every(Boolean),locale);
  for(const slug of photoSlugs){
   const p=photoDetails(slug,locale),d=localFileTool([slug,"",""],locale);
   assert.equal(p.name,d.name);assert.equal(d.title,p.title+" | Godafe");
   const html=(await readFile("dist"+filePath(slug,locale)+"index.html","utf8")).replaceAll("&#x27;","&#39;");
   for(const value of [p.name,p.title,p.description,p.guide,p.note])assert(html.includes(value)||html.includes(esc(value)),locale+" "+slug+" "+value.slice(0,50));
   count++;
  }
 }
 console.log("Photo checks:",count,"localized pages; JPEG/WebP/PNG output, transparency, white background, JFIF identical bytes, ZIP naming, invalid signatures and file limits.");
}finally{await unlink(tmp).catch(()=>{});}
