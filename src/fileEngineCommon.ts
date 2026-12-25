// Conversion helpers shared by the client-side file engines. No file contents are uploaded.
export type Output = { blob: Blob; name: string };
export type Options = { format?: string; width?: number; height?: number; angle?: number; start?: number; end?: number; delay?: number; quality?: number; currency?: string; institutionId?: string; bankId?: string; accountId?: string; balance?: string };
export const stem = (name: string) => name.replace(/\.[^.]+$/, "") || "converted";
export const out = (data: BlobPart | Blob, name: string, mime: string): Output => ({blob: data instanceof Blob ? data : new Blob([data], {type:mime}), name});
export const txt = (s: string, name: string, type = "text/plain;charset=utf-8") => out(s,name,type);
export const esc = (s: unknown) => String(s ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&apos;");
export const b64 = async (blob: Blob): Promise<string> => await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=()=>reject(new Error("Could not read file."));r.readAsDataURL(blob);});
export const csv = (rows: unknown[][]) => rows.map(r=>r.map(v=>{const s=String(v??"");return /[",\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;}).join(",")).join("\r\n");
export function readCsv(input:string, delimiter=","):string[][] {
  const rows:string[][]=[];let row:string[]=[],field="",quote=false;
  input=input.replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
  for(let i=0;i<input.length;i++){const c=input[i];if(quote){if(c==='"'&&input[i+1]==='"'){field+='"';i++;}else if(c==='"')quote=false;else field+=c;}else if(c==='"'&&!field)quote=true;else if(c===delimiter){row.push(field);field="";}else if(c==="\n"){row.push(field);rows.push(row);row=[];field="";}else field+=c;}
  if(quote)throw new Error("Unclosed quoted field in the input.");if(field||row.length){row.push(field);rows.push(row);}return rows;
}
export const textRows=(text:string)=>{const clean=text.replace(/^\uFEFF/,"");const first=clean.split(/\r?\n/)[0]||"";return first.includes("\t")?readCsv(clean,"\t"):first.includes(",")?readCsv(clean):clean.split(/\r?\n/).map(s=>[s]);};
export function canvas(w:number,h:number):HTMLCanvasElement {
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w*h>25_000_000)throw new Error("Image dimensions are too large for this browser tool.");
  const c=document.createElement("canvas");c.width=Math.round(w);c.height=Math.round(h);return c;
}
export function ctx(c:HTMLCanvasElement){const x=c.getContext("2d",{willReadFrequently:true});if(!x)throw new Error("Your browser cannot create an image canvas.");return x;}
export async function canvasBlob(c:HTMLCanvasElement,mime="image/png",quality=.9):Promise<Blob>{
  const b=await new Promise<Blob|null>(r=>c.toBlob(r,mime,quality));if(!b||b.type!==mime)throw new Error("Your browser does not support this output format.");return b;
}
export async function loadImage(blob:Blob):Promise<HTMLCanvasElement>{
  const url=URL.createObjectURL(blob);
  try{const im=await new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error("Could not decode this image."));i.src=url;});const c=canvas(im.naturalWidth,im.naturalHeight);ctx(c).drawImage(im,0,0);return c;}finally{URL.revokeObjectURL(url);}
}
export function flatten(c:HTMLCanvasElement,color="#fff"){const v=canvas(c.width,c.height),g=ctx(v);g.fillStyle=color;g.fillRect(0,0,v.width,v.height);g.drawImage(c,0,0);return v;}
export async function zipped(items:Output[], name:string):Promise<Output>{const {default:JSZip}=await import("jszip");const z=new JSZip();const used=new Set<string>();for(let i=0;i<items.length;i++){const item=items[i];let n=item.name.replace(/[\\/]/g,"_");if(used.has(n))n=(i+1)+"-"+n;used.add(n);z.file(n,await item.blob.arrayBuffer());}return out(await z.generateAsync({type:"blob",compression:"DEFLATE"}),name,"application/zip");}
export async function archive(file:File){const {default:JSZip}=await import("jszip");const z=await JSZip.loadAsync(await file.arrayBuffer());let size=0,count=0;for(const entry of Object.values(z.files)){if(entry.dir)continue;count++;size+=Number((entry as any)._data?.uncompressedSize??0);if(count>10000||size>200*1024*1024)throw new Error("Archive exceeds the safe local expansion limit.");}return z;}
export function xml(s:string){const d=new DOMParser().parseFromString(s,"application/xml");if(d.getElementsByTagName("parsererror").length)throw new Error("Invalid XML document.");return d;}
export function nodes(root:Document|Element,name:string):Element[]{return Array.from(root.getElementsByTagNameNS("*",name));}
export const bounded = (v:number|undefined,min:number,max:number,defaultValue:number)=>Number.isFinite(v)?Math.max(min,Math.min(max,Number(v))):defaultValue;
