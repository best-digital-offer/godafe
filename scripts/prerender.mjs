import {localNetworkSlugs,localNetworkDetails,localNetworkRelated,localNetworkReferences,isLocalNetworkTool} from "../src/localNetworkCopy.mjs";
import {isPlanningTool,planningReferences} from "../src/bandwidthPlanningCopy.mjs";
import {connectionSlugs,connectionDetails,connectionRelated,connectionReferences,isConnectionTool} from "../src/connectionCopy.mjs";
import {speedFocusSlugs,speedFocusDetails,speedFocusRelated,speedFocusReferences,isSpeedFocus} from "../src/speedFocusCopy.mjs";
import {networkLookupSlugs,lookupDetails,lookupReferences,isNetworkLookup} from "../src/networkLookupCopy.mjs";
import {networkDiagnosticSlugs,networkDiagnosticLocales,diagnosticDetails,diagnosticReferences,isNetworkDiagnostic} from "../src/networkDiagnosticCopy.mjs";
import {networkCalculatorSlugs,networkCalcLocales,networkCalcDetails,isNetworkCalculator} from "../src/networkCalcCopy.mjs";
import {isPdfImageTool,pdfImageDetails} from "../src/pdfImageCopy.mjs";
import {isMathDateTool} from "../src/mathDateCopy.mjs";
import {isCalculatorTool,calculatorCopy} from "../src/calculatorCopy.mjs";
import {isPhotoTool,photoDetails} from "../src/photoCopy.mjs";
import {pdfPageCopy,isPdfPageTool} from "../src/pdfPageCopy.mjs";
import {pdfCompressionCopy} from "../src/pdfCompressionCopy.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";
import {fileLanguages,filePath,fileText,localFileTool,fileCategory,relatedFileTools,fill} from "../src/fileLocales.mjs";

