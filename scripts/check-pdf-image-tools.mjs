import assert from "node:assert/strict";
import {createCanvas,Image,loadImage,DOMMatrix,ImageData,Path2D} from "@napi-rs/canvas";
import {PDFDocument,rgb} from "pdf-lib";
import JSZip from "jszip";
import {build} from "esbuild";
import {readFile,unlink} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {pageGeometry,selectPdfPages,rasterSize,rasterFilename,checkImagePdfFiles} from "../src/pdfImageCore.mjs";
import {pdfImageLocales,pdfImageCopy,pdfImageDetails,pdfImageSlugs} from "../src/pdfImageCopy.mjs";
import {fileLanguages,filePath} from "../src/fileLocales.mjs";
globalThis.DOMMatrix=DOMMatrix;globalThis.ImageData=ImageData;globalThis.Path2D=Path2D;
globalThis.document={createElement(name){assert.equal(name,"canvas");return createCanvas(1,1);}};
globalThis.Image=class extends Image{set src(value){fetch(value).then(r=>r.arrayBuffer()).then(bytes=>{super.src=Buffer.from(bytes);}).catch(e=>this.onerror?.(e));}};
const opts={size:"a4",orientation:"auto",margin:10};
const g=pageGeometry(500,250,opts);
assert(g.W>g.H);assert.equal(g.width/g.height,2);assert(Math.abs(g.x-10*72/25.4)<1e-8);
assert.equal(pageGeometry(300,600,{size:"letter",orientation:"portrait",margin:0}).W,612);
const fit=pageGeometry(400,200,{size:"fit",orientation:"auto",margin:0});assert.equal(fit.W,300);assert.equal(fit.H,150);
assert.deepEqual(selectPdfPages("٣، ١-٢، ٢",4),[0,1,2]);
assert.deepEqual(selectPdfPages(" ",3),[0,1,2]);
assert.throws(()=>selectPdfPages("",51),/limits/);assert.throws(()=>selectPdfPages("6",5),/rangeError/);assert.throws(()=>selectPdfPages("1",301),/limits/);
assert.deepEqual(rasterSize(612,792,150),{width:1275,height:1650});
assert.equal(rasterFilename("example.pdf",2,"png"),"example-page-002.png");
assert.throws(()=>rasterSize(100000,100000,300),/limits/);
assert.throws(()=>checkImagePdfFiles([]),/limits/);
const tmp=resolve(".pdf-image-test-"+process.pid+".mjs");
try{
 await build({entryPoints:["src/pdfImageConversion.ts"],bundle:true,packages:"external",platform:"node",format:"esm",outfile:tmp,logLevel:"error",plugins:[{name:"worker-url",setup(b){b.onResolve({filter:/pdf\.worker\.min\.mjs\?url$/},()=>({path:"pdf-worker-url",namespace:"worker-url"}));b.onLoad({filter:/.*/,namespace:"worker-url"},()=>({contents:"export default "+JSON.stringify(pathToFileURL(resolve("node_modules/pdfjs-dist/build/pdf.worker.min.mjs")).href),loader:"js"}));}}]});
 const {rasterToPdf,pdfToRaster,countRasterPages}=await import(pathToFileURL(tmp).href);
 function fixture(w,h,color,kind,name){const c=createCanvas(w,h);const g=c.getContext("2d");g.fillStyle=color;g.fillRect(0,0,w,h);const mime=kind==="jpg"?"image/jpeg":"image/png";return new File([c.toBuffer(mime)],name,{type:mime});}
 const a=fixture(120,60,"#ff0000","jpg","a.jpg"),b=fixture(60,120,"#0000ff","jpg","b.jpg");
 const joined=await rasterToPdf([b,a],"jpg",{size:"a4",orientation:"auto",margin:10},90,()=>{});
 assert.equal(joined.pages,2);assert.equal(joined.blob.type,"application/pdf");
 const doc=await PDFDocument.load(await joined.blob.arrayBuffer());assert.equal(doc.getPageCount(),2);
 assert(doc.getPage(0).getWidth()<doc.getPage(0).getHeight());assert(doc.getPage(1).getWidth()>doc.getPage(1).getHeight());
 const png=fixture(80,40,"#00ff00","png","c.png");
 const one=await rasterToPdf([png],"png",{size:"fit",orientation:"auto",margin:0},90,()=>{});
 const pngDoc=await PDFDocument.load(await one.blob.arrayBuffer());assert.equal(pngDoc.getPage(0).getWidth(),60);assert.equal(pngDoc.getPage(0).getHeight(),30);
 await assert.rejects(rasterToPdf([png],"jpg",opts,90,()=>{}),/format/);
 // Render PDF containing colored shapes in actual PDF.js, with pages selected out of order.
 const fixtureDoc=await PDFDocument.create();for(const color of [rgb(1,0,0),rgb(0,1,0),rgb(0,0,1)]){const page=fixtureDoc.addPage([144,72]);page.drawRectangle({x:0,y:0,width:144,height:72,color});}
 const source=new File([await fixtureDoc.save()],"fixture.pdf",{type:"application/pdf"});
 assert.equal(await countRasterPages(source),3);
 const jpg=await pdfToRaster(source,"jpg","3,1",150,90,()=>{});
 assert.equal(jpg.items.length,2);assert.deepEqual(jpg.items.map(x=>x.page),[1,3]);assert(jpg.zip);assert.equal(jpg.items[0].width,300);assert.equal(jpg.items[0].height,150);
 const zip=await JSZip.loadAsync(await jpg.zip.arrayBuffer());assert.deepEqual(Object.keys(zip.files),["fixture-page-001.jpg","fixture-page-003.jpg"]);
 const j=await loadImage(Buffer.from(await jpg.items[0].blob.arrayBuffer()));assert.equal(j.width,300);
 const check=createCanvas(300,150);check.getContext("2d").drawImage(j,0,0);assert(check.getContext("2d").getImageData(150,75,1,1).data[0]>220);
 const pngOut=await pdfToRaster(source,"png","2",72,90,()=>{});assert.equal(pngOut.items.length,1);assert.equal(pngOut.items[0].blob.type,"image/png");assert.equal(pngOut.zip,undefined);
 const raster=await loadImage(Buffer.from(await pngOut.items[0].blob.arrayBuffer()));assert.equal(raster.width,144);const cs=createCanvas(144,72);cs.getContext("2d").drawImage(raster,0,0);assert(cs.getContext("2d").getImageData(70,35,1,1).data[1]>220);
 console.log("Verified PDF generation, page order and orientation, invalid signatures, real PDF.js PNG/JPG render, resolution, selection and ZIP.");
}finally{await unlink(tmp).catch(()=>{});}
assert.deepEqual(pdfImageLocales,fileLanguages);
for(const locale of fileLanguages){
 assert(Object.values(pdfImageCopy(locale)).every(Boolean));
 for(const slug of pdfImageSlugs){const d=pdfImageDetails(slug,locale),html=await readFile("dist"+filePath(slug,locale)+"index.html","utf8");assert(html.includes(d.name.replaceAll("&","&amp;")));assert(html.includes("https://www.godafe.com"+filePath(slug,locale)));assert(html.includes('content="index,follow,max-image-preview:large"'));}
}
console.log("Verified 64 localized PDF/image pages.");
