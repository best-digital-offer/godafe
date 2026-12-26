import {PDFDocument,rgb} from "pdf-lib";
import JSZip from "jszip";
import {parsePdfRanges} from "./pdfPageTools.mjs";
const MB=1024*1024;
export const PDF_IMAGE_LIMITS={file:25*MB,total:80*MB,images:30,pdfPages:300,selected:50,pagePixels:16_000_000,totalPixels:100_000_000,output:80*MB};
export const RESOLUTIONS=[72,150,200,300];
export function checkImagePdfFiles(files,max=PDF_IMAGE_LIMITS.images){
 if(!files.length||files.length>max||files.some(f=>!f.size||f.size>PDF_IMAGE_LIMITS.file)||files.reduce((a,f)=>a+f.size,0)>PDF_IMAGE_LIMITS.total)throw Error("limits");
}
export function selectPdfPages(range,total){
 if(!Number.isInteger(total)||total<1||total>PDF_IMAGE_LIMITS.pdfPages)throw Error("limits");
 const pages=range.trim()?[...new Set(parsePdfRanges(range,total).flat())].sort((a,b)=>a-b):Array.from({length:total},(_,i)=>i);
 if(pages.length>PDF_IMAGE_LIMITS.selected)throw Error("limits");
 return pages;
}
export function pageGeometry(w,h,{size,orientation,margin}){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||!["fit","a4","letter"].includes(size)||!["auto","portrait","landscape"].includes(orientation)||![0,10,20].includes(margin))throw Error("layout");
 const pad=margin*72/25.4;
 // Fit: 96 image pixels per inch before any safety downscale; fixed paper fits proportionally.
 let W,H;
 if(size==="fit"){
   const scale=Math.min(.75,(14400-2*pad)/Math.max(w,h));
   W=w*scale+2*pad;H=h*scale+2*pad;
 }else{
   [W,H]=size==="a4"?[210*72/25.4,297*72/25.4]:[612,792];
   if(orientation==="landscape"||(orientation==="auto"&&w>h))[W,H]=[H,W];
 }
 const scale=Math.min((W-2*pad)/w,(H-2*pad)/h);
 const width=w*scale,height=h*scale;
 return {W,H,x:(W-width)/2,y:(H-height)/2,width,height};
}
export async function createImagePdf(files,options,prepare,onProgress=()=>{}){
 checkImagePdfFiles(files);
 const doc=await PDFDocument.create();
 let pixels=0,total=0;
 for(let i=0;i<files.length;i++){
  onProgress(i+1,files.length);
  const {bytes,kind,width,height}=await prepare(files[i],i);
  if(!["jpg","png"].includes(kind)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>PDF_IMAGE_LIMITS.pagePixels)throw Error("limits");
  pixels+=width*height;total+=bytes.length;
  if(pixels>PDF_IMAGE_LIMITS.totalPixels||total>PDF_IMAGE_LIMITS.output)throw Error("limits");
  const img=kind==="jpg"?await doc.embedJpg(bytes):await doc.embedPng(bytes);
  if(img.width!==width||img.height!==height)throw Error("format");
  const g=pageGeometry(width,height,options),p=doc.addPage([g.W,g.H]);
  p.drawRectangle({x:0,y:0,width:g.W,height:g.H,color:rgb(1,1,1)});
  p.drawImage(img,{x:g.x,y:g.y,width:g.width,height:g.height});
 }
 const bytes=await doc.save({useObjectStreams:true});
 if(bytes.length>PDF_IMAGE_LIMITS.output)throw Error("limits");
 return {bytes,pages:files.length};
}
export function rasterSize(width,height,dpi){
 if(!RESOLUTIONS.includes(dpi)||!Number.isFinite(width)||!Number.isFinite(height))throw Error("layout");
 const w=Math.ceil(width*dpi/72),h=Math.ceil(height*dpi/72);
 if(w<1||h<1||w*h>PDF_IMAGE_LIMITS.pagePixels)throw Error("limits");
 return {width:w,height:h};
}
export function rasterFilename(name,page,kind){
 const base=(name||"document").replace(/\.pdf$/i,"").replace(/[\\/:*?"<>|]/g,"_").slice(0,100)||"document";
 return base+"-page-"+String(page).padStart(3,"0")+"."+kind;
}
export async function zipRasterFiles(items){
 if(!items.length||items.length>PDF_IMAGE_LIMITS.selected||items.reduce((a,i)=>a+i.blob.size,0)>PDF_IMAGE_LIMITS.output)throw Error("limits");
 const zip=new JSZip();
 for(const i of items)zip.file(i.name,await i.blob.arrayBuffer());
 return zip.generateAsync({type:"blob",compression:"STORE"});
}