const root = process.cwd();
const seoSource = await readFile(path.join(root, "src/i18n/seo.ts"), "utf8");
const compiled = ts.transpileModule(seoSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { seoLocales } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const origin = "https://www.godafe.com";
const localized = JSON.parse(await readFile(path.join(root, "src/content/localized.json"), "utf8"));
const editorial = JSON.parse(await readFile(path.join(root, "src/content/editorial.json"), "utf8"));
const internationalGuides = JSON.parse(await readFile(path.join(root, "src/content/international-guides.json"), "utf8"));
const template = (await readFile(path.join(root, "dist/index.html"), "utf8"));
const legalPages = JSON.parse(await readFile(path.join(root, "src/legalPages.json"), "utf8"));
const toolSourceText = await readFile(path.join(root, "src/ToolPage.tsx"), "utf8");
const toolSource = ts.createSourceFile("ToolPage.tsx", toolSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function findInitializer(variableName, source = toolSource) {
  let initializer;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === variableName) initializer = node.initializer;
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!initializer) throw new Error(`Missing tool catalogue value: ${variableName}`);
  return initializer;
}
function readLiteral(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(readLiteral);
  if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map((property) => {
    if (!ts.isPropertyAssignment(property)) throw new Error("Unsupported tool catalogue property");
    const key = ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) ? property.name.text : undefined;
    if (!key) throw new Error("Unsupported tool catalogue key");
    return [key, readLiteral(property.initializer)];
  }));
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return readLiteral(node.expression);
  if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "Set") return new Set(readLiteral(node.arguments[0]));
  throw new Error(`Unsupported tool catalogue syntax: ${node.getText(toolSource).slice(0, 80)}`);
}
const networkSourceText = await readFile(path.join(root, "src/networkCatalogue.ts"), "utf8");
const networkSource = ts.createSourceFile("networkCatalogue.ts", networkSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const coreTools = readLiteral(findInitializer("tools", networkSource));
const toolExplanations = readLiteral(findInitializer("explanations", networkSource));
const guideTitles = readLiteral(findInitializer("guides"));
const guideSlugs = readLiteral(findInitializer("guideSlugs"));
const guideBodies = guideSlugs.map(slug => editorial[slug].summary);
const asliSourceText = await readFile(path.join(root, "src/asliTools.ts"), "utf8");
const asliSource = ts.createSourceFile("asliTools.ts", asliSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const fileTools = readLiteral(findInitializer("allAsliTools", asliSource));
const fileToolSourceText = await readFile(path.join(root, "src/fileToolAvailability.ts"), "utf8");
const fileToolSource = ts.createSourceFile("fileToolAvailability.ts", fileToolSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const csvFormats = readLiteral(findInitializer("csvFormats", fileToolSource));
const pdfTools = readLiteral(findInitializer("pdfTools", fileToolSource));
const rasterFormats = readLiteral(findInitializer("rasterFormats", fileToolSource));
const {extendedToolGuide}=await import(`data:text/javascript;base64,${Buffer.from(ts.transpileModule(fileToolSourceText,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString("base64")}`);
const extendedTools=readLiteral(findInitializer("extendedTools",fileToolSource));
const fileToolAvailable = (slug) => (slug.startsWith("csv-to-") && csvFormats.includes(slug.slice("csv-to-".length))) || pdfTools.includes(slug) || ["csv-converter-hub", "qr-code-generator", "percentage-calculator", "date-calculator", "age-calculator", "date-converter", "tasbih-counter"].includes(slug) || rasterFormats.has(slug) || extendedTools.includes(slug);
const tools = ["internet-speed-test", "wifi-speed-test", "ping-test"];
const localizedRoutes=[...new Set([...tools,...networkCalculatorSlugs,...networkDiagnosticSlugs,...networkLookupSlugs,...speedFocusSlugs,...connectionSlugs,...localNetworkSlugs])];
const toolPath = (slug, locale = "en") => locale === "en" ? (slug === "internet-speed-test" ? "/products/test" : `/${slug}/`) : `/${locale}/${slug}/`;
const kind = slug => slug === "wifi-speed-test" ? "wifi" : slug === "ping-test" ? "ping" : "speed";
const langLinks = slug => Object.entries(seoLocales).map(([code, value]) => `<li><a lang="${code}" hreflang="${code}" href="${toolPath(slug, code)}">${escapeHtml(value.name)}</a></li>`).join("");
const localeIds = {
  en: "en_US", fr: "fr_FR", de: "de_DE", es: "es_ES", pt: "pt_BR", nl: "nl_NL", it: "it_IT",
  hi: "hi_IN", id: "id_ID", tr: "tr_TR", ar: "ar_SA", ja: "ja_JP", zh: "zh_CN", ru: "ru_RU", ko: "ko_KR", fi: "fi_FI",
};
const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function setMeta(html, attribute, name, content) {
  const escapedName = escapeRegExp(name);
  const matcher = new RegExp(`<meta\\b(?=[^>]*\\b${attribute}="${escapedName}")[^>]*>`, "i");
  const replacement = `<meta ${attribute}="${name}" content="${escapeHtml(content)}" />`;
  return matcher.test(html) ? html.replace(matcher, replacement) : html.replace("</head>", `  ${replacement}\n  </head>`);
}

async function renderPage(locale, slug) {
  const localeData = seoLocales[locale];
  const calc=isNetworkCalculator(slug),diag=isNetworkDiagnostic(slug),lookup=isNetworkLookup(slug),focus=isSpeedFocus(slug),connection=isConnectionTool(slug),localNet=isLocalNetworkTool(slug),details=calc?networkCalcDetails(slug,locale):diag?diagnosticDetails(slug,locale):lookup?lookupDetails(slug,locale):focus?speedFocusDetails(slug,locale):connection?connectionDetails(slug,locale):localNet?localNetworkDetails(slug,locale):null;
  const [title, description] = details?[details.title+" | Godafe",details.description]:localeData[kind(slug)];
  const canonical = origin + toolPath(slug, locale);
  const displayTitle = title.replace(/\s*\|\s*Godafe\s*$/i, "");
  let html = template.replace('<html lang="en">', `<html lang="${locale}"${locale === "ar" ? ' dir="rtl"' : ""}>`);
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = setMeta(html, "name", "description", description);
  html = setMeta(html, "property", "og:type", "website");
  html = setMeta(html, "property", "og:site_name", "Godafe");
  html = setMeta(html, "property", "og:url", canonical);
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", description);
  html = setMeta(html, "property", "og:locale", localeIds[locale] ?? "en_US");
  html = setMeta(html, "name", "twitter:card", "summary_large_image");
  html = setMeta(html, "name", "twitter:title", title);
  html = setMeta(html, "name", "twitter:description", description);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);

  const alternates = Object.keys(seoLocales).map((code) => {
    const href = origin + toolPath(slug, code);
    return `<link rel="alternate" hreflang="${code}" href="${href}" />`;
  });
  alternates.push(`<link rel="alternate" hreflang="x-default" href="${origin + toolPath(slug)}" />`);
  html = html.replace("</head>", `  ${alternates.join("\n  ")}\n  </head>`);

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: displayTitle,
    description,
    url: canonical,
    inLanguage: locale,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="godafe-tool-schema" type="application/ld+json">${JSON.stringify(schema)}</script>`);

  const related = (calc?["internet-speed-test",...networkCalculatorSlugs,...(slug==="gaming-speed-calculator"?["ping-test","jitter-test"]:[])]:diag?["internet-speed-test","dns-lookup","what-is-my-ip",...networkDiagnosticSlugs]:lookup?["internet-speed-test",...networkLookupSlugs]:focus?speedFocusRelated(slug):connection?connectionRelated(slug):localNet?localNetworkRelated(slug):localizedRoutes).filter(item=>item!==slug).map(item => {
    const name=isNetworkCalculator(item)?networkCalcDetails(item,locale).title:isNetworkDiagnostic(item)?diagnosticDetails(item,locale).title:isNetworkLookup(item)?lookupDetails(item,locale).title:isSpeedFocus(item)?speedFocusDetails(item,locale).title:isConnectionTool(item)?connectionDetails(item,locale).title:isLocalNetworkTool(item)?localNetworkDetails(item,locale).title:localeData[kind(item)][0].replace(/\s*\|\s*Godafe\s*$/i,"");
    return `<li><a href="${toolPath(item,locale)}">${escapeHtml(name)}</a></li>`;
  }).join("");
  const copy = localized[locale];
  const calcCopy=networkCalcLocales[locale],diagCopy=networkDiagnosticLocales[locale];
  const landingGuide = (details?[[(diag||lookup||focus||connection||localNet)?diagCopy.methodLabel:calcCopy.methodLabel,details.method],[(diag||lookup||focus||connection||localNet)?diagCopy.exampleLabel:calcCopy.exampleLabel,details.example]]:copy[kind(slug)]).map(([heading, body]) => `<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(body)}</p></section>`).join("");
  const extra = !calc && !diag && !lookup && !focus && !connection && !localNet && locale === "en" ? '<li><a href="/methodology/">Testing methodology</a></li>' : "";
  const localGuideGroup=calc||diag||lookup||focus||connection||localNet?undefined:internationalGuides[locale];
  const localGuideLinks=localGuideGroup?`<section><h2>${escapeHtml(localGuideGroup.title)}</h2><ul>${localGuideGroup.articles.map(a=>`<li><a href="/${locale}/guides/${a.slug}/">${escapeHtml(a.title)}</a></li>`).join("")}</ul><a href="/${locale}/guides/">${escapeHtml(localGuideGroup.allLabel)}</a></section>`:"";
  const diagnosticExtra=(diag||lookup||focus||connection||localNet)?`<section><h2>${escapeHtml(diagCopy.limitsLabel)}</h2><p>${escapeHtml(details.limits)}</p></section>${slug==="packet-loss-test"?`<section><h2>ICMP — ${escapeHtml(diagCopy.missing)}</h2><p>${escapeHtml(details.manual)}</p><pre dir="ltr">Windows: ping -n 20 192.168.1.1
macOS / Linux: ping -c 20 192.168.1.1</pre></section>`:""}<section><h2>${escapeHtml(diagCopy.references)}</h2><ul>${(lookup?lookupReferences(slug):focus?speedFocusReferences(locale):connection?connectionReferences(slug,locale):localNet?localNetworkReferences(slug,locale):diagnosticReferences(slug)).map(([label,url])=>`<li><a href="${url}">${escapeHtml(label)}</a></li>`).join("")}</ul></section>`:"";
  const planningExtra=isPlanningTool(slug)&&planningReferences(slug).length?`<section><h2>${escapeHtml(diagCopy.references)}</h2><ul>${planningReferences(slug).map(([name,url])=>`<li><a href="${escapeHtml(url)}">${escapeHtml(name)}</a></li>`).join("")}</ul></section>`:"";
  const staticContent = `<div id="root"><main><h1>${escapeHtml(displayTitle)}</h1><p>${escapeHtml(description)}</p>${diag||lookup||focus||connection||localNet?"":`<p>${escapeHtml(calc?(details?.limits??calcCopy.limits):copy.limits)}</p>`}${landingGuide}${diagnosticExtra}${planningExtra}${localGuideLinks}<nav aria-label="${escapeHtml(copy.links)}"><h2>${escapeHtml(copy.links)}</h2><ul>${related}${extra}</ul></nav><nav aria-label="Languages"><ul>${langLinks(slug)}</ul></nav></main></div>`;
  html = html.replace(/<div id="root">[\s\S]*?\n    <\/div>/, staticContent);

  const output = path.join(root, "dist", ...toolPath(slug, locale).split("/").filter(Boolean), "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
}

for (const locale of Object.keys(seoLocales)) {
  for (const slug of localizedRoutes) await renderPage(locale, slug);
}
const coreGroups = [
  ["Speed tests", coreTools.slice(0, 10)], ["Network diagnostics", coreTools.slice(10, 20)],
  ["IP tools", coreTools.slice(20, 26)], ["Calculators", coreTools.slice(26, 35)], ["WiFi tools", coreTools.slice(35)],
];
const explain = (slug, description) => toolExplanations[slug] ?? description;
const guidePage = (slug, name, description) => {
  const method = explain(slug, description);
  const isCalculation = slug.includes("calculator") || slug.includes("converter");
  const faqQuestion = isCalculation ? `Is the ${name.toLowerCase()} result exact?` : `Does the ${name.toLowerCase()} guarantee my internet provider's speed?`;
  const faqAnswer = isCalculation
    ? "It calculates from your entered values and unit assumptions. Real transfers may take longer because of overhead, server limits or changing throughput."
    : "No. A browser result is a snapshot of one device and route at one time. It does not certify an internet plan or predict every website, game or service.";
  const faq = [
    { question: `How does the ${name.toLowerCase()} work?`, answer: method },
    { question: faqQuestion, answer: faqAnswer },
  ];
  const schema = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }).replace(/</g, "\\u003c");
  return `<main class="shell py-12"><script type="application/ld+json">${schema}</script><p><a href="/">Home</a> / <a href="/tools/">Tools</a> / ${escapeHtml(name)}</p><h1>${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p><section><h2>How the ${escapeHtml(name.toLowerCase())} works</h2><p>${escapeHtml(method)}</p></section><section><h2>How to use this tool</h2><ol><li>Read the measurement method and its limits.</li><li>Enter the requested value or start the check.</li><li>Review the result with its units and repeat under similar conditions if needed.</li></ol></section><section><h2>Frequently asked questions</h2><h3>How does the ${escapeHtml(name.toLowerCase())} work?</h3><p>${escapeHtml(method)}</p><h3>${escapeHtml(faqQuestion)}</h3><p>${escapeHtml(faqAnswer)}</p></section><p>See the <a href="/methodology/">testing methodology</a>, <a href="/privacy/">privacy policy</a>, or <a href="/contact/">contact Godafe</a>.</p></main>`;
};
for (const [slug, name, description] of coreTools) {
  if (tools.includes(slug)||isNetworkCalculator(slug)||isNetworkDiagnostic(slug)||isNetworkLookup(slug)||isSpeedFocus(slug)||isConnectionTool(slug)||isLocalNetworkTool(slug)) continue;
  const title = `${name} | Godafe`;
  const desc = `${description} ${explain(slug, description)}`.slice(0, 155);
  const canonical = `${origin}/${slug}/`;
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = setMeta(html, "name", "description", desc);
  html = setMeta(html, "property", "og:type", "website");
  html = setMeta(html, "property", "og:site_name", "Godafe");
  html = setMeta(html, "property", "og:url", canonical);
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", desc);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
  html = html.replace(/<div id="root">[\s\S]*?\n    <\/div>/, `<div id="root">${guidePage(slug, name, description)}</div>`);
  const output = path.join(root, "dist", slug, "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
}
for (let index = 0; index < guideSlugs.length; index++) {
  const slug = `guide-${guideSlugs[index]}`;
  const titleText = guideTitles[index];
  const body = guideBodies[index];
  const title = `${titleText} | Godafe`;
  const description = `${body} Compare your own connection with the Godafe internet speed test.`.slice(0, 155);
  const canonical = `${origin}/${slug}/`;
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = setMeta(html, "name", "description", description);
  html = setMeta(html, "property", "og:type", "article");
  html = setMeta(html, "property", "og:site_name", "Godafe");
  html = setMeta(html, "property", "og:url", canonical);
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", description);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
  const entry = editorial[guideSlugs[index]];
  const related = entry.related.map(path => `<li><a href="${path === "products/test" ? "/products/test" : `/${path}/`}">${escapeHtml(path === "products/test" ? "Free internet speed test" : coreTools.find(([candidate]) => candidate === path)?.[1] ?? guideTitles[guideSlugs.indexOf(path.replace(/^guide-/,""))] ?? path)}</a></li>`).join("");
  const sections = entry.sections.map(([heading,body])=>`<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(body)}</p></section>`).join("");
  const sources = entry.sources.map(([name,href])=>`<li><a href="${escapeHtml(href)}">${escapeHtml(name)}</a></li>`).join("");
  const structured = JSON.stringify({"@context":"https://schema.org","@type":"Article",headline:titleText,description:entry.summary,mainEntityOfPage:canonical,dateModified:"2026-12-25",inLanguage:"en",author:{"@type":"Organization",name:"Godafe",url:origin+"/about/"},publisher:{"@type":"Organization",name:"Godafe",url:origin+"/about/"}}).replace(/</g,"\u003c");
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i,`<script type="application/ld+json">${structured}</script>`);
  const article = `<main class="shell py-12"><p><a href="/">Home</a> / <a href="/guides/">Guides</a></p><article><h1>${escapeHtml(titleText)}</h1><p>Godafe editorial guide · Updated December 25, 2026</p><p>${escapeHtml(entry.summary)}</p>${sections}<h2>Sources and further reading</h2><ul>${sources}</ul><p>Examples are illustrative calculations, not results from an independent lab. Read how Godafe measures connections in our <a href="/methodology/">methodology</a>.</p><h2>Try this with your own connection</h2><ul>${related}</ul><p><a href="/guides/">Back to all guides</a></p></article></main>`;
  html = html.replace(/<div id="root">[\s\S]*?\n    <\/div>/, `<div id="root">${article}</div>`);
  const output = path.join(root, "dist", slug, "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
}
const toolsDirectory = `<main class="shell py-12"><p><a href="/">Home</a> / Tools</p><h1>All Internet and Network Tools</h1><p>Choose a speed test, network check, IP lookup or calculator. Each tool page explains its method and limits, including what a browser can and cannot measure.</p>${coreGroups.map(([category, items]) => `<section><h2>${escapeHtml(category)}</h2><ul>${items.map(([slug, name, description]) => `<li><a href="${slug === "internet-speed-test" ? "/products/test" : `/${slug}/`}">${escapeHtml(name)}</a> — ${escapeHtml(description)}</li>`).join("")}</ul></section>`).join("")}<p>Need file and document utilities? <a href="/file-tools/">Browse file tools</a>.</p></main>`;
let toolsHtml = template.replace(/<title>[\s\S]*?<\/title>/i, "<title>All Internet and Network Tools | Godafe</title>");
toolsHtml = setMeta(toolsHtml, "name", "description", "Browse Godafe internet speed tests, network diagnostics, IP lookups and bandwidth calculators with clear notes about measurement limits.");
toolsHtml = setMeta(toolsHtml, "property", "og:url", `${origin}/tools/`);
toolsHtml = toolsHtml.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${origin}/tools/" />`);
toolsHtml = toolsHtml.replace(/<div id="root">[\s\S]*?\n    <\/div>/, `<div id="root">${toolsDirectory}</div>`);
await mkdir(path.join(root, "dist/tools"), { recursive: true });
await writeFile(path.join(root, "dist/tools/index.html"), toolsHtml);
const guideDirectory = `<main class="shell py-12"><p><a href="/">Home</a> / Guides</p><h1>Internet speed and network guides</h1><p>Plain-language explanations of speed, latency, WiFi and how to interpret browser measurements. Use a guide to choose a relevant check, then compare repeated results under similar conditions.</p><ul>${guideTitles.map((title, index) => `<li><article><h2><a href="/guide-${guideSlugs[index]}/">${escapeHtml(title)}</a></h2><p>${escapeHtml(guideBodies[index])}</p></article></li>`).join("")}</ul><p>Explore <a href="/tools/">all network tools</a> or read the <a href="/methodology/">testing methodology</a>.</p></main>`;
const languageGuideNav = `<nav aria-label="Guides in other languages"><ul>${Object.keys(internationalGuides).map(locale=>`<li><a lang="${locale}" href="/${locale}/guides/">${escapeHtml(seoLocales[locale].name)}</a></li>`).join("")}</ul></nav>`;
let guidesHtml = template.replace(/<title>[\s\S]*?<\/title>/i, "<title>Internet Speed and Network Guides | Godafe</title>");
guidesHtml = setMeta(guidesHtml, "name", "description", "Practical guides to internet speed, download and upload, ping, WiFi, Ethernet and speed test results.");
guidesHtml = setMeta(guidesHtml, "property", "og:url", `${origin}/guides/`);
guidesHtml = guidesHtml.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${origin}/guides/" />`);
guidesHtml = guidesHtml.replace(/<div id="root">[\s\S]*?\n    <\/div>/, `<div id="root">${guideDirectory}${languageGuideNav}</div>`);
await mkdir(path.join(root, "dist/guides"), { recursive: true });
await writeFile(path.join(root, "dist/guides/index.html"), guidesHtml);
const fileGuide = (slug, name, description) => {
  let how;
  if (pdfTools.includes(slug)) {
    const notes = {
      "pdf-merger": "Choose at least two PDFs. The browser reads each document and copies its pages into a new file in the order selected.",
      "pdf-splitter": "Enter one-based page numbers or ranges such as 1, 3-5. The output contains the selected pages in ascending page order.",
      "pdf-rotator": "Enter page numbers or ranges; leave the field empty to rotate every page. Selected pages turn 90 degrees clockwise.",
      "remove-pdf-pages": "Enter page numbers or ranges to remove. At least one page must remain in the output.",
      "organize-pdf-pages": "Enter the complete new page order as comma-separated one-based page numbers, such as 3, 1, 2.",
      "pdf-watermark": "Enter watermark text, then choose pages or leave the page field empty for all pages. The tool draws a light diagonal text mark.",
    };
    how = `${notes[slug]} Processing uses pdf-lib in your browser. Encrypted PDFs and very large files may fail or exceed available browser memory.`;
  } else if (extendedTools.includes(slug)) {
    how=extendedToolGuide(slug,description);
  } else if (slug.startsWith("csv-to-") || slug === "csv-converter-hub") {
    const target = slug === "csv-converter-hub" ? "the selected format" : slug.slice("csv-to-".length).toUpperCase();
    how = `Select a CSV file with a header row. The browser parses quoted fields and rows, then writes the data as ${target}. The contents stay in the browser. Review the output before importing it; special characters and target-format rules can affect how another app reads it.`;
  } else if (rasterFormats.has(slug)) {
    const output = slug.split("-to-")[1]?.toUpperCase() ?? "the selected image format";
    how = `Select an image your browser can decode and save the canvas as ${output}. Conversion runs in your browser. Image format support varies by browser; transparency can be lost when the output is JPG.`;
  } else if (slug === "qr-code-generator") how = "Enter text or a URL and generate a PNG QR code in the browser. Scan the downloaded image with a phone before printing or sharing it.";
  else if (slug === "age-calculator") how = "Choose a date of birth and calculate elapsed calendar years, months and days through today using the browser date. The date is not uploaded.";
  else if (slug === "date-converter") how = "Choose a Gregorian date. The browser displays the matching Gregorian, Persian (Shamsi) and calculated Islamic calendar dates. Islamic dates may differ by local observation.";
  else if (slug === "tasbih-counter") how = "Use Count to increase the number and Reset to return it to zero. The count stays in the current page session and is not saved.";
  else how = `${description} This route is currently a guide only; its dedicated conversion engine is not installed, so it cannot process a file in this version.`;
  return how;
};
const availableFileTools=fileTools.filter(([slug])=>fileToolAvailable(slug));
const fileAlternates=slug=>[...fileLanguages.map(code=>({code,href:origin+filePath(slug,code)})),{code:"x-default",href:origin+filePath(slug)}];
const fileLanguageNav=(slug,locale)=>`<nav aria-label="${escapeHtml(seoLocales[locale].name)}"><ul>${fileLanguages.map(code=>`<li><a lang="${code}" hreflang="${code}" href="${filePath(slug,code)}">${escapeHtml(seoLocales[code].name)}</a></li>`).join("")}</ul></nav>`;
const fileList=(locale,items=availableFileTools)=>`<ul>${items.map(item=>{const d=localFileTool(item,locale);return `<li><a href="${filePath(d.slug,locale)}">${escapeHtml(d.name)}</a> — ${escapeHtml(d.description)} <strong>${escapeHtml(fileText(locale).available)}</strong></li>`;}).join("")}</ul>`;
const fileToolList=fileList("en");
function fileHtml(locale,slug,title,description,body,schema){
 let html=template.replace('<html lang="en">',`<html lang="${locale}"${locale==="ar"?' dir="rtl"':""}>`);
 const canonical=origin+filePath(slug,locale);
 html=html.replace(/<title>[\s\S]*?<\/title>/i,`<title>${escapeHtml(title)}</title>`);
 for(const [attr,name,value] of [
   ["name","description",description],["name","robots","index,follow,max-image-preview:large"],
   ["property","og:type","website"],["property","og:site_name","Godafe"],["property","og:url",canonical],["property","og:title",title],["property","og:description",description],["property","og:locale",localeIds[locale]??"en_US"],["name","twitter:title",title],["name","twitter:description",description]
 ])html=setMeta(html,attr,name,value);
 html=html.replace(/<link\s+rel="canonical"[^>]*>/i,`<link rel="canonical" href="${canonical}" />`);
 html=html.replace("</head>",`${fileAlternates(slug).map(({code,href})=>`<link rel="alternate" hreflang="${code}" href="${href}" />`).join("\n")}\n</head>`);
 html=html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i,`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,"\\u003c")}</script>`);
 return html.replace(/<div id="root">[\s\S]*?\n    <\/div>/,`<div id="root">${body}</div>`);
}
async function writeFilePage(locale,slug,html){
 const output=path.join(root,"dist",...filePath(slug,locale).split("/").filter(Boolean),"index.html");
 await mkdir(path.dirname(output),{recursive:true});await writeFile(output,html);
}
for(const locale of fileLanguages){
 const t=fileText(locale),hub=filePath("",locale),home=locale==="en"?"/":toolPath("internet-speed-test",locale);
 for(const item of availableFileTools){
  const [slug,name,description]=item,d=localFileTool(item,locale);
  const how=fileGuide(slug,name,description);
  const ppc=pdfPageCopy(locale);
  const technical=(isCalculatorTool(slug)||isMathDateTool(slug))?`<p>${escapeHtml(calculatorCopy(locale).privacy)}</p>`:isPdfImageTool(slug)?`<p>${escapeHtml(pdfImageDetails(slug,locale).guide)}</p>`:isPhotoTool(slug)?`<p>${escapeHtml(photoDetails(slug,locale).guide)}</p>`:isPdfPageTool(slug)?`<p>${escapeHtml(slug==="pdf-merger"?ppc.mergeGuide:ppc.splitGuide)}</p>`:locale==="en"?`<p>${escapeHtml(how)}</p>`:`<details><summary>${escapeHtml(t.details)}</summary><p lang="en" dir="ltr">${escapeHtml(how)}</p></details>`;
  const faq=[[t.privacyQ,t.privacyA],[t.reviewQ,t.reviewA]];
  const related=relatedFileTools(availableFileTools,slug);
  const pc=slug==="pdf-compressor"?pdfCompressionCopy(locale):null;
  const compressionGuide=pc?`<section><h2>${escapeHtml(pc.howTitle)}</h2><p>${escapeHtml(pc.how)}</p><details><summary>${escapeHtml(pc.question)}</summary><p>${escapeHtml(pc.answer)}</p></details></section>`:"";
  const body=`<main id="main" class="shell py-12"><nav><a href="${home}">${escapeHtml(t.home)}</a> / <a href="${hub}">${escapeHtml(t.hub)}</a></nav><h1>${escapeHtml(d.name)}</h1><p>${escapeHtml(d.description)}</p><p><strong>${escapeHtml(t.available)}</strong></p><section><h2>${escapeHtml(fill(t.how,{name:d.name}))}</h2>${(isCalculatorTool(slug)||isMathDateTool(slug))?"":`<ol>${[t.step1,t.step2,t.step3].map(step=>`<li>${escapeHtml(step)}</li>`).join("")}</ol>`}<h2>${escapeHtml(t.limits)}</h2><p>${escapeHtml(d.note)}</p>${technical}</section>${compressionGuide}${(isCalculatorTool(slug)||isMathDateTool(slug))?"":`<section><h2>${escapeHtml(t.faq)}</h2>${faq.map(([q,a])=>`<details><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`).join("")}</section>`}<p><a href="${hub}">${escapeHtml(t.browse)}</a></p><section><h2>${escapeHtml(t.related)}</h2>${fileList(locale,related)}</section>${fileLanguageNav(slug,locale)}</main>`;
  const schema={"@context":"https://schema.org","@type":"WebApplication",name:d.name,description:d.description,url:origin+filePath(slug,locale),inLanguage:locale,applicationCategory:"UtilitiesApplication",operatingSystem:"Any",browserRequirements:"Requires JavaScript",isAccessibleForFree:true,offers:{"@type":"Offer",price:"0",priceCurrency:"USD"}};
  await writeFilePage(locale,slug,fileHtml(locale,slug,d.title,d.description,body,schema));
 }
 const hubSchema={"@context":"https://schema.org","@type":"CollectionPage",name:t.hubTitle,description:t.hubDesc,url:origin+hub,inLanguage:locale};
 const hubContent=`<main id="main" class="shell py-12"><p><a href="${home}">${escapeHtml(t.home)}</a> / ${escapeHtml(t.hub)}</p><h1>${escapeHtml(t.hubTitle)}</h1><p>${escapeHtml(t.hubDesc)}</p>${["docs","images","other"].map(category=>`<section><h2>${escapeHtml(t[category])}</h2>${fileList(locale,availableFileTools.filter(([slug])=>fileCategory(slug)===category))}</section>`).join("")}${fileLanguageNav("",locale)}</main>`;
 await writeFilePage(locale,"",fileHtml(locale,"",t.hubTitle+" | Godafe",t.hubDesc,hubContent,hubSchema));
}
const homepageFaq = [
  { question: "Why can speed test results differ?", answer: "Endpoint, route, server load, WiFi quality and competing traffic can all change the measurement. A browser test is one snapshot, not a guarantee for every app." },
  { question: "Does a browser ping test use ICMP?", answer: "No. Browser tools time web requests and cannot send ICMP echo packets. Their timing includes server and browser processing." },
];
const homepageSchema = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: homepageFaq.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }).replace(/</g, "\\u003c");
const homepageFileDirectory = `<details><summary>Browse all ${fileTools.length} file, document, image and utility tools</summary>${fileToolList}</details>`;
const homepageIntro = `<main class="shell"><script type="application/ld+json">${homepageSchema}</script><h1>Free internet speed test and network tools</h1><p>Check download, upload, browser request timing and WiFi performance. Explore practical guides for the network tools below. Results are informational snapshots and can vary with device, server and route.</p><section><h2>How to get a useful speed test</h2><ol><li>Pause large downloads and backups on your network.</li><li>Use your normal connection, and try Ethernet if you want to compare with WiFi.</li><li>Run the test more than once and compare results taken under similar conditions.</li></ol></section><section><h2>Internet and network tool guides</h2>${coreGroups.map(([category, items]) => `<section><h3>${escapeHtml(category)}</h3><ul>${items.map(([slug, name, description]) => `<li><article><h4><a href="${slug === "internet-speed-test" ? "/products/test" : `/${slug}/`}">${escapeHtml(name)}</a></h4><p>${escapeHtml(description)}</p><p><strong>How it works:</strong> ${escapeHtml(explain(slug, description))}</p><details><summary>How should I use this result?</summary><p>Read the measurement method and limitations on the tool page. Repeat network checks under similar conditions; calculations depend on the values and units entered.</p></details></article></li>`).join("")}</ul></section>`).join("")}</section><section><h2>More browser-based tools</h2><p>Explore PDF, CSV, image conversion and everyday utility guides in the <a href="/file-tools/">file tools directory</a>. Tool pages explain how the tools operate locally in your browser and what their limitations are.</p>${homepageFileDirectory}<h2>Common speed test questions</h2><h3>Why can speed test results differ?</h3><p>${escapeHtml(homepageFaq[0].answer)}</p><h3>Does a browser ping test use ICMP?</h3><p>${escapeHtml(homepageFaq[1].answer)}</p></section><p>Read our <a href="/methodology/">testing methodology</a>, <a href="/privacy/">privacy policy</a>, and <a href="/contact/">contact details</a>.</p></main>`;
const rootStart = template.indexOf('<div id="root">');
const rootEnd = template.indexOf("\n    </div>", rootStart) + "\n    </div>".length;
if (rootStart < 0 || rootEnd < 0) throw new Error("Could not locate homepage root in built HTML");
await writeFile(path.join(root, "dist/index.html"), template.slice(0, rootStart) + `<div id="root">${homepageIntro}<nav class="shell" aria-label="Choose your language"><h2>Choose your language</h2><ul>${langLinks("internet-speed-test")}</ul></nav></div>` + template.slice(rootEnd));
for (const [slug, page] of Object.entries(legalPages)) {
  const canonical = `${origin}/${slug}/`;
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(page.title)} | Godafe</title>`);
  html = setMeta(html, "name", "description", page.description);
  html = setMeta(html, "property", "og:type", "website");
  html = setMeta(html, "property", "og:site_name", "Godafe");
  html = setMeta(html, "property", "og:url", canonical);
  html = setMeta(html, "property", "og:title", `${page.title} | Godafe`);
  html = setMeta(html, "property", "og:description", page.description);
  html = setMeta(html, "name", "twitter:card", "summary");
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
  const sections = page.sections.map(({ heading, body }) => `<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(body)}</p></section>`).join("");
  const links = Object.entries(legalPages).map(([name, item]) => `<li><a href="/${name}/">${escapeHtml(item.title)}</a></li>`).join("");
  const staticContent = `<div id="root"><main><h1>${escapeHtml(page.title)}</h1>${sections}<nav aria-label="Policies and support"><ul>${links}</ul></nav></main></div>`;
  html = html.replace(/<div id="root">[\s\S]*?\n    <\/div>/, staticContent);
  const output = path.join(root, "dist", slug, "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
}
// Independently authored, localized informational guides; no hreflang mappings
// between articles with different topics. Every page has its own canonical.
const internationalPath=(locale,slug="")=>`/${locale}/guides/${slug?slug+"/":""}`;
for(const [locale,group] of Object.entries(internationalGuides)){
  for(const article of [null,...group.articles]){
    const pagePath=internationalPath(locale,article?.slug);
    const canonical=origin+pagePath;
    const headline=article?.title??group.title;
    const title=headline+" | Godafe";
    const description=article?.description??group.description;
    let html=template.replace('<html lang="en">',`<html lang="${locale}"${locale==="ar"?' dir="rtl"':""}>`);
    html=html.replace(/<title>[\s\S]*?<\/title>/i,`<title>${escapeHtml(title)}</title>`);
    for(const [attr,name,value] of [
      ["name","description",description],["property","og:type",article?"article":"website"],["property","og:url",canonical],["property","og:title",title],["property","og:description",description],["property","og:locale",localeIds[locale]],["name","twitter:title",title],["name","twitter:description",description]
    ]) html=setMeta(html,attr,name,value);
    html=html.replace(/<link\s+rel="canonical"[^>]*>/i,`<link rel="canonical" href="${canonical}" />`);
    html=html.replace(/<link\s+rel="alternate"[^>]*hreflang=[^>]*>/gi,"");
    const schema=article?{"@context":"https://schema.org","@type":"Article",headline,description,datePublished:"2026-12-25",dateModified:"2026-12-25",mainEntityOfPage:canonical,inLanguage:locale,author:{"@type":"Organization",name:"Godafe",url:origin+"/about/"},publisher:{"@type":"Organization",name:"Godafe"},citation:article.sources.map(([,url])=>url)}:
      {"@context":"https://schema.org","@type":"CollectionPage",name:headline,description,inLanguage:locale,url:canonical};
    html=html.replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,"");
    html=html.replace("</head>",`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,"\\u003c")}</script></head>`);
    const toolLabel=slug=>seoLocales[locale][kind(slug)][0].replace(/\s*\|\s*Godafe\s*$/i,"");
    const breadcrumb=`<nav><a href="${toolPath("internet-speed-test",locale)}">${escapeHtml(toolLabel("internet-speed-test"))}</a> / <a href="${internationalPath(locale)}">${escapeHtml(group.allLabel)}</a></nav>`;
    const sections=article?.sections.map(([h,b])=>`<section><h2>${escapeHtml(h)}</h2><p>${escapeHtml(b)}</p></section>`).join("")??"";
    const sources=article?.sources.map(([label,url])=>`<li><a href="${escapeHtml(url)}">${escapeHtml(label)}</a></li>`).join("")??"";
    const cards=group.articles.filter(a=>a.slug!==article?.slug).map(a=>`<article><h2><a href="${internationalPath(locale,a.slug)}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.description)}</p></article>`).join("");
    const content=article?`<article><h1>${escapeHtml(headline)}</h1><p>${escapeHtml(group.byline)} · ${escapeHtml(group.published)}</p><p>${escapeHtml(article.intro)}</p>${sections}<h2>${escapeHtml(group.relatedLabel)}</h2><p><a href="${toolPath(article.tool,locale)}">${escapeHtml(toolLabel(article.tool))}</a></p><h2>${escapeHtml(group.sourcesLabel)}</h2><ul>${sources}</ul><p>${escapeHtml(group.method)} <a href="/methodology/">${escapeHtml(group.methodLabel)}</a></p><section><h2>${escapeHtml(group.moreLabel)}</h2>${cards}</section></article>`:`<h1>${escapeHtml(headline)}</h1><p>${escapeHtml(description)}</p>${cards}`;
    html=html.replace(/<div id="root">[\s\S]*?\n    <\/div>/,`<div id="root"><main class="shell">${breadcrumb}${content}</main></div>`);
    const output=path.join(root,"dist",...pagePath.split("/").filter(Boolean),"index.html");
    await mkdir(path.dirname(output),{recursive:true});await writeFile(output,html);
  }
}

