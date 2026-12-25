// Produce a raster-only PDF/A-2b candidate. The user must validate with veraPDF
// or the recipient's archival system before treating it as conforming.
import {PDFDocument,PDFName,PDFNumber,PDFString,PDFHexString} from "pdf-lib";
import {canvasBlob,flatten,out,stem,esc} from "./fileEngineCommon";
import {srgbProfile} from "./fileSrgbProfile";
export async function archivalPdf(pages:HTMLCanvasElement[],name:string){
 const doc=await PDFDocument.create({updateMetadata:false}),date=new Date(),title=stem(name);
 doc.setTitle(title);doc.setCreator("Godafe");doc.setProducer("Godafe");doc.setCreationDate(date);doc.setModificationDate(date);
 const icc=doc.context.flateStream(Uint8Array.from(atob(srgbProfile),c=>c.charCodeAt(0)),{N:PDFNumber.of(3),Alternate:PDFName.of("DeviceRGB")});const ref=doc.context.register(icc);
 const intent=doc.context.obj({Type:PDFName.of("OutputIntent"),S:PDFName.of("GTS_PDFA1"),OutputConditionIdentifier:PDFString.of("sRGB IEC61966-2.1"),Info:PDFString.of("sRGB"),DestOutputProfile:ref});
 doc.catalog.set(PDFName.of("OutputIntents"),doc.context.obj([doc.context.register(intent)]));
 const id=crypto.randomUUID();const xmp=`<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/">
<pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title><xmp:CreatorTool>Godafe</xmp:CreatorTool><pdf:Producer>Godafe</pdf:Producer><xmp:CreateDate>${date.toISOString()}</xmp:CreateDate><xmp:ModifyDate>${date.toISOString()}</xmp:ModifyDate><xmpMM:DocumentID>uuid:${id}</xmpMM:DocumentID><xmpMM:InstanceID>uuid:${id}</xmpMM:InstanceID>
</rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
 const md=doc.context.stream(new TextEncoder().encode(xmp),{Type:PDFName.of("Metadata"),Subtype:PDFName.of("XML")});doc.catalog.set(PDFName.of("Metadata"),doc.context.register(md));
 for(const c of pages){const jpg=await canvasBlob(flatten(c),"image/jpeg",.94),image=await doc.embedJpg(await jpg.arrayBuffer()),w=595.28,h=w*c.height/c.width;const p=doc.addPage([w,h]);p.drawImage(image,{x:0,y:0,width:w,height:h});}
 return out(await doc.save({useObjectStreams:false}) as Uint8Array<ArrayBuffer>,name,"application/pdf");
}
