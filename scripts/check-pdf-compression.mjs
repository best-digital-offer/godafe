// Run with node after npm install. Tests real PDF serialization and byte limits
// using a canvas adapter backed by pdfjs-dist's optional Node canvas dependency.
import assert from "node:assert/strict";
import {createCanvas} from "@napi-rs/canvas";
import {PDFDocument} from "pdf-lib";
import {compressRenderedPages,targetBytesFromKB,originalResult,pdfTargetPresets} from "../src/pdfCompression.mjs";
import {pdfCompressionCopy} from "../src/pdfCompressionCopy.mjs";
import {fileLanguages,localFileTool,filePath} from "../src/fileLocales.mjs";
import {readFile} from "node:fs/promises";
assert.equal(targetBytesFromKB("200"),200000);
assert.equal(targetBytesFromKB("1000"),1000000);
assert.equal(targetBytesFromKB(""),null);
for(const x of [-1,0,9,10.5,25601,"Infinity","xyz"])assert.throws(()=>targetBytesFromKB(x),RangeError);
const c=createCanvas(1100,1500),g=c.getContext("2d");
// Synthetic detailed page, not private content, with deterministic pseudorandom pixels.
const pixels=g.createImageData(c.width,c.height);
let seed=41;
for(let i=0;i<pixels.data.length;i+=4){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels.data[i]=seed&255;pixels.data[i+1]=(seed>>>8)&255;pixels.data[i+2]=(seed>>>16)&255;pixels.data[i+3]=255;
}
g.putImageData(pixels,0,0);
g.fillStyle="white";g.fillRect(35,35,1030,120);
g.fillStyle="black";g.font="40px sans-serif";g.fillText("Godafe synthetic PDF fixture",70,105);
const pages=[{canvas:c,widthPt:595.28,heightPt:841.89},{canvas:c,widthPt:841.89,heightPt:595.28}];
const original=await PDFDocument.create();
const image=await original.embedPng(c.toBuffer("image/png"));
for(const {widthPt,heightPt} of pages){const p=original.addPage([widthPt,heightPt]);p.drawImage(image,{x:0,y:0,width:widthPt,height:heightPt});}
const source=new Blob([await original.save()],{type:"application/pdf"});
const encode=async(p,scale,quality)=>{
 const dest=createCanvas(Math.max(1,Math.round(p.canvas.width*scale)),Math.max(1,Math.round(p.canvas.height*scale)));
 dest.getContext("2d").drawImage(p.canvas,0,0,dest.width,dest.height);
 return new Uint8Array(dest.toBuffer("image/jpeg",Math.round(quality*100)));
};
for(const kb of [null,1000,500,200,150,100,50,10]){
 const limit=kb===null?null:targetBytesFromKB(kb);
 const r=await compressRenderedPages(source,pages,limit,encode);
 assert(r.blob.size<=source.size);
 if(kb===500||kb===200||kb===150||kb===100)assert(r.targetMet,`Synthetic sample should achieve ${kb} KB`);
 if(limit!==null)assert.equal(r.targetMet,r.blob.size<=limit);
 const d=await PDFDocument.load(await r.blob.arrayBuffer());
 assert.equal(d.getPageCount(),2);
 for(let i=0;i<2;i++){const p=d.getPage(i).getSize();assert(Math.abs(p.width-pages[i].widthPt)<.01&&Math.abs(p.height-pages[i].heightPt)<.01);}
 console.log(kb===null?"Auto":kb+" KB",source.size,"->",r.blob.size,r.targetMet);
}
const tiny=new Blob([await (await PDFDocument.create()).save()],{type:"application/pdf"});
const noChange=await compressRenderedPages(tiny,pages,10000,encode);
assert.equal(noChange.blob,tiny);assert.equal(noChange.original,true);
assert.equal(originalResult(tiny,10000).targetMet,true);
assert.equal(pdfTargetPresets.length,8);
for(const locale of fileLanguages){
 const copy=pdfCompressionCopy(locale);
 assert(copy.description.includes("100")&&copy.how&&copy.answer&&copy.met&&copy.miss);
 const page=await readFile("dist"+filePath("pdf-compressor",locale)+"index.html","utf8");
 assert(page.includes("200 KB")||page.includes("200 Ko")||page.includes("200 КБ")||page.includes("200 kt"));
 assert(page.includes(copy.howTitle.replaceAll("&","&amp;").replaceAll("'","&#39;"))||page.includes(copy.howTitle),"Missing localized guidance: "+locale);
 const tool=localFileTool(["pdf-compressor","PDF Compressor","Reduce PDF size"],locale);
 assert.equal(tool.description,copy.description);
}
console.log("Verified compression byte limits, original preservation, two page sizes/orientations and localized guides.");
