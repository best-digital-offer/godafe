import {out,txt,esc,csv,textRows,canvas,ctx,canvasBlob,flatten,archive,xml,nodes,b64,stem,readCsv,Output} from "./fileEngineCommon";

function lines(s:string){return s.replace(/\r\n?/g,"\n").split("\n");}
export async function makeDocx(paragraphs:string[],name:string,table?:string[][]):Promise<Output>{
  const d=await import("docx");
  const children:any[]=paragraphs.map(p=>new d.Paragraph({text:p}));
  if(table?.length)children.push(new d.Table({rows:table.map(r=>new d.TableRow({children:r.map(c=>new d.TableCell({children:[new d.Paragraph(String(c??""))]}))}))}));
  const doc=new d.Document({sections:[{children:children.length?children:[new d.Paragraph("")]}]});
  return out(await d.Packer.toBlob(doc),name,"application/vnd.openxmlformats-officedocument.wordprocessingml.document");
}
const xlsxMime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relns="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pkgns="http://schemas.openxmlformats.org/package/2006/relationships";
const colName=(i:number)=>{let s="";for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};
async function workbook(rows:any[][],name:string,image?:Blob):Promise<Output>{
 const {default:JSZip}=await import("jszip"),z=new JSZip();
 if(rows.length>100000||rows.some(r=>r.length>500))throw new Error("Workbook exceeds the local row or column limit.");
 z.file("[Content_Types].xml",`<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${xlsxMime.replace("spreadsheetml.sheet","spreadsheetml.sheet.main+xml")}"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${image?'<Default Extension="png" ContentType="image/png"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>':""}</Types>`);
 z.file("_rels/.rels",`<Relationships xmlns="${pkgns}"><Relationship Id="rId1" Type="${relns}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
 z.file("xl/workbook.xml",`<workbook xmlns="${ns}" xmlns:r="${relns}"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`);
 z.file("xl/_rels/workbook.xml.rels",`<Relationships xmlns="${pkgns}"><Relationship Id="rId1" Type="${relns}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`);
 z.file("xl/worksheets/sheet1.xml",`<worksheet xmlns="${ns}" xmlns:r="${relns}"><sheetData>${rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+colName(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(String(v??"").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,""))+'</t></is></c>').join("")+'</row>').join("")}</sheetData>${image?'<drawing r:id="rId1"/>':""}</worksheet>`);
 if(image){
 z.file("xl/worksheets/_rels/sheet1.xml.rels",`<Relationships xmlns="${pkgns}"><Relationship Id="rId1" Type="${relns}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`);
 z.file("xl/drawings/_rels/drawing1.xml.rels",`<Relationships xmlns="${pkgns}"><Relationship Id="rId1" Type="${relns}/image" Target="../media/image1.png"/></Relationships>`);
 z.file("xl/media/image1.png",await image.arrayBuffer());
 z.file("xl/drawings/drawing1.xml",`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${relns}"><xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>8</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>24</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Converted image"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`);
 }
 return out(await z.generateAsync({type:"blob",compression:"DEFLATE"}),name,xlsxMime);
}
export async function makeXlsx(rows:any[][],name:string):Promise<Output>{if(!rows.length)throw new Error("No rows found in the source file.");return workbook(rows,name);}
export async function xlsxImage(image:Blob,name:string):Promise<Output>{return workbook([],name,image);}
export async function openXlsx(file:File):Promise<string[][]>{
 const z=await archive(file);const wb=z.file("xl/workbook.xml"),rels=z.file("xl/_rels/workbook.xml.rels");if(!wb||!rels)throw new Error("Choose an XLSX workbook. Legacy XLS is not supported.");
 const d=xml(await wb.async("string")),r=xml(await rels.async("string")),map=new Map(nodes(r,"Relationship").map(e=>[e.getAttribute("Id"),e.getAttribute("Target")||""]));const shared=z.file("xl/sharedStrings.xml"),strings=shared?nodes(xml(await shared.async("string")),"si").map(e=>nodes(e,"t").map(t=>t.textContent).join("")):[];
 const rows:string[][]=[];
 for(const sheet of nodes(d,"sheet")){const target=map.get(sheet.getAttribute("r:id"))||"";const p=target.startsWith("/")?target.slice(1):"xl/"+target,f=z.file(p);if(!f)continue;rows.push([sheet.getAttribute("name")||"Sheet"]);
  for(const row of nodes(xml(await f.async("string")),"row")){const values:string[]=[];for(const c of nodes(row,"c")){const ref=c.getAttribute("r")||"A1",type=c.getAttribute("t"),letter=ref.match(/^[A-Z]+/)?.[0]||"A";let n=0;for(const ch of letter)n=n*26+ch.charCodeAt(0)-64;if(n>500)throw new Error("Too many spreadsheet columns for this local tool.");const v=nodes(c,"v")[0]?.textContent||"";values[n-1]=type==="s"?strings[Number(v)]||"":type==="inlineStr"?nodes(c,"t").map(t=>t.textContent).join(""):v;}rows.push(Array.from(values,v=>v||""));if(rows.length>100000)throw new Error("Spreadsheet exceeds the local row limit.");}rows.push([]);
 }
 if(!rows.length)throw new Error("No readable spreadsheet data found.");return rows;
}
export function textCanvases(text:string, width=1240,height=1754):HTMLCanvasElement[]{
  const pages:HTMLCanvasElement[]=[];
  let c=canvas(width,height),g=ctx(c),y=90;
  function init(){g.fillStyle="#fff";g.fillRect(0,0,width,height);g.fillStyle="#202124";g.font="24px sans-serif";g.textBaseline="top";}
  function next(){pages.push(c);if(pages.length>=80)throw new Error("This document exceeds the 80-page local rendering limit.");c=canvas(width,height);g=ctx(c);y=90;init();}
  init();
  const draw=(s:string)=>{if(y+36>height-70)next();g.fillText(s,80,y);y+=36;};
  for(const line of lines(text)){let current="";for(const ch of line){if(g.measureText(current+ch).width>width-160&&current){draw(current);current=ch;}else current+=ch;}draw(current);}
  pages.push(c);return pages;
}
export async function canvasesPdf(pages:HTMLCanvasElement[],name:string,quality?:number):Promise<Output>{
  const {PDFDocument}=await import("pdf-lib"),doc=await PDFDocument.create();
  for(const c of pages){const blob=quality?await canvasBlob(flatten(c),"image/jpeg",quality):await canvasBlob(c);const im=quality?await doc.embedJpg(await blob.arrayBuffer()):await doc.embedPng(await blob.arrayBuffer());const w=595.28,h=595.28*c.height/c.width;const p=doc.addPage([w,h]);p.drawImage(im,{x:0,y:0,width:w,height:h});}
  return out(await doc.save() as Uint8Array<ArrayBuffer>,name,"application/pdf");
}
export async function makePdf(text:string,name:string):Promise<Output>{
  // Latin text is selectable. For other scripts use the browser's available fonts.
  if(/[^\x09\x0a\x0d\x20-\x7e]/.test(text))return canvasesPdf(textCanvases(text),name);
  const {PDFDocument,StandardFonts}=await import("pdf-lib"),doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
  let page=doc.addPage([595.28,841.89]),y=790;const size=11;
  const draw=(s:string)=>{if(y<50){if(doc.getPageCount()>=100)throw new Error("100-page PDF limit exceeded.");page=doc.addPage([595.28,841.89]);y=790;}page.drawText(s,{x:42,y,size,font});y-=16;};
  for(const line of lines(text)){let current="";for(const ch of line.replaceAll("\t","    ")){if(font.widthOfTextAtSize(current+ch,size)>511&&current){draw(current);current=ch;}else current+=ch;}draw(current);}
  return out(await doc.save() as Uint8Array<ArrayBuffer>,name,"application/pdf");
}
export function standaloneHtml(content:string){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Converted document</title><style>body{font:16px system-ui;max-width:960px;margin:2rem auto;padding:1rem;line-height:1.6}pre{white-space:pre-wrap}table{border-collapse:collapse}td,th{border:1px solid #aaa;padding:.5rem}</style></head><body>'+content+'</body></html>';}
export function textFromHtml(s:string){
  // Never inject user HTML into the live document or execute notebook outputs.
  const noResources=s.replace(/<(script|style|iframe|object|embed|img|link|video|audio|source|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,"").replace(/<(script|style|iframe|object|embed|img|link|video|audio|source|svg|math)\b[^>]*\/?\s*>/gi,"").replace(/<\/(p|div|li|h[1-6]|tr|section|article|pre)>|<br\s*\/?\s*>/gi,"\n");
  return new DOMParser().parseFromString(noResources,"text/html").body.textContent||"";
}
export async function epub(text:string,name:string):Promise<Output>{
  const {default:JSZip}=await import("jszip");const z=new JSZip();z.file("mimetype","application/epub+zip",{compression:"STORE"});
  z.file("META-INF/container.xml",'<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  const id=crypto.randomUUID(),title=esc(stem(name)),date=new Date().toISOString().replace(/\.\d{3}Z/,"Z");
  z.file("EPUB/book.opf",`<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:${id}</dc:identifier><dc:title>${title}</dc:title><dc:language>und</dc:language><meta property="dcterms:modified">${date}</meta></metadata><manifest><item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="chapter"/></spine></package>`);
  z.file("EPUB/chapter.xhtml",`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head><body><h1>${title}</h1>${lines(text).map(l=>'<p>'+esc(l)+'</p>').join("")}</body></html>`);
  z.file("EPUB/nav.xhtml",`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol><li><a href="chapter.xhtml">${title}</a></li></ol></nav></body></html>`);
  return out(await z.generateAsync({type:"blob",compression:"DEFLATE"}),name,"application/epub+zip");
}
export async function openEpub(file:File){
  const z=await archive(file),container=xml(await z.file("META-INF/container.xml")!.async("string")),opf=nodes(container,"rootfile")[0]?.getAttribute("full-path");
  if(!opf||!z.file(opf))throw new Error("EPUB package is missing.");const d=xml(await z.file(opf)!.async("string")),dir=opf.includes("/")?opf.slice(0,opf.lastIndexOf("/")+1):"";
  const manifest=new Map(nodes(d,"item").map(i=>[i.getAttribute("id"),i.getAttribute("href")||""]));const chapters:string[]=[];
  for(const i of nodes(d,"itemref")){const href=manifest.get(i.getAttribute("idref"))?.split("#")[0];if(!href)continue;const item=z.file(dir+decodeURIComponent(href));if(item)chapters.push(textFromHtml(await item.async("string")).trim());}
  const meta=Object.fromEntries(["title","creator","language","identifier","publisher","description"].map(k=>[k,nodes(d,k).map(n=>n.textContent||"").join("; ")]));
  const text=chapters.filter(Boolean).join("\n\n");if(!text)throw new Error("No readable chapter text found (DRM or image-only EPUB may be unsupported).");return {text,meta,chapters};
}
export async function odt(text:string,name:string):Promise<Output>{
  const {default:JSZip}=await import("jszip"),z=new JSZip(),mime="application/vnd.oasis.opendocument.text";
  z.file("mimetype",mime,{compression:"STORE"});z.file("content.xml",`<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:text>${lines(text).map(l=>'<text:p>'+esc(l)+'</text:p>').join("")}</office:text></office:body></office:document-content>`);
  z.file("META-INF/manifest.xml",`<?xml version="1.0"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="${mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>`);
  return out(await z.generateAsync({type:"blob",compression:"DEFLATE"}),name,mime);
}
export function rtf(s:string){return "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\uc1 "+Array.from(s).map(ch=>{if(ch==="\n")return "\\par ";if(/[\\{}]/.test(ch))return "\\"+ch;if(ch.charCodeAt(0)>127)return Array.from({length:ch.length},(_,i)=>"\\u"+(ch.charCodeAt(i)>32767?ch.charCodeAt(i)-65536:ch.charCodeAt(i))+"?").join("");return ch;}).join("")+"}";}
export async function markdownHtml(text:string){const {marked}=await import("marked");
  // Only emit escaped tokens/inline markup; block raw HTML, external images and unsafe links.
  const renderer=new marked.Renderer();renderer.html=({text}:any)=>esc(text);
  renderer.image=({text}:any)=>esc(text||"[image omitted]");
  renderer.link=({text,href}:any)=>{const safe=/^(https?:\/\/|mailto:)/i.test(href);return safe?'<a href="'+esc(href)+'" rel="noreferrer">'+esc(text)+'</a>':esc(text);};
  return await marked.parse(text,{renderer});
}
export async function markdownDocx(text:string,name:string):Promise<Output>{
  const {marked}=await import("marked"),d=await import("docx"),children:any[]=[];
  for(const token of marked.lexer(text)){const t:any=token;if(t.type==="heading")children.push(new d.Paragraph({text:t.text,heading:("Heading"+Math.min(6,t.depth)) as any}));else if(t.type==="table"){const rs=[t.header,...t.rows];children.push(new d.Table({rows:rs.map((r:any[])=>new d.TableRow({children:r.map(c=>new d.TableCell({children:[new d.Paragraph(c.text)]}))}))}));}else if(t.type==="list")for(const i of t.items)children.push(new d.Paragraph({text:i.text,bullet:{level:0}}));else if(t.type!=="space")children.push(new d.Paragraph(t.text??t.raw));}
  return out(await d.Packer.toBlob(new d.Document({sections:[{children:children.length?children:[new d.Paragraph("")]}]})),name,"application/vnd.openxmlformats-officedocument.wordprocessingml.document");
}
export async function documentEngine(slug:string,file:File,format="txt"):Promise<Output>{
  const n=stem(file.name);let text="",rows:string[][]=[],target=slug.split("-to-")[1];
  if(slug.startsWith("epub-")||slug==="ebook-converter"){
    const data=await openEpub(file);text=data.text;
    if(slug==="epub-to-xml")return txt('<?xml version="1.0" encoding="UTF-8"?><ebook><metadata>'+Object.entries(data.meta).map(([k,v])=>'<'+k+'>'+esc(v)+'</'+k+'>').join("")+'</metadata><chapters>'+data.chapters.map((v,i)=>'<chapter number="'+(i+1)+'">'+esc(v)+'</chapter>').join("")+'</chapters></ebook>',n+".xml","application/xml");
    if(slug==="epub-to-csv")return txt(csv([Object.keys(data.meta),Object.values(data.meta)]),n+".csv","text/csv");
    if(slug==="epub-to-fb2")return txt('<?xml version="1.0" encoding="UTF-8"?><FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0"><description><title-info><genre>unrecognised</genre><author><nickname>'+esc(data.meta.creator||"Unknown")+'</nickname></author><book-title>'+esc(data.meta.title||n)+'</book-title><lang>'+esc(data.meta.language||"und")+'</lang></title-info><document-info><author><nickname>Godafe</nickname></author><date>'+new Date().toISOString().slice(0,10)+'</date><id>'+crypto.randomUUID()+'</id><version>1.0</version></document-info></description><body>'+data.chapters.map(v=>'<section>'+lines(v).map(l=>'<p>'+esc(l)+'</p>').join("")+'</section>').join("")+'</body></FictionBook>',n+".fb2","application/xml");
    if(slug==="ebook-converter")target=format;
  }else if(slug.startsWith("ipynb-")){
    const data=JSON.parse(await file.text());if(!Array.isArray(data.cells))throw new Error("Not a valid Jupyter notebook.");
    const cells=data.cells.map((c:any)=>({type:c.cell_type,source:Array.isArray(c.source)?c.source.join(""):String(c.source??"")}));
    if(target==="json")return txt(JSON.stringify(data,null,2),n+".json","application/json");
    if(target==="python")return txt(cells.filter((c:any)=>c.type==="code").map((c:any)=>"# %%\n"+c.source).join("\n\n"),n+".py");
    if(target==="latex"){const latex=(s:string)=>s.replace(/[\\{}%$&#_^~]/g,ch=>({"\\":"\\textbackslash{}","{":"\\{","}":"\\}","%":"\\%","$":"\\$","&":"\\&","#":"\\#","_":"\\_","^":"\\textasciicircum{}","~":"\\textasciitilde{}"}[ch]||ch));return txt("\\documentclass{article}\n\\usepackage[T1]{fontenc}\n\\begin{document}\n"+cells.map((c:any)=>"\\paragraph{"+latex(c.type)+"}\n"+latex(c.source).replaceAll("\n","\\par\n")).join("\n")+"\n\\end{document}",n+".tex");}
    if(target==="html"){let blocks=[];for(const c of cells)blocks.push(c.type==="markdown"?await markdownHtml(c.source):"<pre>"+esc(c.source)+"</pre>");return txt(standaloneHtml(blocks.join("\n")),n+".html","text/html");}
    text=cells.map((c:any)=>"["+c.type+"]\n"+c.source).join("\n\n");
  }else if(slug.startsWith("markdown-")){
    const md=await file.text();if(target==="html")return txt(standaloneHtml(await markdownHtml(md)),n+".html","text/html");
    if(target==="word")return markdownDocx(md,n+".docx");
    text=textFromHtml(await markdownHtml(md));
  }else if(slug.startsWith("word-")){
    // DOCX is a ZIP format. Legacy binary DOC is deliberately not passed off as DOCX.
    const z=await archive(file),part=z.file("word/document.xml");if(!part)throw new Error("Choose a DOCX file. Legacy .doc files are not supported.");
    const d=xml(await part.async("string"));text=nodes(d,"p").map(p=>nodes(p,"t").map(t=>t.textContent).join("")).join("\n");
  }else if(slug==="excel-to-pdf"){
    rows=await openXlsx(file);text=rows.map(r=>r.join(" | ")).join("\n");
  }else if(slug==="html-to-pdf"){text=textFromHtml(await file.text());}
  else {
    text=await file.text();if(slug.startsWith("csv-"))rows=readCsv(text);else rows=textRows(text);
  }
  if(!text.trim()&&target!=="base64")throw new Error("No readable text found in this file.");
  if(target==="pdf")return makePdf(slug==="csv-to-pdf"?rows.map(r=>r.join(" | ")).join("\n"):text,n+".pdf");
  if(target==="word"||target==="docx")return makeDocx(slug==="csv-to-word"?[]:lines(text),n+".docx",slug==="csv-to-word"?rows:undefined);
  if(target==="xlsx")return makeXlsx(rows,n+".xlsx");
  if(target==="txt")return txt(text,n+".txt");
  if(target==="epub")return epub(text,n+".epub");
  if(target==="csv")return txt(csv(rows),n+".csv","text/csv");
  if(target==="json")return txt(JSON.stringify(rows,null,2),n+".json","application/json");
  if(target==="html")return txt(standaloneHtml("<pre>"+esc(text)+"</pre>"),n+".html","text/html");
  if(target==="xml")return txt('<?xml version="1.0" encoding="UTF-8"?><lines>'+lines(text).map(l=>"<line>"+esc(l)+"</line>").join("")+'</lines>',n+".xml","application/xml");
  if(target==="markdown")return txt(text,n+".md");
  if(target==="rtf")return txt(rtf(text),n+".rtf","application/rtf");
  if(target==="sql")return txt(rows.map(r=>"INSERT INTO records VALUES ("+r.map(c=>"'"+c.replaceAll("'","''")+"'").join(", ")+");").join("\n"),n+".sql");
  if(target==="base64")return txt(await b64(file),n+".base64.txt");
  if(target==="qr-code"){if(text.length>1500)throw new Error("Text is too long for this QR code tool (1500 characters maximum).");const QR=(await import("qrcode")).default;const url=await QR.toDataURL(text,{width:720,margin:2});return out(await (await fetch(url)).blob(),n+".png","image/png");}
  if(target==="png"||target==="jpg"){const pages=textCanvases(text);const mime=target==="jpg"?"image/jpeg":"image/png";const items=await Promise.all(pages.map(async(c,i)=>out(await canvasBlob(c,mime),n+"-"+(i+1)+"."+target,mime)));if(items.length===1)return items[0];const {zipped}=await import("./fileEngineCommon");return zipped(items,n+"-images.zip");}
  throw new Error("Unsupported document conversion.");
}