const sitemapPaths = new Set(["/", "/tools/", "/guides/", "/file-tools/"]);
for (const locale of Object.keys(seoLocales)) for (const slug of localizedRoutes) sitemapPaths.add(toolPath(slug, locale));
for (const [slug] of coreTools) if (!tools.includes(slug)) sitemapPaths.add(`/${slug}/`);
for (const slug of guideSlugs) sitemapPaths.add(`/guide-${slug}/`);
for (const [locale,group] of Object.entries(internationalGuides)) { sitemapPaths.add(internationalPath(locale)); for(const article of group.articles)sitemapPaths.add(internationalPath(locale,article.slug)); }
for (const slug of Object.keys(legalPages)) sitemapPaths.add(`/${slug}/`);
for(const locale of fileLanguages){sitemapPaths.add(filePath("",locale));for(const [slug] of availableFileTools)sitemapPaths.add(filePath(slug,locale));}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...sitemapPaths].map(item=>`  <url><loc>${origin}${item}</loc></url>`).join("\n") + "\n</urlset>\n";
await writeFile(path.join(root, "dist/sitemap.xml"), sitemap);
await writeFile(path.join(root, "dist/robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /backend/\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Pre-rendered ${Object.keys(seoLocales).length * (networkDiagnosticSlugs.length+2)} localized speed and diagnostic pages, ${Object.keys(seoLocales).length*networkLookupSlugs.length} localized DNS/IP lookup pages and ${Object.keys(seoLocales).length*networkCalculatorSlugs.length} localized network calculator pages, ${coreTools.length} core tool guides, ${guideSlugs.length} English editorial guides, ${Object.values(internationalGuides).reduce((count,g)=>count+g.articles.length,0)} localized articles and ${Object.keys(internationalGuides).length} localized guide hubs, ${availableFileTools.length*fileLanguages.length} localized file tool pages and ${Object.keys(legalPages).length} policy pages.`);




