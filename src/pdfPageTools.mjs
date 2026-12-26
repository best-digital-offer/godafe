import {PDFDocument} from "pdf-lib";
import JSZip from "jszip";

const MB=1024*1024;
export const PDF_PAGE_LIMITS={files:30,fileBytes:25*MB,totalBytes:80*MB,pages:300,outputs:100,ranges:30};
function fail(code){throw new Error(code);}
function validate(files){
 if(!files.length||files.length>PDF_PAGE_LIMITS.files||files.some(f=>!f.size||f.size>PDF_PAGE_LIMITS.fileBytes)||files.reduce((sum,f)=>sum+f.size,0)>PDF_PAGE_LIMITS.totalBytes)fail("limits");
}
async function load(file){
 const doc=await PDFDocument.load(await file.arrayBuffer());
 if(!doc.getPageCount()||doc.getPageCount()>PDF_PAGE_LIMITS.pages)fail("limits");
 return doc;
}
export async function countPdfPages(file){validate([file]);return (await load(file)).getPageCount();}
function normalize(value){
 return value.normalize("NFKC").replace(/[٠-٩۰-۹०-९]/g,c=>String(c.charCodeAt(0)-(/[٠-٩]/.test(c)?0x660:/[۰-۹]/.test(c)?0x6F0:0x966))).replace(/[、،，]/g,",").replace(/[–—−]/g,"-");
}
export function parsePdfRanges(value,total){
 const parts=normalize(value).trim().split(",");
 if(!value.trim()||parts.length>PDF_PAGE_LIMITS.ranges)fail("rangeError");
 return parts.map(part=>{
  const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!m)fail("rangeError");
  const first=Number(m[1]),last=Number(m[2]??m[1]);
  if(first<1||last<first||last>total)fail("rangeError");
  return Array.from({length:last-first+1},(_,i)=>first+i-1);
 });
}
async function makePdf(doc,indices){
 const out=await PDFDocument.create();
 const copied=await out.copyPages(doc,indices);
 for(const page of copied)out.addPage(page);
 return out.save();
}
export async function mergePdfFiles(files){
 validate(files);
 if(files.length<2)fail("needTwo");
 const out=await PDFDocument.create();
 for(const file of files){
  const doc=await load(file);
  if(out.getPageCount()+doc.getPageCount()>PDF_PAGE_LIMITS.pages)fail("limits");
  for(const page of await out.copyPages(doc,doc.getPageIndices()))out.addPage(page);
 }
 return {bytes:await out.save(),name:"merged.pdf",mime:"application/pdf",pages:out.getPageCount(),outputs:1};
}
export async function splitPdf(file,mode,value=""){
 validate([file]);const doc=await load(file),total=doc.getPageCount();
 if(!["extract","ranges","each"].includes(mode))fail("rangeError");
 if(mode==="each"&&total>PDF_PAGE_LIMITS.outputs)fail("limits");
 const ranges=mode==="each"?doc.getPageIndices().map(i=>[i]):parsePdfRanges(value,total);
 const base=(file.name||"document").replace(/\.pdf$/i,"").replace(/[\\/:*?"<>|]/g,"_").slice(0,100)||"document";
 if(mode==="extract"){
  const indices=[...new Set(ranges.flat())].sort((a,b)=>a-b);
  return {bytes:await makePdf(doc,indices),name:base+"-extracted.pdf",mime:"application/pdf",pages:indices.length,outputs:1};
 }
 const pages=ranges.reduce((sum,items)=>sum+items.length,0);
 if(pages>PDF_PAGE_LIMITS.pages)fail("limits");
 const zip=new JSZip();
 for(let i=0;i<ranges.length;i++){
  const items=ranges[i];
  zip.file(base+"-"+String(i+1).padStart(3,"0")+"-pages-"+(items[0]+1)+(items.length>1?"-"+(items.at(-1)+1):"")+".pdf",await makePdf(doc,items));
 }
 return {bytes:await zip.generateAsync({type:"uint8array",compression:"STORE"}),name:base+"-split.zip",mime:"application/zip",pages,outputs:ranges.length};
}
