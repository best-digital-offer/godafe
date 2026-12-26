import {PhotoConverter,PhotoGuide} from "./PhotoConverter";
import {isPhotoTool} from "./photoCopy.mjs";
import {PdfPageTools,PdfPageGuide} from "./PdfPageTools";
import {isPdfPageTool} from "./pdfPageCopy.mjs";
import {PdfCompressor,PdfCompressionGuide} from "./PdfCompressor";
import { siteOrigin, isStaging } from "@/seo";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Closing";
import { asliTools } from "@/asliTools";
import { fileText, filePath, fileCategory, localFileTool, relatedFileTools, fill, fileLanguages } from "./fileLocales.mjs";
import { seoLocales } from "@/i18n/seo";

function parseCsv(input:string) { return readCsv(input); }

function saveFile(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a"); link.href = url; link.download = name; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { ExtendedFileTool } from "./ExtendedFileTool";
import {readCsv} from "./fileEngineCommon";
import { csvFormats, pdfTools, rasterFormats, isAsliToolAvailable, extendedTools, extendedToolGuide } from "@/fileToolAvailability";
export { isAsliToolAvailable } from "@/fileToolAvailability";
function parsePdfPages(value: string, total: number): number[] {
  if (!value.trim()) return Array.from({ length: total }, (_, i) => i);
  const pages = new Set<number>();
  for (const part of value.split(",").map((x) => x.trim())) {
    const range = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!range) throw new Error("Enter pages like 1, 3-5.");
    const first = Number(range[1]), last = Number(range[2] ?? range[1]);
    if (first < 1 || last < first || last > total) throw new Error(`Page numbers must be between 1 and ${total}.`);
    for (let n = first; n <= last; n++) pages.add(n - 1);
  }
  return [...pages].sort((x, y) => x - y);
}
function parsePdfOrder(value: string, total: number): number[] {
  const pages = value.split(",").map((x) => Number(x.trim()));
  if (!value.trim() || pages.some((n) => !Number.isInteger(n) || n < 1 || n > total)) throw new Error(`Enter a page order such as 3, 1, 2 using page numbers from 1 to ${total}.`);
  return pages.map((n) => n - 1);
}
const guideText = (slug: string, description: string) => {
  if (csvFormats.includes(slug.slice("csv-to-".length)) || slug === "csv-converter-hub") return `${description} Select a CSV with a header row. Fields enclosed in double quotes and commas inside quoted fields are supported. Review the downloaded data before importing it into another system.`;
  if (pdfTools.includes(slug)) return `${description} Select a PDF and follow the page controls. Processing runs in your browser with pdf-lib; encrypted or unusually large files may not be supported.`;
  if ([...rasterFormats].includes(slug)) return `${description} Choose an image your browser can decode, convert it, and inspect the downloaded image. This conversion runs locally; transparency may be lost when exporting JPG.`;
  if(extendedTools.includes(slug)) return extendedToolGuide(slug,description);
  if (["qr-code-generator","age-calculator","date-converter","tasbih-counter"].includes(slug)) return description+" This utility runs locally in your browser.";
  return `${description} Select the source file and check the resulting download before relying on it. This tool’s dedicated conversion engine is not installed in the current local version, so file processing is unavailable here.`;
};

