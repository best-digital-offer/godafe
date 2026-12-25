import {out,txt,b64,canvas,ctx,canvasBlob,flatten,loadImage,zipped,stem,bounded,Options,Output} from "./fileEngineCommon";
export async function decodeImage(file:Blob,name=""):Promise<HTMLCanvasElement>{
  if(/\.(heic|heif)$/i.test(name)||/image\/hei[cf]/i.test(file.type)){
    try{return await loadImage(file);}catch{
      const heic=(await import("heic2any")).default;const result=await heic({blob:file,toType:"image/png",multiple:false});return loadImage(Array.isArray(result)?result[0]:result);
    }
  }
  return loadImage(file);
}
export function resize(c:HTMLCanvasElement,w:number,h:number){const v=canvas(w,h);ctx(v).drawImage(c,0,0,v.width,v.height);return v;}
function rotate(c:HTMLCanvasElement,angle:number){const r=((angle%360)+360)%360,v=canvas(r%180?c.height:c.width,r%180?c.width:c.height),g=ctx(v);g.translate(v.width/2,v.height/2);g.rotate(r*Math.PI/180);g.drawImage(c,-c.width/2,-c.height/2);return v;}
export type Frame={c:HTMLCanvasElement;delay:number};
export async function gifFrames(blob:Blob):Promise<Frame[]>{
  const {parseGIF,decompressFrames}=await import("gifuct-js"),gif=parseGIF(await blob.arrayBuffer());
  const w=gif.lsd.width,h=gif.lsd.height,frames=decompressFrames(gif,true);
  if(!frames.length||frames.length>150||w*h*frames.length>35_000_000)throw new Error("This GIF is too large. The limit is 150 frames and 35 million total pixels.");
  const stage=canvas(w,h),g=ctx(stage),res:Frame[]=[];let previous:any=null,previousSnapshot:ImageData|null=null;
  for(const f of frames){
    if(previous?.disposalType===2)g.clearRect(previous.dims.left,previous.dims.top,previous.dims.width,previous.dims.height);
    if(previous?.disposalType===3&&previousSnapshot)g.putImageData(previousSnapshot,0,0);
    previousSnapshot=f.disposalType===3?g.getImageData(0,0,w,h):null;
    const patch=canvas(f.dims.width,f.dims.height);ctx(patch).putImageData(new ImageData(new Uint8ClampedArray(f.patch),f.dims.width,f.dims.height),0,0);g.drawImage(patch,f.dims.left,f.dims.top);
    const c=canvas(w,h);ctx(c).drawImage(stage,0,0);res.push({c,delay:Math.max(20,f.delay||100)});previous=f;
  }
  return res;
}
export async function encodeGif(frames:Frame[],colors=256):Promise<Blob>{
  const {GIFEncoder,quantize,applyPalette}=await import("gifenc");
  const enc=GIFEncoder();for(const {c,delay} of frames){const rgba=ctx(c).getImageData(0,0,c.width,c.height).data;const palette=quantize(rgba,colors,{format:"rgba4444",oneBitAlpha:true});const ti=palette.findIndex((p:number[])=>p[3]===0);const idx=applyPalette(rgba,palette,"rgba4444");enc.writeFrame(idx,c.width,c.height,{palette,delay,transparent:ti>=0,transparentIndex:Math.max(0,ti),dispose:ti>=0?2:1});}enc.finish();return new Blob([enc.bytes()],{type:"image/gif"});
}
function bmp(c:HTMLCanvasElement):ArrayBuffer{
  const v=flatten(c),w=v.width,h=v.height,stride=(w*3+3)&~3,buffer=new ArrayBuffer(54+stride*h),view=new DataView(buffer),bytes=new Uint8Array(buffer),px=ctx(v).getImageData(0,0,w,h).data;
  bytes.set([66,77]);view.setUint32(2,buffer.byteLength,true);view.setUint32(10,54,true);view.setUint32(14,40,true);view.setInt32(18,w,true);view.setInt32(22,h,true);view.setUint16(26,1,true);view.setUint16(28,24,true);view.setUint32(34,stride*h,true);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=((h-1-y)*w+x)*4,b=54+y*stride+x*3;bytes.set([px[a+2],px[a+1],px[a]],b);}
  return buffer;
}
async function ico(c:HTMLCanvasElement){const v=resize(c,256,256),p=new Uint8Array(await (await canvasBlob(v)).arrayBuffer()),a=new Uint8Array(22+p.length),d=new DataView(a.buffer);d.setUint16(2,1,true);d.setUint16(4,1,true);d.setUint16(10,1,true);d.setUint16(12,32,true);d.setUint32(14,p.length,true);d.setUint32(18,22,true);a.set(p,22);return a;}
export async function encodeImage(c:HTMLCanvasElement,target:string,name:string):Promise<Output>{
  let t=target;
  if(t==="jpg"||t==="jpeg")return out(await canvasBlob(flatten(c),"image/jpeg",.92),name+".jpg","image/jpeg");
  if(t==="png"||t==="webp")return out(await canvasBlob(c,"image/"+t),name+"."+t,"image/"+t);
  if(t==="bmp")return out(bmp(c),name+".bmp","image/bmp");
  if(t==="ico")return out(await ico(c),name+".ico","image/x-icon");
  if(t==="tiff"){const UTIF=(await import("utif")).default;const raw=ctx(c).getImageData(0,0,c.width,c.height).data;return out(UTIF.encodeImage(raw.buffer,c.width,c.height),name+".tiff","image/tiff");}
  if(t==="psd"){const {writePsd}=await import("ag-psd");return out(writePsd({width:c.width,height:c.height,canvas:c,children:[{name:"Image",canvas:c}]}),name+".psd","image/vnd.adobe.photoshop");}
  if(t==="avif"){const {default:factory}=await import("@jsquash/avif/codec/enc/avif_enc.js");const {defaultOptions}=await import("@jsquash/avif/meta.js");const mod=await factory({noInitialRun:true,locateFile:(file:string)=>location.origin+"/file-engine-assets/"+file});const rgba=ctx(c).getImageData(0,0,c.width,c.height);const encoded=mod.encode(new Uint8Array(rgba.data.buffer),c.width,c.height,defaultOptions);if(!encoded)throw new Error("AVIF encoding failed.");return out(encoded,name+".avif","image/avif");}
  if(t==="gif")return out(await encodeGif([{c,delay:100}]),name+".gif","image/gif");
  if(t==="svg"||t==="html"){const data=await b64(await canvasBlob(c));const s=t==="svg"?`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${c.width} ${c.height}"><image width="${c.width}" height="${c.height}" href="data:image/png;base64,${data}"/></svg>`:`<!doctype html><meta charset="utf-8"><title>Image</title><img alt="Converted image" style="max-width:100%;height:auto" src="data:image/png;base64,${data}">`;return txt(s,name+"."+t,t==="svg"?"image/svg+xml":"text/html");}
  throw new Error("Unsupported image output.");
}
export async function imagesPdf(files:File[],name:string){
  const {PDFDocument}=await import("pdf-lib"),doc=await PDFDocument.create();
  for(const f of files){const c=await decodeImage(f,f.name);const img=await doc.embedPng(await (await canvasBlob(c)).arrayBuffer());const w=595.28,h=w*c.height/c.width;const p=doc.addPage([w,h]);p.drawImage(img,{x:0,y:0,width:w,height:h});}
  return out(await doc.save() as Uint8Array<ArrayBuffer>,name,"application/pdf");
}
export async function imageEngine(slug:string,files:File[],opts:Options):Promise<Output>{
  const file=files[0],name=stem(file.name),target=slug.split("-to-")[1];
  if(target==="base64")return txt(await b64(file),name+".base64.txt");
  if(target==="zip")return zipped(files.map(f=>({blob:f,name:f.name})),name+".zip");
  if(target==="pdf")return imagesPdf(files,name+".pdf");
  if(slug==="bmp-batch-converter"||slug==="jpg-to-webp-bulk"){const t=slug==="jpg-to-webp-bulk"?"webp":opts.format==="jpg"?"jpg":"png";const res:Output[]=[];for(const f of files)res.push(await encodeImage(await decodeImage(f,f.name),t,stem(f.name)));return zipped(res,name+"-converted.zip");}
  const c=await decodeImage(file,file.name);
  if(slug==="avif-to-excel"){const {xlsxImage}=await import("./fileDocumentEngine");return xlsxImage(await canvasBlob(c),name+".xlsx");}
  if(slug==="jpg-to-png-transparent"){
    const g=ctx(c),rgba=g.getImageData(0,0,c.width,c.height);for(let i=0;i<rgba.data.length;i+=4)if(Math.min(rgba.data[i],rgba.data[i+1],rgba.data[i+2])>=245)rgba.data[i+3]=0;g.putImageData(rgba,0,0);return encodeImage(c,"png",name+"-transparent");
  }
  return encodeImage(c,target==="ai"?"svg":target,name);
}
function riffChunk(name:string,bytes:Uint8Array){const a=new Uint8Array(8+bytes.length+(bytes.length%2));a.set(Array.from(name).map(c=>c.charCodeAt(0)));new DataView(a.buffer).setUint32(4,bytes.length,true);a.set(bytes,8);return a;}
function u24(a:Uint8Array,i:number,n:number){a[i]=n&255;a[i+1]=(n>>>8)&255;a[i+2]=(n>>>16)&255;}
async function animatedWebp(frames:Frame[]):Promise<Blob>{
  const w=frames[0].c.width,h=frames[0].c.height,ex=new Uint8Array(10);ex[0]=2;u24(ex,4,w-1);u24(ex,7,h-1);
  const chunks=[riffChunk("VP8X",ex),riffChunk("ANIM",new Uint8Array([255,255,255,255,0,0]))];
  for(const f of frames){const b=new Uint8Array(await (await canvasBlob(flatten(f.c),"image/webp",.85)).arrayBuffer());const parts:Uint8Array[]=[];for(let i=12;i+8<=b.length;){const id=String.fromCharCode(...b.slice(i,i+4)),len=new DataView(b.buffer,b.byteOffset+i+4,4).getUint32(0,true),end=i+8+len+(len%2);if(end>b.length)throw new Error("Invalid WebP frame.");if(["VP8 ","VP8L","ALPH"].includes(id))parts.push(b.slice(i,end));i=end;}const sub=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const part of parts){sub.set(part,at);at+=part.length;}if(!sub.length)throw new Error("WebP frame contains no image data.");const header=new Uint8Array(16+sub.length);u24(header,6,w-1);u24(header,9,h-1);u24(header,12,f.delay);header[15]=2;header.set(sub,16);chunks.push(riffChunk("ANMF",header));}
  const len=4+chunks.reduce((sum,c)=>sum+c.length,0),head=new Uint8Array(12);head.set([82,73,70,70]);new DataView(head.buffer).setUint32(4,len,true);head.set([87,69,66,80],8);return new Blob([head,...chunks],{type:"image/webp"});
}
export async function framesVideo(frames:Frame[]):Promise<Blob>{
  if(typeof MediaRecorder==="undefined"||!HTMLCanvasElement.prototype.captureStream)throw new Error("This browser does not support video recording. Try Chromium.");
  const total=frames.reduce((sum,f)=>sum+f.delay,0);if(total>30000)throw new Error("Video export is limited to 30 seconds.");
  const c=canvas(frames[0].c.width,frames[0].c.height),g=ctx(c);g.drawImage(frames[0].c,0,0);const stream=c.captureStream(30);
  const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){stream.getTracks().forEach(t=>t.stop());throw new Error("WebM encoding is unavailable in this browser.");}
  const rec=new MediaRecorder(stream,{mimeType:mime}),chunks:Blob[]=[];const done=new Promise<Blob>((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onerror=()=>reject(new Error("Video recording failed."));rec.onstop=()=>resolve(new Blob(chunks,{type:"video/webm"}));});
  rec.start();try{for(const f of frames){g.clearRect(0,0,c.width,c.height);g.drawImage(flatten(f.c),0,0);await new Promise(r=>setTimeout(r,f.delay));}rec.stop();return await done;}finally{if(rec.state!=="inactive")rec.stop();stream.getTracks().forEach(t=>t.stop());}
}
async function videoFrames(file:File,opts:Options):Promise<Frame[]>{
  const url=URL.createObjectURL(file),v=document.createElement("video");v.muted=true;v.preload="auto";v.src=url;
  try{await new Promise<void>((resolve,reject)=>{v.onloadeddata=()=>resolve();v.onerror=()=>reject(new Error("This video codec is not supported in your browser."));});
    if(!Number.isFinite(v.duration))throw new Error("Could not determine video duration.");
    const start=bounded(opts.start,0,v.duration,0),end=bounded(opts.end,start,v.duration,Math.min(start+10,v.duration));if(end<=start||end-start>15)throw new Error("Choose a clip of 15 seconds or shorter.");
    const w=Math.round(Math.min(640,v.videoWidth)),h=Math.max(1,Math.round(v.videoHeight*w/v.videoWidth)),res:Frame[]=[];
    for(let t=start;t<end;t+=.125){if(Math.abs(v.currentTime-t)>.001)await new Promise<void>((resolve,reject)=>{v.onseeked=()=>resolve();v.onerror=()=>reject(new Error("Could not seek video."));v.currentTime=t;});const c=canvas(w,h);ctx(c).drawImage(v,0,0,w,h);res.push({c,delay:125});}
    return res;
  }finally{v.removeAttribute("src");v.load();URL.revokeObjectURL(url);}
}
export async function mediaEngine(slug:string,files:File[],opts:Options):Promise<Output>{
  const name=stem(files[0].name),t=slug.split("-to-")[1];let frames:Frame[];
  if(slug==="gif-maker"){const cs=[];for(const f of files)cs.push(await decodeImage(f,f.name));const w=Math.min(cs[0].width,800),h=Math.max(1,Math.round(cs[0].height*w/cs[0].width));frames=cs.map(c=>({c:resize(c,w,h),delay:bounded(opts.delay,20,3000,300)}));}
  else if(slug==="video-to-gif")frames=await videoFrames(files[0],opts);
  else frames=await gifFrames(files[0]);
  if(slug==="gif-resizer"){const w=bounded(opts.width,1,1600,Math.min(frames[0].c.width,640)),h=bounded(opts.height,1,1600,Math.round(frames[0].c.height*w/frames[0].c.width));frames=frames.map(f=>({...f,c:resize(f.c,w,h)}));}
  if(slug==="gif-rotator")frames=frames.map(f=>({...f,c:rotate(f.c,opts.angle??90)}));
  if(slug==="gif-trimmer"){const start=Math.max(1,Math.floor(opts.start??1)),end=Math.min(frames.length,Math.floor(opts.end??frames.length));if(end<start)throw new Error("Enter a valid first and last frame number.");frames=frames.slice(start-1,end);}
  if(slug==="gif-optimizer"){const w=Math.min(640,frames[0].c.width),h=Math.round(frames[0].c.height*w/frames[0].c.width);frames=frames.map(f=>({...f,c:resize(f.c,w,h)}));}
  if(t==="png"||t==="jpg"){const items=await Promise.all(frames.map((f,i)=>encodeImage(f.c,t,name+"-"+(i+1))));return items.length===1?items[0]:zipped(items,name+"-frames.zip");}
  if(t==="video")return out(await framesVideo(frames),name+".webm","video/webm");
  if(t==="webp")return out(await animatedWebp(frames),name+".webp","image/webp");
  return out(await encodeGif(frames,slug==="gif-optimizer"?64:256),name+".gif","image/gif");
}
