import {canvas,ctx,canvasBlob,out,zipped,stem,flatten,Output,b64} from "./fileEngineCommon";
import {makeDocx,makeXlsx} from "./fileDocumentEngine";
import {decodeImage} from "./fileImageEngine";
import {compressRenderedPages,originalResult,type CompressionResult} from "./pdfCompression.mjs";

async function getPdf(file:File){
  const pdfjs=await import("pdfjs-dist");const {default:worker}=await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc=worker;
  return pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,disableFontFace:false,useSystemFonts:true}).promise;
}
export async function pdfPages(file:File,scale=1.5):Promise<HTMLCanvasElement[]>{
  const doc=await getPdf(file);try{if(doc.numPages>50)throw new Error("This local rendering tool supports up to 50 PDF pages.");const pages:HTMLCanvasElement[]=[];let pixels=0;
  for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),v=p.getViewport({scale});pixels+=v.width*v.height;if(pixels>70_000_000)throw new Error("PDF rendering exceeds the browser memory limit.");const c=canvas(Math.ceil(v.width),Math.ceil(v.height));await p.render({canvasContext:ctx(c),viewport:v}).promise;pages.push(c);p.cleanup();}return pages;}finally{await doc.destroy();}
}
// Rasterizes locally, keeping original PDF page proportions and physical dimensions.
export async function compressPdf(file:File,targetBytes:number|null,onProgress?:(stage:"render"|"encode",current:number,total:number)=>void):Promise<CompressionResult>{
  if(file.size>25*1024*1024)throw new Error("Limit: 25 MB per file.");
  if(targetBytes!==null&&(!Number.isSafeInteger(targetBytes)||targetBytes<10000||targetBytes>25600000))throw new Error("Invalid target size.");
  const doc=await getPdf(file),pages:{canvas:HTMLCanvasElement;widthPt:number;heightPt:number}[]=[];
  try{
    if(doc.numPages<1||doc.numPages>50)throw new Error("This local rendering tool supports 1–50 PDF pages.");
    // If an already-small PDF parses, keep the original instead of damaging quality.
    if(targetBytes!==null&&file.size<=targetBytes)return originalResult(file,targetBytes);
    for(let i=1;i<=doc.numPages;i++){
      onProgress?.("render",i,doc.numPages);
      const p=await doc.getPage(i);
      try{
        const base=p.getViewport({scale:1});
        const scale=Math.min(1.5,1800/Math.max(base.width,base.height),Math.sqrt(36_000_000/(doc.numPages*base.width*base.height)));
        const v=p.getViewport({scale});
        const c=canvas(Math.max(1,Math.ceil(v.width)),Math.max(1,Math.ceil(v.height)));
        pages.push({canvas:c,widthPt:base.width,heightPt:base.height});
        await p.render({canvasContext:ctx(c),viewport:v,background:"#fff"}).promise;
      }finally{p.cleanup();}
    }
    return await compressRenderedPages(file,pages,targetBytes,async(page,factor,quality)=>{
      const source=page.canvas;
      const scaled=canvas(Math.max(1,Math.round(source.width*factor)),Math.max(1,Math.round(source.height*factor)));
      try{
        const context=ctx(scaled);
        context.fillStyle="#fff";context.fillRect(0,0,scaled.width,scaled.height);
        context.drawImage(source,0,0,scaled.width,scaled.height);
        return new Uint8Array(await (await canvasBlob(scaled,"image/jpeg",quality)).arrayBuffer());
      }finally{scaled.width=scaled.height=1;}
    },(i,total)=>onProgress?.("encode",i,total));
  }finally{
    for(const p of pages)p.canvas.width=p.canvas.height=1;
    await doc.destroy();
  }
}
async function extractPdf(file:File):Promise<string[][]>{
  const doc=await getPdf(file);try{if(doc.numPages>100)throw new Error("This tool supports up to 100 pages.");const rows:string[][]=[];
    for(let p=1;p<=doc.numPages;p++){const page=await doc.getPage(p),content=await page.getTextContent();const groups=new Map<number,{x:number;w:number;s:string}[]>();
      for(const i of content.items){if(!("str" in i)||!i.str.trim())continue;const y=Math.round(i.transform[5]/3)*3;const list=groups.get(y)||[];list.push({x:i.transform[4],w:i.width,s:i.str});groups.set(y,list);}
      for(const [,list] of [...groups].sort((a,b)=>b[0]-a[0])){list.sort((a,b)=>a.x-b.x);const row:string[]=[];let last=-Infinity;for(const t of list){if(t.x-last>14||!row.length)row.push(t.s.trim());else row[row.length-1]+=" "+t.s.trim();last=t.x+t.w;}rows.push(row);}
    }
    if(!rows.some(r=>r.join("").trim()))throw new Error("No embedded text found. Scanned or image-only PDFs need OCR.");return rows;
  }finally{await doc.destroy();}
}
export async function imageSlides(files:File[],name:string):Promise<Output>{
  const PptxGenJS=(await import("pptxgenjs")).default,pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";
  for(const f of files){const c=await decodeImage(f,f.name);const data="data:image/png;base64,"+await b64(await canvasBlob(c));const slide=pptx.addSlide();const w=Math.min(13.333,7.5*c.width/c.height),h=w*c.height/c.width;slide.addImage({data,x:(13.333-w)/2,y:(7.5-h)/2,w,h});}
  return out(await pptx.write({outputType:"blob"}) as Blob,name,"application/vnd.openxmlformats-officedocument.presentationml.presentation");
}
async function ocr(file:File){
  const {createWorker}=await import("tesseract.js");
  const base=location.origin+"/file-engine-assets";
  const worker=await createWorker("eng",1,{workerPath:base+"/worker.min.js",corePath:base+"/tesseract-core-lstm.wasm.js",langPath:base,cacheMethod:"none",workerBlobURL:false});
  try{const result=await worker.recognize(file);const text=result.data.text.trim();if(!text)throw new Error("No readable English text was recognized in this image.");return text;}finally{await worker.terminate();}
}
export async function pdfEngine(slug:string,files:File[]):Promise<Output>{
  const file=files[0],name=stem(file.name);
  if(slug==="jpg-to-powerpoint")return imageSlides(files,name+".pptx");
  if(["jpg-to-word","png-to-word","jpg-to-excel"].includes(slug)){
    const text=await ocr(file);
    if(slug==="jpg-to-excel")return makeXlsx(text.split(/\r?\n/).filter(s=>s.trim()).map(s=>s.trim().split(/\s{2,}|\t/)),name+".xlsx");
    return makeDocx(text.split(/\r?\n/),name+".docx");
  }
  if(slug==="pdf-to-pdfa"){const {archivalPdf}=await import("./fileArchivePdf");return archivalPdf(await pdfPages(file,1.8),name+"-pdfa-candidate.pdf");}
  if(slug==="pdf-compressor"){
    const result=await compressPdf(file,null);
    if(result.original)throw new Error("Raster compression did not produce a smaller file. Your original may already be optimized.");
    return out(result.blob,name+"-compressed.pdf","application/pdf");
  }
  if(slug==="pdf-to-jpg"||slug==="pdf-to-cbz"){
    const pages=await pdfPages(file);const target=slug==="pdf-to-cbz"?"png":"jpg",mime=target==="png"?"image/png":"image/jpeg";
    const items=await Promise.all(pages.map(async(c,i)=>out(await canvasBlob(target==="jpg"?flatten(c):c,mime),name+"-"+String(i+1).padStart(3,"0")+"."+target,mime)));
    if(slug==="pdf-to-jpg"&&items.length===1)return items[0];
    const z=await zipped(items,name+(slug==="pdf-to-cbz"?".cbz":".zip"));return z;
  }
  const rows=await extractPdf(file);
  if(slug==="pdf-to-word")return makeDocx(rows.map(r=>r.join(" ")),name+".docx");
  if(slug==="pdf-to-excel"||slug==="bank-statement-to-excel")return makeXlsx(rows,name+".xlsx");
  if(slug==="pdf-summarizer"){
    const sentences=rows.map(r=>r.join(" ")).join(" ").split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>35);
    if(!sentences.length)throw new Error("No complete sentences were found for extractive summarization.");
    const words=(s:string)=>s.toLowerCase().match(/[a-z\p{L}]{4,}/gu)||[],freq=new Map<string,number>();for(const s of sentences)for(const w of words(s))freq.set(w,(freq.get(w)||0)+1);
    const scored=sentences.map((s,i)=>({s,i,score:words(s).reduce((sum,w)=>sum+(freq.get(w)||0),0)/Math.sqrt(Math.max(1,words(s).length))})).sort((a,b)=>b.score-a.score).slice(0,Math.min(8,Math.max(1,Math.ceil(sentences.length*.3)))).sort((a,b)=>a.i-b.i);
    return out("Extractive summary (selected source sentences; verify against original)\n\n"+scored.map(x=>"• "+x.s).join("\n\n"),name+"-summary.txt","text/plain;charset=utf-8");
  }
  throw new Error("Unsupported PDF conversion.");
}
