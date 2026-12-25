import {archive,xml,nodes,canvas,ctx,loadImage,canvasBlob,out,txt,esc,zipped,stem,bounded,Options,Output,b64} from "./fileEngineCommon";
import {canvasesPdf,makeDocx,standaloneHtml,epub,odt,rtf} from "./fileDocumentEngine";
import {encodeGif,framesVideo} from "./fileImageEngine";
const child=(el:Element|Document|undefined,tag:string):Element|undefined=>el?Array.from(el.children).find(n=>n.localName===tag):undefined;
const attr=(el:Element|undefined,k:string)=>el?.getAttribute(k)||"";
const byLocal=(el:Element,k:string)=>Array.from(el.attributes).find(a=>a.localName===k)?.value||"";
function norm(base:string,target:string){const parts=target.startsWith("/")?[]:base.split("/").slice(0,-1);for(const p of target.split("/")){if(p==="..")parts.pop();else if(p&&p!==".")parts.push(p);}return parts.join("/");}
async function relationships(z:any,part:string){
  const slash=part.lastIndexOf("/"),relPath=part.slice(0,slash+1)+"_rels/"+part.slice(slash+1)+".rels",rf=z.file(relPath);if(!rf)return new Map<string,string>();
  const d=xml(await rf.async("string"));return new Map(nodes(d,"Relationship").filter(x=>attr(x,"TargetMode")!=="External").map(x=>[attr(x,"Id"),norm(part,attr(x,"Target"))]));
}
const textOf=(e:Element)=>nodes(e,"p").map(p=>nodes(p,"t").map(t=>t.textContent||"").join("")).filter(Boolean);
export async function readPresentation(file:File){
  const z=await archive(file),p="ppt/presentation.xml",part=z.file(p);if(!part)throw new Error("Choose a .pptx file. Legacy binary .ppt is not supported.");
  const doc=xml(await part.async("string")),rel=await relationships(z,p),ids=nodes(doc,"sldId"),size=nodes(doc,"sldSz")[0];const sx=Number(attr(size,"cx"))||12192000,sy=Number(attr(size,"cy"))||6858000;
  const names=ids.map(e=>rel.get(byLocal(e,"id")===attr(e,"id")?e.getAttribute("r:id")||"":byLocal(e,"id"))||rel.get(e.getAttribute("r:id")||"")||"").filter(Boolean);
  if(!names.length||names.length>40)throw new Error("No slides found or presentation exceeds the 40-slide limit.");
  const slides=[];for(const path of names){const f=z.file(path);if(!f)continue;const d=xml(await f.async("string"));slides.push({path,d,text:textOf(d.documentElement),rel:await relationships(z,path)});}
  return {z,slides,sx,sy};
}
function color(e:Element|undefined,fallback:string){if(!e)return fallback;const c=nodes(e,"srgbClr")[0];const val=attr(c,"val");return /^[0-9a-f]{6}$/i.test(val)?"#"+val:fallback;}
function drawWrapped(g:CanvasRenderingContext2D,text:string,x:number,y:number,w:number,h:number,lineHeight:number,align:CanvasTextAlign){
  g.textAlign=align;const anchor=align==="center"?x+w/2:align==="right"?x+w:x;let current="",pos=y;
  for(const word of text.split(/\s+/)){if(current&&g.measureText(current+" "+word).width>w){if(pos+lineHeight>y+h)return;g.fillText(current,anchor,pos,w);pos+=lineHeight;current=word;}else current+=(current?" ":"")+word;}
  if(pos+lineHeight<=y+h)g.fillText(current,anchor,pos,w);
}
async function renderPresentation(p:Awaited<ReturnType<typeof readPresentation>>){
  const w=960,h=Math.round(w*p.sy/p.sx),scale=w/p.sx,frames:HTMLCanvasElement[]=[];
  for(const slide of p.slides){
    const c=canvas(w,h),g=ctx(c);g.fillStyle=color(nodes(slide.d,"bg")[0],"#fff");g.fillRect(0,0,w,h);const tree=nodes(slide.d,"spTree")[0];if(!tree)throw new Error("Slide content is missing.");
    let drawn=0;
    for(const e of Array.from(tree.children)){
      if(!["sp","pic","cxnSp"].includes(e.localName))continue;
      const xfrm=nodes(e,"xfrm")[0],off=child(xfrm,"off"),ext=child(xfrm,"ext");if(!off||!ext)continue;
      const x=Number(attr(off,"x"))*scale,y=Number(attr(off,"y"))*scale,cx=Number(attr(ext,"cx"))*scale,cy=Number(attr(ext,"cy"))*scale;if(!(cx>0&&cy>0))continue;
      g.save();g.translate(x+cx/2,y+cy/2);g.rotate(Number(attr(xfrm,"rot")||0)*Math.PI/(60000*180));g.translate(-cx/2,-cy/2);
      if(e.localName==="pic"){
        const blip=nodes(e,"blip")[0],rid=blip&&blip.getAttribute("r:embed"),target=rid&&slide.rel.get(rid),item=target&&p.z.file(target);
        if(item){try{const format=target.split(".").pop()?.toLowerCase(),type=format==="jpg"?"image/jpeg":"image/"+format;const image=await loadImage(new Blob([await item.async("arraybuffer")],{type}));g.drawImage(image,0,0,cx,cy);drawn++;}catch{/* unsupported vector or image codec */}}
      }else{
        const spPr=child(e,"spPr"),fill=child(spPr,"solidFill"),geo=attr(child(spPr,"prstGeom"),"prst");
        if(fill){g.fillStyle=color(fill,"#dbeafe");if(geo==="ellipse"){g.beginPath();g.ellipse(cx/2,cy/2,cx/2,cy/2,0,0,2*Math.PI);g.fill();}else g.fillRect(0,0,cx,cy);drawn++;}
        const paras=nodes(e,"p");let yy=8;
        for(const para of paras){const text=nodes(para,"t").map(t=>t.textContent||"").join("");if(!text.trim())continue;const props=nodes(para,"rPr")[0],sz=Number(attr(props,"sz"))/100||18,fontPx=Math.max(10,sz*12700*scale),alignment=attr(child(para,"pPr"),"algn");g.font=(attr(props,"b")==="1"?"bold ":"")+fontPx+"px sans-serif";g.fillStyle=color(props,"#172033");g.textBaseline="top";const lineH=fontPx*1.2,estimated=Math.max(1,Math.ceil(g.measureText(text).width/Math.max(10,cx-16)));drawWrapped(g,text,8,yy,cx-16,Math.max(0,cy-yy),lineH,alignment==="ctr"?"center":alignment==="r"?"right":"left");yy+=lineH*estimated;drawn++;}
      }g.restore();
    }
    // Some slides store all text geometry in a shared layout. Give a readable
    // explicit text fallback rather than returning an empty image.
    if(!drawn&&slide.text.length){g.fillStyle="#172033";g.font="24px sans-serif";g.textBaseline="top";let y=45;for(const text of slide.text){drawWrapped(g,text,45,y,w-90,h-y,30,"left");y+=30*Math.max(1,Math.ceil(g.measureText(text).width/(w-90)));}}
    if(!drawn&&!slide.text.length&&Array.from(tree.children).some(e=>!["nvGrpSpPr","grpSpPr"].includes(e.localName)))throw new Error("A slide contains objects that the basic local renderer cannot draw.");
    frames.push(c);
  }
  return frames;
}
export async function presentationEngine(slug:string,file:File,opts:Options):Promise<Output>{
  const p=await readPresentation(file),name=stem(file.name),target=slug.split("-to-")[1],text=p.slides.map((s,i)=>"Slide "+(i+1)+"\n"+s.text.join("\n")).join("\n\n");
  if(target==="doc")return txt(rtf(text),name+".rtf","application/rtf");
  if(target==="word")return makeDocx(text.split("\n"),name+".docx");
  if(target==="txt")return txt(text,name+".txt");
  if(target==="html")return txt(standaloneHtml(p.slides.map((s,i)=>"<section><h2>Slide "+(i+1)+"</h2>"+s.text.map(t=>"<p>"+esc(t)+"</p>").join("")+"</section>").join("")),name+".html","text/html");
  if(target==="epub")return epub(text,name+".epub");
  if(target==="odt")return odt(text,name+".odt");
  const cs=await renderPresentation(p);
  if(target==="pdf")return canvasesPdf(cs,name+".pdf");
  if(target==="pdfa"){const {archivalPdf}=await import("./fileArchivePdf");return archivalPdf(cs,name+"-pdfa-candidate.pdf");}
  if(target==="google-slides"||target==="keynote"){const PptxGenJS=(await import("pptxgenjs")).default,pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";for(const c of cs){const slide=pptx.addSlide(),w=Math.min(13.333,7.5*c.width/c.height),h=w*c.height/c.width;slide.addImage({data:"data:image/png;base64,"+await b64(await canvasBlob(c)),x:(13.333-w)/2,y:(7.5-h)/2,w,h});}return out(await pptx.write({outputType:"blob"}) as Blob,name+"-import-ready.pptx","application/vnd.openxmlformats-officedocument.presentationml.presentation");}
  if(target==="gif"||target==="video"){const delay=bounded(opts.delay,100,3000,1000),frames=cs.map(c=>({c,delay}));return target==="gif"?out(await encodeGif(frames),name+".gif","image/gif"):out(await framesVideo(frames),name+".webm","video/webm");}
  const t=target==="jpg"?"jpg":"png",mime=t==="jpg"?"image/jpeg":"image/png";const items=await Promise.all(cs.map(async(c,i)=>out(await canvasBlob(c,mime),name+"-"+(i+1)+"."+t,mime)));
  if(target==="images-zip"||items.length>1)return zipped(items,name+"-slides.zip");return items[0];
}