export function AsliToolPage({ slug, locale = "en" }: { slug: string, locale?: string }) {
  const t=fileText(locale);
  const [file, setFile] = useState<File | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [pageInput, setPageInput] = useState("");
  const [watermark, setWatermark] = useState("");
  const [message, setMessage] = useState("");
  const [format, setFormat] = useState("json");
  const [query, setQuery] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [calendarDate, setCalendarDate] = useState("");
  const [counter, setCounter] = useState(0);
  const [utilityResult, setUtilityResult] = useState("");
  const [qrText, setQrText] = useState("");
  const [qrImage, setQrImage] = useState("");
  const tool = asliTools.find((item) => item[0] === slug);
  const available = isAsliToolAvailable(slug);
  const localTool=tool?localFileTool(tool,locale):null;
  const groups = useMemo(() => ["docs","images","other"].map(category=>({category,items:asliTools.filter(x=>fileCategory(x[0])===category)})), []);
  const home=locale==="en"?"/":`/${locale}/internet-speed-test/`;
  const status=(value:string)=>{
    if(locale==="en"||!value)return value;
    if(/Preparing|Generating QR/.test(value))return t.busy;
    if(/^(Merged|Saved|Rotated|Removed|Added|Converted)/.test(value))return t.done;
    if(value==="Choose a date of birth.")return t.selectBirth;
    if(value==="Date of birth cannot be in the future.")return t.futureDate;
    if(value==="Choose a Gregorian date.")return t.selectDate;
    return `${t.failed} (${value})`;
  };
  useEffect(() => {
    document.documentElement.lang=locale;
    document.documentElement.dir=locale==="ar"?"rtl":"ltr";
    document.title=localTool?localTool.title:`${t.hubTitle} | Godafe`;
    const meta=document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if(meta)meta.content=localTool?localTool.description:t.hubDesc;
    let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.append(canonical);}
    canonical.href=siteOrigin+filePath(slug,locale);
    const robots=document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if(robots)robots.content=isStaging||(tool&&!available)?"noindex,follow":"index,follow";
  },[slug,locale]);

  const convert = async () => {
    if (!file) return;
    if (pdfTools.includes(slug)) {
      try {
        setMessage("Preparing PDF tools…");
        const { degrees, PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
        if (slug === "pdf-merger") {
          if (selectedFiles.length < 2) { setMessage("Choose at least two PDF files to merge."); return; }
          const merged = await PDFDocument.create();
          for (const source of selectedFiles) {
            const doc = await PDFDocument.load(await source.arrayBuffer());
            const pages = await merged.copyPages(doc, doc.getPageIndices());
            pages.forEach((page) => merged.addPage(page));
          }
          saveFile(await merged.save(), "merged.pdf", "application/pdf");
          setMessage(`Merged ${selectedFiles.length} PDFs locally in your browser. Files were not uploaded.`);
          return;
        }
        const doc = await PDFDocument.load(await file.arrayBuffer());
        if (slug === "pdf-splitter") {
          const indexes = parsePdfPages(pageInput, doc.getPageCount());
          const output = await PDFDocument.create();
          (await output.copyPages(doc, indexes)).forEach((page) => output.addPage(page));
          saveFile(await output.save(), "selected-pages.pdf", "application/pdf");
          setMessage(`Saved ${indexes.length} selected PDF pages locally. The file was not uploaded.`);
        } else if (slug === "pdf-rotator") {
          for (const index of parsePdfPages(pageInput, doc.getPageCount())) { const page = doc.getPage(index); page.setRotation(degrees((page.getRotation().angle + 90) % 360)); }
          saveFile(await doc.save(), "rotated.pdf", "application/pdf");
          setMessage("Rotated the selected pages 90° clockwise in your browser.");
        } else if (slug === "remove-pdf-pages") {
          const indexes = parsePdfPages(pageInput, doc.getPageCount());
          if (indexes.length >= doc.getPageCount()) { setMessage("At least one page must remain in the PDF."); return; }
          indexes.slice().sort((x, y) => y - x).forEach((index) => doc.removePage(index));
          saveFile(await doc.save(), "pages-removed.pdf", "application/pdf");
          setMessage(`Removed ${indexes.length} selected pages locally in your browser.`);
        } else if (slug === "organize-pdf-pages") {
          const output = await PDFDocument.create();
          (await output.copyPages(doc, parsePdfOrder(pageInput, doc.getPageCount()))).forEach((page) => output.addPage(page));
          saveFile(await output.save(), "reordered-pages.pdf", "application/pdf");
          setMessage("Saved the PDF in the page order you entered.");
        } else if (slug === "pdf-watermark") {
          if (!watermark.trim()) { setMessage("Enter watermark text first."); return; }
          const font = await doc.embedFont(StandardFonts.Helvetica);
          for (const index of parsePdfPages(pageInput, doc.getPageCount())) { const page=doc.getPage(index); const { width, height } = page.getSize(); page.drawText(watermark.trim().slice(0, 120), { x: 36, y: height / 2, size: Math.min(30, Math.max(12, width / 18)), font, color: rgb(0.45, 0.45, 0.45), opacity: 0.35, rotate: degrees(35) }); }
          saveFile(await doc.save(), "watermarked.pdf", "application/pdf");
          setMessage("Added a text watermark to the selected pages locally in your browser.");
        }
      } catch (error) { setMessage(error instanceof Error ? error.message : "Could not process this PDF. The file may be encrypted or unsupported."); }
      return;
    }
    const target = csvFormats.includes(slug.slice("csv-to-".length)) ? slug.slice("csv-to-".length) : slug === "csv-converter-hub" ? format : "";
    if (target) {
      try {
        const rows = parseCsv(await file.text());
        if (!rows.length) { setMessage("The CSV file is empty."); return; }
        const headers = rows[0], records = rows.slice(1);
        if (headers.some(h=>!h.trim()) || new Set(headers).size!==headers.length) { setMessage("CSV header names must be non-empty and unique."); return; }
        let output = "", mime = "text/plain";
        if (target === "json") { output = JSON.stringify(records.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""]))), null, 2); mime = "application/json"; }
        else if (target === "tsv" || target === "txt") {const delimiter=target==="tsv"?"\t":", ";output=rows.map(r=>r.map(c=>/[\t\n\r"]/.test(c)||c.includes(delimiter)?'"'+c.replaceAll('"','""')+'"':c).join(delimiter)).join("\n");}
        else if (target === "markdown") output = `| ${headers.join(" | ")} |\n| ${headers.map(() => "---").join(" | ")} |\n${records.map((r) => `| ${headers.map((_, i) => r[i] ?? "").join(" | ")} |`).join("\n")}`;
        else if (target === "html") { const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"); output = `<!doctype html><meta charset="utf-8"><table>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`; mime = "text/html"; }
        else if (target === "xml") { const tag = (s: string) => "field_"+s.replace(/[^\w.-]/g, "_"); output = `<?xml version="1.0" encoding="UTF-8"?><rows>${records.map((r) => `<row>${headers.map((h, i) => `<${tag(h)}>${(r[i] ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</${tag(h)}>`).join("")}</row>`).join("")}</rows>`; mime = "application/xml"; }
        else if (target === "sql") output = records.map((r) => `INSERT INTO records (${headers.map((h) => `\`${h.replaceAll("`", "``")}\``).join(",")}) VALUES (${headers.map((_, i) => `'${(r[i] ?? "").replaceAll("'", "''")}'`).join(",")});`).join("\n");
        else if (target === "yaml") output = records.map((r) => `- ${headers.map((h, i) => `${JSON.stringify(h)}: ${JSON.stringify(r[i] ?? "")}`).join("\n  ")}`).join("\n");
        else if (target === "vcard") {const keys=headers.map(h=>h.toLowerCase().replace(/[^a-z0-9]/g,""));const index=(...names:string[])=>keys.findIndex(k=>names.includes(k));const escape=(s:string)=>s.replaceAll("\\","\\\\").replace(/\r?\n/g,"\\n").replaceAll(";","\\;").replaceAll(",","\\,");const full=index("name","fullname","fn"),first=index("firstname","first","givenname"),last=index("lastname","last","surname"),phone=index("phone","telephone","tel","mobile"),email=index("email","emailaddress");if(full<0&&first<0&&last<0){setMessage("Provide a Name or First Name / Last Name column for vCard export.");return;}output=records.map(r=>{const name=full>=0?r[full]||"":[(r[first]||""),(r[last]||"")].join(" ").trim();return ["BEGIN:VCARD","VERSION:3.0","FN:"+escape(name),"N:"+escape(r[last]||"")+";"+escape(r[first]||"")+";;;",phone>=0?"TEL:"+escape(r[phone]||""):"",email>=0?"EMAIL:"+escape(r[email]||""):"","END:VCARD"].filter(Boolean).join("\r\n");}).join("\r\n");mime="text/vcard";}
        else { setMessage("That CSV output format is unavailable."); return; }
        saveFile(output, `${file.name.replace(/\.[^.]+$/, "")}.${target==="vcard"?"vcf":target}`, mime);
        setMessage(`Converted to ${target.toUpperCase()} in your browser. The file was not uploaded.`);
      } catch { setMessage("Could not read or convert this CSV file."); }
      return;
    }

    if (!rasterFormats.has(slug)) { setMessage("This tool needs its dedicated conversion library or secure backend, which is not installed in this local version."); return; }
    const mime = slug.endsWith("png") ? "image/png" : slug.endsWith("webp") ? "image/webp" : "image/jpeg";
    const objectUrl = URL.createObjectURL(file), image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) { URL.revokeObjectURL(objectUrl); setMessage("Could not create an image canvas."); return; }
      context.drawImage(image, 0, 0);
      canvas.toBlob((blob) => { URL.revokeObjectURL(objectUrl); if (!blob) { setMessage("This browser cannot export that image format."); return; } saveFile(blob, `${file.name.replace(/\.[^.]+$/, "")}.${mime.split("/")[1]}`, mime); setMessage("Converted locally in your browser. The image was not uploaded."); }, mime, 0.92);
    };
    image.onerror = () => { URL.revokeObjectURL(objectUrl); setMessage("This browser cannot decode that image format. HEIC and AVIF support varies by browser."); };
    image.src = objectUrl;
  };

  const num=new Intl.NumberFormat(locale);
  return <><Header/><main id="main" className="shell py-12">
    <nav className="mb-6 text-sm text-mute"><a href={home} className="underline">{t.home}</a> / <a href={filePath("",locale)} className="underline">{t.hub}</a>{localTool && ` / ${localTool.name}`}</nav>
    {!tool ? <><h1 className="wide text-4xl">{t.hubTitle}</h1><p className="mt-4 max-w-3xl text-mute">{t.hubDesc}</p><input aria-label={t.search} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} className="mt-6 h-12 w-full max-w-xl rounded-lg border border-line bg-ink px-3"/>
      {groups.map((group)=>{const items=group.items.map(item=>({...localFileTool(item,locale),english:item[1]})).filter(x=>`${x.name} ${x.english} ${x.slug}`.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale)));return items.length>0&&<section className="mt-10" key={group.category}><h2 className="wide text-2xl">{t[group.category]}</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><a key={item.slug} href={filePath(item.slug,locale)} className="glass rounded-card p-5"><h3 className="wide text-lg">{item.name}</h3><p className="mt-2 text-sm text-mute">{item.description}</p><span className="mt-3 inline-block text-sm text-cyan">{isAsliToolAvailable(item.slug)?t.available:t.unavailable}</span></a>)}</div></section>})}
    </> : <><h1 className="wide text-4xl">{localTool!.name}</h1><p className="mt-4 max-w-2xl text-lg text-mute">{localTool!.description}</p>{!available&&<p>{t.unavailable}</p>}{slug==="pdf-compressor"?<PdfCompressor locale={locale}/>:isPdfPageTool(slug)?<PdfPageTools key={slug+locale} slug={slug} locale={locale}/>:isPhotoTool(slug)?<PhotoConverter key={slug+locale} slug={slug} locale={locale}/>:extendedTools.includes(slug)?<ExtendedFileTool slug={slug} locale={locale}/>:slug==="qr-code-generator"?<section className="glass mt-8 max-w-xl rounded-card p-6"><label className="block text-sm text-mute">{t.textUrl}<input value={qrText} onChange={e=>{setQrText(e.target.value);setQrImage("")}} maxLength={1500} placeholder="https://example.com" className="mt-2 h-12 w-full rounded-lg border border-line bg-ink px-3 text-text"/></label><button disabled={!qrText.trim()} onClick={()=>{setUtilityResult("Generating QR code…");void import("qrcode").then(({default:QRCode})=>QRCode.toDataURL(qrText,{width:360,margin:2,errorCorrectionLevel:"M"})).then(image=>{setQrImage(image);setUtilityResult("")}).catch(()=>setUtilityResult("Could not generate a QR code for this input."))}} className="key mt-4 rounded-lg px-5 py-3 disabled:opacity-50">{t.generateQR}</button>{qrImage&&<div className="mt-5"><img src={qrImage} alt={t.generateQR} className="mx-auto w-64 rounded-lg bg-white p-2"/><a href={qrImage} download="godafe-qr-code.png" className="mt-3 inline-block text-cyan underline">{t.download} PNG</a></div>}<p aria-live="polite" className="mt-3 text-cyan">{/^(Choose a|Date of birth cannot|Generating QR|Could not generate)/.test(utilityResult)?status(utilityResult):utilityResult}</p><p className="mt-2 text-sm text-mute">{t.qrLocal}</p></section>:slug==="age-calculator"?<section className="glass mt-8 max-w-2xl rounded-card p-6"><label className="block text-sm text-mute">{t.birth}<input type="date" value={birthDate} max={new Date().toISOString().slice(0,10)} onChange={e=>setBirthDate(e.target.value)} className="mt-2 h-12 rounded-lg border border-line bg-ink px-3 text-text"/></label><button className="key mt-4 rounded-lg px-5 py-3" onClick={()=>{if(!birthDate){setUtilityResult("Choose a date of birth.");return}const d=new Date(`${birthDate}T00:00:00`),now=new Date();if(d>now){setUtilityResult("Date of birth cannot be in the future.");return}let years=now.getFullYear()-d.getFullYear(),months=now.getMonth()-d.getMonth(),days=now.getDate()-d.getDate();if(days<0){months--;days+=new Date(now.getFullYear(),now.getMonth(),0).getDate()}if(months<0){years--;months+=12}setUtilityResult(`${num.format(years)} ${t.years}, ${num.format(months)} ${t.months}, ${num.format(days)} ${t.days}`)}}>{t.calcAge}</button><p aria-live="polite" className="mt-4 text-cyan">{/^(Choose a|Date of birth cannot|Generating QR|Could not generate)/.test(utilityResult)?status(utilityResult):utilityResult}</p></section>:slug==="date-converter"?<section className="glass mt-8 max-w-2xl rounded-card p-6"><label className="block text-sm text-mute">{t.date}<input type="date" value={calendarDate} onChange={e=>setCalendarDate(e.target.value)} className="mt-2 h-12 rounded-lg border border-line bg-ink px-3 text-text"/></label><button className="key mt-4 rounded-lg px-5 py-3" onClick={()=>{if(!calendarDate){setUtilityResult("Choose a Gregorian date.");return}const d=new Date(`${calendarDate}T12:00:00Z`);const fmt=(cal:string)=>new Intl.DateTimeFormat(locale+"-u-ca-"+cal,{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}).format(d);setUtilityResult(`${t.date}: ${new Intl.DateTimeFormat(locale,{dateStyle:"long",timeZone:"UTC"}).format(d)} · Shamsi: ${fmt("persian")} · Hijri: ${fmt("islamic")}`)}}>{t.convertDate}</button><p aria-live="polite" className="mt-4 text-cyan">{/^(Choose a|Date of birth cannot|Generating QR|Could not generate)/.test(utilityResult)?status(utilityResult):utilityResult}</p><p className="mt-2 text-sm text-mute">{t.calendarNote}</p></section>:slug==="tasbih-counter"?<section className="glass mt-8 max-w-md rounded-card p-6 text-center"><p className="readout text-6xl">{num.format(counter)}</p><button className="key mt-6 min-h-14 w-full rounded-xl text-lg" onClick={()=>setCounter(n=>n+1)}>{t.count}</button><button className="key-quiet mt-3 min-h-11 rounded-lg px-5" onClick={()=>setCounter(0)}>{t.reset}</button><p className="mt-3 text-sm text-mute">{t.counterNote}</p></section>:<section className="glass mt-8 max-w-2xl rounded-card p-6"><label className="block text-sm text-mute">{slug==="pdf-merger"?t.chooseMany:t.choose}<input type="file" disabled={!available} multiple={slug === "pdf-merger"} accept={slug.startsWith("csv-") ? ".csv,text/csv" : pdfTools.includes(slug) ? "application/pdf,.pdf" : undefined} onChange={(e) => { const files=Array.from(e.target.files??[]); setFile(files[0]??null); setSelectedFiles(files); setMessage(""); }} className="mt-2 block w-full rounded-lg border border-line bg-ink p-3"/></label>
      {pdfTools.includes(slug)&&slug!=="pdf-merger"&&<label className="mt-4 block text-sm text-mute">{slug==="organize-pdf-pages"?t.order:t.pages}<input value={pageInput} onChange={e=>setPageInput(e.target.value)} placeholder={slug==="organize-pdf-pages"?"3, 1, 2":"1, 3-5"} className="mt-2 h-11 w-full rounded-lg border border-line bg-ink px-3 text-text"/></label>}{slug==="pdf-watermark"&&<label className="mt-4 block text-sm text-mute">{t.watermark}<input value={watermark} onChange={e=>setWatermark(e.target.value)} maxLength={120} className="mt-2 h-11 w-full rounded-lg border border-line bg-ink px-3 text-text"/></label>}{slug === "csv-converter-hub" && <label className="mt-4 block text-sm text-mute">{t.output}<select aria-label={t.output} value={format} onChange={(e) => setFormat(e.target.value)} className="mt-2 h-11 rounded-lg border border-line bg-ink px-3 text-text">{csvFormats.map((x) => <option key={x} value={x}>{x.toUpperCase()}</option>)}</select></label>}
      <button disabled={!file || !available || slug === "pdf-merger" && selectedFiles.length < 2} onClick={() => void convert()} className="key mt-5 min-h-12 rounded-xl px-5 disabled:opacity-50">{t.process}</button><p aria-live="polite" className="mt-4 text-cyan">{status(message)}</p><p className="mt-4 text-sm text-mute">{t.local}</p></section>}
      <article className="mt-10 max-w-3xl">
        <h2 className="wide text-2xl">{fill(t.how,{name:localTool!.name})}</h2>
        <ol className="mt-4 list-decimal space-y-2 ps-5 text-mute">{[t.step1,t.step2,t.step3].map(step=><li key={step}>{step}</li>)}</ol>
        <h2 className="wide mt-8 text-xl">{t.limits}</h2>
        <p className="mt-3 text-mute">{localTool!.note}</p>
        {isPdfPageTool(slug)?<PdfPageGuide slug={slug} locale={locale}/>:isPhotoTool(slug)?<PhotoGuide slug={slug} locale={locale}/>:locale==="en"?<p className="mt-3 text-mute">{guideText(tool[0],tool[2])}</p>:<details className="mt-4 border-y border-line py-3"><summary className="cursor-pointer">{t.details}</summary><p lang="en" dir="ltr" className="mt-3 text-mute">{guideText(tool[0],tool[2])}</p></details>}
        {slug==="pdf-compressor"&&<PdfCompressionGuide locale={locale}/>}
        <h2 className="wide mt-8 text-xl">{t.faq}</h2>
        <details className="mt-3 border-y border-line py-4"><summary className="cursor-pointer font-semibold">{t.privacyQ}</summary><p className="mt-3 text-mute">{t.privacyA}</p></details><details className="border-b border-line py-4"><summary className="cursor-pointer font-semibold">{t.reviewQ}</summary><p className="mt-3 text-mute">{t.reviewA}</p></details>
        <a className="mt-6 inline-block text-cyan underline" href={filePath("",locale)}>{t.browse}</a>
      </article>
      <section className="mt-10"><h2 className="wide text-2xl">{t.related}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{relatedFileTools(asliTools,slug).map(item=><a key={item[0]} href={filePath(item[0],locale)} className="glass rounded-card p-4 text-cyan">{localFileTool(item,locale).name}</a>)}</div></section>
    </>}
    <nav aria-label="Languages" className="mt-12 flex flex-wrap gap-2">{fileLanguages.map(code=><a key={code} lang={code} hrefLang={code} href={filePath(slug,code)} aria-current={code===locale?"page":undefined} className="rounded-lg border border-line px-3 py-2 text-sm hover:border-cyan">{seoLocales[code as keyof typeof seoLocales].name}</a>)}</nav>
  </main><Footer/></>;
}
