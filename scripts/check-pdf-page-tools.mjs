import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import JSZip from "jszip";
import {countPdfPages,mergePdfFiles,splitPdf,parsePdfRanges} from "../src/pdfPageTools.mjs";
import {fileLanguages,localFileTool} from "../src/fileLocales.mjs";
import {pdfPageCopy} from "../src/pdfPageCopy.mjs";
import {readFile} from "node:fs/promises";
async function fixture(name,widths){
 const doc=await PDFDocument.create();for(const width of widths)doc.addPage([width,300]);
 return new File([await doc.save()],name,{type:"application/pdf"});
}
async function widths(bytes){return (await PDFDocument.load(bytes)).getPages().map(p=>p.getWidth());}
const a=await fixture("a.pdf",[101,102]),b=await fixture("b.pdf",[201,202,203,204]);
assert.equal(await countPdfPages(a),2);
const merge=await mergePdfFiles([b,a]);assert.deepEqual(await widths(merge.bytes),[201,202,203,204,101,102]);assert.equal(merge.pages,6);
const extract=await splitPdf(b,"extract","4, 1-2, 2");assert.deepEqual(await widths(extract.bytes),[201,202,204]);assert.equal(extract.outputs,1);
const split=await splitPdf(b,"ranges","3-4, 1");const zip=await JSZip.loadAsync(split.bytes);
const names=Object.keys(zip.files);assert.equal(names.length,2);assert.deepEqual(await widths(await zip.file(names[0]).async("uint8array")),[203,204]);assert.deepEqual(await widths(await zip.file(names[1]).async("uint8array")),[201]);
const each=await splitPdf(b,"each");const eachZip=await JSZip.loadAsync(each.bytes);assert.equal(Object.keys(eachZip.files).length,4);assert.equal(each.pages,4);
for(const [i,name] of Object.keys(eachZip.files).entries())assert.deepEqual(await widths(await eachZip.file(name).async("uint8array")),[201+i]);
assert.deepEqual(parsePdfRanges("١، ٣–٤",4),[[0],[2,3]]);assert.deepEqual(parsePdfRanges("१, २-३",4),[[0],[1,2]]);
assert.deepEqual(parsePdfRanges("１、３－４",4),[[0],[2,3]]);
for(const value of ["","0","5","3-1","1,","x","1.5"])assert.throws(()=>parsePdfRanges(value,4),/rangeError/);
await assert.rejects(mergePdfFiles([a]),/needTwo/);
await assert.rejects(splitPdf(b,"ranges","1-6"),/rangeError/);
const original=await b.arrayBuffer();assert.deepEqual(await widths(original),[201,202,203,204]);
for(const locale of fileLanguages){
 const copy=pdfPageCopy(locale);assert(Object.values(copy).every(Boolean),locale);
 if(locale!=="en")assert.notEqual(copy.mergeName,pdfPageCopy("en").mergeName);
 for(const slug of ["pdf-merger","pdf-splitter"]){
  const local=localFileTool([slug,"",""],locale),path="dist/"+(locale==="en"?"":locale+"/")+"file-tools/"+slug+"/index.html";const html=await readFile(path,"utf8");
  assert(html.includes(local.name),locale+" name");
  const guide=slug==="pdf-merger"?copy.mergeGuide:copy.splitGuide;
  assert(html.includes(guide.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;"))||html.includes(guide),locale+" guide");
 }
}
console.log("PDF merge order, extraction, range ZIP, individual ZIP, localized range parsing, failure cases and 32 localized pages verified.");
