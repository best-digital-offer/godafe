import {canvasBlob,flatten,stem} from "./fileEngineCommon";
import {decodeImage} from "./fileImageEngine";

export const PHOTO_LIMITS={files:30,file:25*1024*1024,total:80*1024*1024,output:100*1024*1024,pixels:25_000_000};
export type PhotoSource="heic"|"jfif"|"jpg"|"webp";
export type PhotoTarget="jpg"|"png"|"webp";
export type PhotoResult={blob:Blob;name:string;width:number;height:number;inputSize:number;inputName:string;preserved:boolean};
export function photoAccept(source:PhotoSource){
 return source==="heic"?".heic,.heif,image/heic,image/heif":source==="webp"?".webp,image/webp":source==="jfif"?".jfif,.jpg,.jpeg,image/jpeg":".jpg,.jpeg,.jfif,image/jpeg";
}
function ascii(bytes:Uint8Array,start:number,end:number){return String.fromCharCode(...bytes.slice(start,end));}
export async function validPhotoSource(file:Blob,source:PhotoSource){
 const b=new Uint8Array(await file.slice(0,256).arrayBuffer());
 if(source==="jpg"||source==="jfif")return b[0]===255&&b[1]===216&&b[2]===255;
 if(source==="webp")return ascii(b,0,4)==="RIFF"&&ascii(b,8,12)==="WEBP";
 if(ascii(b,4,8)!=="ftyp"||b.length<16)return false;
 const size=new DataView(b.buffer).getUint32(0);
 const brands=[ascii(b,8,12)];
 for(let i=16;i+4<=Math.min(size,b.length);i+=4)brands.push(ascii(b,i,i+4));
 return brands.some(x=>["heic","heix","hevc","hevx","heim","heis","hevm","hevs","mif1","msf1"].includes(x))&&!brands.some(x=>["avif","avis"].includes(x));
}
export function checkPhotoFiles(files:File[],max:number=PHOTO_LIMITS.files){
 if(!files.length||files.length>max||files.some(f=>!f.size||f.size>PHOTO_LIMITS.file)||files.reduce((sum,f)=>sum+f.size,0)>PHOTO_LIMITS.total)throw new Error("limits");
}
export async function convertPhoto(file:File,source:PhotoSource,target:PhotoTarget,quality:number,preserve=false):Promise<PhotoResult>{
 checkPhotoFiles([file]);
 if(!await validPhotoSource(file,source))throw new Error("format");
 // Force the intended HEIF decoder even if the filename or MIME type is missing.
 const c=await decodeImage(file,source==="heic"?"source.heic":file.name);
 const width=c.width,height=c.height;
 try{
  if(!width||!height||width*height>PHOTO_LIMITS.pixels)throw new Error("limits");
  const preserved=source==="jfif"&&target==="jpg"&&preserve;
  const mime=target==="jpg"?"image/jpeg":"image/"+target;
  const q=Number.isFinite(quality)?Math.max(.3,Math.min(1,quality/100)):.9;
  const working=target==="jpg"&&!preserved?flatten(c):c;
  let blob:Blob;
  try{blob=preserved?file.slice(0,file.size,mime):await canvasBlob(working,mime,q);}finally{if(working!==c){working.width=0;working.height=0;}}
  if(!blob.size||blob.size>PHOTO_LIMITS.output)throw new Error("limits");
  return {blob,name:stem(file.name).replace(/[\\/:*?"<>|]/g,"_").slice(0,120)+"."+target,inputSize:file.size,inputName:file.name,width,height,preserved};
 }finally{c.width=0;c.height=0;}
}
export function uniquePhotoName(name:string,used:Set<string>){
 let value=name,i=2;const base=stem(name),extension=name.slice(base.length);
 while(used.has(value.toLowerCase()))value=base+"-"+i+++extension;
 used.add(value.toLowerCase());return value;
}
export async function photoZip(items:PhotoResult[]){
 const {default:JSZip}=await import("jszip");
 const zip=new JSZip(),used=new Set<string>();
 for(const item of items)zip.file(uniquePhotoName(item.name,used),await item.blob.arrayBuffer());
 return zip.generateAsync({type:"blob",compression:"STORE"});
}
