// Testable target compressor. PDF pages keep their physical dimensions; a smaller
// encoded raster is fitted to each page. Never return a larger file as "compressed".
const profiles = [
  [1, .82], [1, .62], [.78, .58], [.58, .46], [.40, .36], [.27, .27], [.17, .20]
];
export const pdfTargetPresets=[50,100,150,200,300,500,1000,2000];
export const MAX_TARGET_KB=25600;
export function targetBytesFromKB(value) {
  if (value === "" || value == null) return null;
  const kb=Number(value);
  if (!Number.isSafeInteger(kb) || kb<10 || kb>MAX_TARGET_KB) throw new RangeError("Target must be an integer from 10 to 25,600 KB.");
  return kb*1000;
}
export const originalResult=(source,targetBytes)=>({blob:source,original:true,targetMet:targetBytes==null?null:source.size<=targetBytes});
export async function compressRenderedPages(source,pages,targetBytes,encode,onProgress=()=>{}){
  const {PDFDocument}=await import("pdf-lib");
  let best=originalResult(source,targetBytes);
  // Automatic mode starts with a balanced profile; a goal uses high-to-low
  // profiles, returning the first one that actually meets the byte limit.
  const variants=targetBytes==null?profiles.slice(1):profiles;
  for (let attempt=0;attempt<variants.length;attempt++){
    onProgress(attempt+1,variants.length);
    const [scale,quality]=variants[attempt];
    const doc=await PDFDocument.create();
    for (const page of pages){
      const jpg=await doc.embedJpg(await encode(page,scale,quality));
      const p=doc.addPage([page.widthPt,page.heightPt]);
      p.drawImage(jpg,{x:0,y:0,width:page.widthPt,height:page.heightPt});
    }
    const bytes=await doc.save({useObjectStreams:true});
    const blob=new Blob([bytes],{type:"application/pdf"});
    if(blob.size<best.blob.size)best={blob,original:false,targetMet:targetBytes==null?null:blob.size<=targetBytes};
    if(!best.original&&(targetBytes==null||best.targetMet))return best;
  }
  return best;
}
