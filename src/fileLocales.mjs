import {isPdfImageTool,pdfImageDetails} from "./pdfImageCopy.mjs";
import {isMathDateTool,mathDateDetails,mathDateSlugs} from "./mathDateCopy.mjs";
import {isCalculatorTool,calculatorDetails,calculatorSlugs} from "./calculatorCopy.mjs";
import {isPhotoTool,photoDetails} from "./photoCopy.mjs";
import {pdfPageCopy,isPdfPageTool} from "./pdfPageCopy.mjs";
import {pdfCompressionCopy} from "./pdfCompressionCopy.mjs";
import {copy,special,constraints,fields} from "./fileLocaleData.mjs";
export const fileLanguages=Object.keys(copy);
export const filePath=(slug="",locale="en")=>`${locale==="en"?"":"/"+locale}/file-tools/${slug?slug+"/":""}`;
export const fileLocale=(locale="en")=>copy[locale]?locale:"en";
export const fileText=(locale="en")=>({...copy[fileLocale(locale)],...fields[fileLocale(locale)]});
export const fill=(template,values)=>template.replace(/\{(\w+)\}/g,(_,key)=>String(values[key]??""));
const formats={word:"Word (DOCX)",excel:"Excel (XLSX)",powerpoint:"PowerPoint (PPTX)",ppt:"PPTX",markdown:"Markdown",python:"Python",latex:"LaTeX",vcard:"vCard (VCF)",base64:"Base64",pdfa:"PDF/A-2b",doc:"RTF",ai:"SVG",tiff:"TIFF",webp:"WebP",epub:"EPUB"};
export function fileCategory(slug){
 if(/calculator|zakat|date-converter|tasbih|qr-code-generator/.test(slug))return "other";
 if(/^(jpg|png|webp|avif|heic|jfif|bmp|gif|video)-/.test(slug))return "images";
 return "docs";
}
function formatName(key,locale){
 const t=fileText(locale);
 const localized={"bank-statement":t.bankStatement,"images-zip":t.imagesZip,"video":t.video,"qr-code":t.qrCode};
 return localized[key]??formats[key]??key.toUpperCase();
}
export function fileNote(slug,locale="en"){
 const c=constraints[fileLocale(locale)], t=fileText(locale);
 if(slug==="pdf-compressor")return c.compress;
 if(isPdfImageTool(slug))return pdfImageDetails(slug,locale).note;
 if(isMathDateTool(slug))return mathDateDetails(slug,locale).note;
 if(isCalculatorTool(slug))return calculatorDetails(slug,locale).note;
 if(isPhotoTool(slug))return photoDetails(slug,locale).note;
 if(isPdfPageTool(slug)){const p=pdfPageCopy(locale);return p.note+" "+p.limits;}
 if(["jpg-to-word","png-to-word","jpg-to-excel"].includes(slug))return c.ocr;
 if(["pdf-to-word","pdf-to-excel","bank-statement-to-excel"].includes(slug))return c.extractPDF+(slug==="bank-statement-to-excel"?" "+c.financial:"");
 if(slug.endsWith("-to-pdfa"))return c.archive;
 if(["ppt-to-doc","ppt-to-keynote","ppt-to-google-slides"].includes(slug))return c.flatten;
 if(slug.endsWith("-to-svg")||slug==="heic-to-ai")return c.svg;
 if(/^((ofx|qbo|qfx|iif|qif)-to-|csv-to-qbo)/.test(slug))return c.financial;
 if(/^(gif-|video-to-gif|ppt-to-video|ppt-to-gif)/.test(slug))return c.gif;
 if(/^epub-|^ebook-converter$/.test(slug))return c.ebook;
 if(/^ipynb-/.test(slug))return c.notebook;
 if(slug==="salary-tax-calculator")return c.calcTax;
 if(slug==="zakat-calculator")return c.calcZakat;
 if(slug==="pdf-summarizer")return c.summarize;
 if(slug==="jpg-to-png-transparent")return c.transparent;
 if(slug.startsWith("heic-"))return c.heic;
 if(/^word-|^excel-|^ppt-/.test(slug))return c.office;
 if(/^csv-/.test(slug))return t.csvHeader;
 if(/^pdf-|^remove-pdf|^organize-pdf/.test(slug))return t.pdfNote;
 if(slug==="date-converter")return t.calendarNote;
 if(slug==="tasbih-counter")return t.counterNote;
 if(slug==="qr-code-generator")return t.qrLocal;
 if(slug==="age-calculator")return t.selectBirth;
 if(fileCategory(slug)==="images")return t.rasterNote;
 return t.genericNote;
}
export function localFileTool(item,locale="en"){
 const [slug,name,desc]=item;
 locale=fileLocale(locale);const t=fileText(locale);
 if(isPdfImageTool(slug)){const p=pdfImageDetails(slug,locale);return {slug,name:p.name,title:p.title+" | Godafe",description:p.description,note:p.note};}
 if(slug==="pdf-compressor"){const c=pdfCompressionCopy(locale);return {slug,name:c.name,description:c.description,note:fileNote(slug,locale),title:c.title+" | Godafe"};}
 if(isPdfPageTool(slug)){const p=pdfPageCopy(locale),merge=slug==="pdf-merger";return {slug,name:merge?p.mergeName:p.splitName,description:merge?p.mergeDesc:p.splitDesc,note:fileNote(slug,locale),title:(merge?p.mergeTitle:p.splitTitle)+" | Godafe"};}
 if(isPhotoTool(slug)){const p=photoDetails(slug,locale);return {slug,name:p.name,description:p.description,note:p.note,title:p.title+" | Godafe"};}
 if(isMathDateTool(slug)){const p=mathDateDetails(slug,locale);return {slug,name:p.name,title:p.title+" | Godafe",description:p.description,note:p.note};}
 if(isCalculatorTool(slug)){const p=calculatorDetails(slug,locale);return {slug,name:p.name,title:p.title+" | Godafe",description:p.description,note:p.note};}
 let localizedName=special[locale][slug],description;
 const parts=slug.split("-to-"),convert=parts.length===2;
 if(!localizedName&&convert)localizedName=fill(t.convert,{a:formatName(parts[0],locale),b:formatName(parts[1],locale)});
 localizedName??=name;
 if(locale==="en"){localizedName=special.en[slug]??name;description=desc;}
 else if(convert&&!special[locale][slug])description=fill(t.convertDesc,{a:formatName(parts[0],locale),b:formatName(parts[1],locale)});
 else description=localizedName+". "+t.local;
 return {slug,name:localizedName,description,note:fileNote(slug,locale),title:`${localizedName} – ${t.online} | Godafe`};
}
export function relatedFileTools(items,slug){
 if(isCalculatorTool(slug)||isMathDateTool(slug))return [...mathDateSlugs,...calculatorSlugs].filter(k=>k!==slug).flatMap(k=>items.filter(item=>item[0]===k));
 if(isPdfImageTool(slug))return ["jpg-to-pdf","png-to-pdf","pdf-to-jpg","pdf-to-png","pdf-compressor","pdf-merger","pdf-splitter"].filter(k=>k!==slug).flatMap(k=>items.filter(item=>item[0]===k)).slice(0,6);
 const group=fileCategory(slug),source=slug.split("-to-")[0].split("-")[0];
 const photoRelated={
  "heic-to-jpg":["heic-to-png","heic-to-webp","heic-to-pdf","jpg-to-webp","jfif-to-jpg","webp-to-jpg"],
  "heic-to-png":["heic-to-jpg","heic-to-webp","heic-to-pdf","webp-to-png","png-to-jpg","png-to-webp"],
  "jfif-to-jpg":["jfif-to-png","jfif-to-webp","jfif-to-pdf","heic-to-jpg","webp-to-jpg","jpg-to-webp"],
  "webp-to-jpg":["webp-to-png","jpg-to-webp","jpg-to-webp-bulk","webp-to-gif","heic-to-jpg","jfif-to-jpg"],
  "webp-to-png":["webp-to-jpg","png-to-webp","png-to-jpg","heic-to-png","jpg-to-webp","webp-to-gif"],
  "jpg-to-webp":["jpg-to-webp-bulk","webp-to-jpg","webp-to-png","png-to-webp","heic-to-webp","jfif-to-webp"],
  "jpg-to-webp-bulk":["jpg-to-webp","webp-to-jpg","webp-to-png","png-to-webp","heic-to-webp","jfif-to-webp"]
 };
 if(photoRelated[slug])return photoRelated[slug].flatMap(key=>items.filter(item=>item[0]===key));
 return items.filter(x=>x[0]!==slug).map(x=>({x,score:(x[0].startsWith(source+"-")?5:0)+(fileCategory(x[0])===group?1:0)})).sort((a,b)=>b.score-a.score).filter(x=>x.score).slice(0,6).map(x=>x.x);
}
