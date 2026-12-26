import {canvas,canvasBlob,ctx,stem} from "./fileEngineCommon";
import {decodeImage} from "./fileImageEngine";
import {PDF_IMAGE_LIMITS,checkImagePdfFiles,createImagePdf,selectPdfPages,rasterSize,rasterFilename,zipRasterFiles} from "./pdfImageCore.mjs";
import type {ImagePdfOptions} from "./pdfImageCore.mjs";
export type RasterItem={name:string;blob:Blob;width:number;height:number;page:number};
async function openPdf(file:File){
 checkImagePdfFiles([file],1);
 const pdfjs=await import("pdfjs-dist");
 const {default:worker}=await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
 pdfjs.GlobalWorkerOptions.workerSrc=worker;
 const task=pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true});
 try{return await task.promise;}catch(e){await task.destroy();throw e;}
}
export async function countRasterPages(file:File){
 const doc=await openPdf(file);
 try{if(doc.numPages<1||doc.numPages>PDF_IMAGE_LIMITS.pdfPages)throw Error("limits");return doc.numPages;}finally{await doc.destroy();}
}
export async function pdfToRaster(file:File,kind:"jpg"|"png",range:string,dpi:number,quality:number,progress:(i:number,total:number)=>void){
 const doc=await openPdf(file);const items:RasterItem[]=[];let pixels=0,output=0;
 try{
  const indices=selectPdfPages(range,doc.numPages);
  for(let i=0;i<indices.length;i++){
   progress(i+1,indices.length);
   const page=await doc.getPage(indices[i]+1);
   let c:HTMLCanvasElement|null=null;
   try{
    const base=page.getViewport({scale:1}),dimensions=rasterSize(base.width,base.height,dpi);
    pixels+=dimensions.width*dimensions.height;if(pixels>PDF_IMAGE_LIMITS.totalPixels)throw Error("limits");
    c=canvas(dimensions.width,dimensions.height);
    const viewport=page.getViewport({scale:dpi/72});
    await page.render({canvasContext:ctx(c),viewport,background:"#fff"}).promise;
    const mime=kind==="jpg"?"image/jpeg":"image/png",blob=await canvasBlob(c,mime,Math.max(.3,Math.min(1,quality/100)));
    output+=blob.size;if(output>PDF_IMAGE_LIMITS.output)throw Error("limits");
    items.push({name:rasterFilename(file.name,indices[i]+1,kind),blob,...dimensions,page:indices[i]+1});
   }finally{if(c)c.width=c.height=0;page.cleanup();}
  }
  return {items,zip:items.length>1?await zipRasterFiles(items):undefined};
 }finally{await doc.destroy();}
}
async function validPhoto(file:File,kind:"jpg"|"png"){
 const b=new Uint8Array(await file.slice(0,8).arrayBuffer());
 return kind==="jpg"?b[0]===255&&b[1]===216&&b[2]===255:b.length===8&&[137,80,78,71,13,10,26,10].every((x,i)=>x===b[i]);
}
export async function rasterToPdf(files:File[],kind:"jpg"|"png",options:ImagePdfOptions,quality:number,progress:(i:number,total:number)=>void){
 const result=await createImagePdf(files,options,async f=>{
  if(!await validPhoto(f,kind))throw Error("format");
  const c=await decodeImage(f,f.name),width=c.width,height=c.height;
  try{
   if(width*height>PDF_IMAGE_LIMITS.pagePixels)throw Error("limits");
   const b=await canvasBlob(c,kind==="jpg"?"image/jpeg":"image/png",Math.max(.3,Math.min(1,quality/100)));
   return {bytes:new Uint8Array(await b.arrayBuffer()),kind,width,height};
  }finally{c.width=c.height=0;}
 },progress);
 return {blob:new Blob([new Uint8Array(result.bytes)],{type:"application/pdf"}),name:(files.length===1?stem(files[0].name).replace(/[\\/:*?"<>|]/g,"_").slice(0,100):"godafe-images")+".pdf",pages:result.pages};
}
