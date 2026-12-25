import type {Options,Output} from "./fileEngineCommon";
export async function runFileEngine(slug:string,files:File[],options:Options={}):Promise<Output>{
  if(!files.length)throw new Error("Choose a source file.");
  if(files.length>30||files.some(f=>f.size>25*1024*1024)||files.reduce((a,f)=>a+f.size,0)>80*1024*1024)throw new Error("Limit: 30 files, 25 MB per file and 80 MB in total.");
  const f=files[0];
  if(slug.startsWith("ppt-to-"))return (await import("./filePresentationEngine")).presentationEngine(slug,f,options);
  if(["pdf-compressor","pdf-to-pdfa","pdf-to-word","pdf-to-excel","pdf-summarizer","bank-statement-to-excel","jpg-to-word","png-to-word","jpg-to-excel","jpg-to-powerpoint","pdf-to-jpg","pdf-to-cbz"].includes(slug))return (await import("./filePdfEngine")).pdfEngine(slug,files);
  if(/^(qif|qfx|qbo|ofx|iif)-to-/.test(slug)||slug==="csv-to-qbo")return (await import("./fileFinancialEngine")).financialEngine(slug,f,options);
  if(slug.startsWith("gif-")||slug==="video-to-gif")return (await import("./fileImageEngine")).mediaEngine(slug,files,options);
  if(/^(jpg|png|bmp|jfif|heic|avif|webp)-to-/.test(slug)||slug==="bmp-batch-converter")return (await import("./fileImageEngine")).imageEngine(slug,files,options);
  return (await import("./fileDocumentEngine")).documentEngine(slug,f,options.format);
}
