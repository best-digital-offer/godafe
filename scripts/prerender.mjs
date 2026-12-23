import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const seoSource = await readFile(path.join(root, "src/i18n/seo.ts"), "utf8");
const compiled = ts.transpileModule(seoSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { seoLocales } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const template = await readFile(path.join(root, "dist/index.html"), "utf8");
const legalPages = JSON.parse(await readFile(path.join(root, "src/legalPages.json"), "utf8"));
const toolSourceText = await readFile(path.join(root, "src/ToolPage.tsx"), "utf8");
const toolSource = ts.createSourceFile("ToolPage.tsx", toolSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function findInitializer(variableName) {
  let initializer;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === variableName) initializer = node.initializer;
    ts.forEachChild(node, visit);
  };
  visit(toolSource);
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
  throw new Error(`Unsupported tool catalogue syntax: ${node.getText(toolSource).slice(0, 80)}`);
}
const coreTools = readLiteral(findInitializer("tools"));
const toolExplanations = readLiteral(findInitializer("explanations"));
const origin = "https://godafe.vercel.app";
const tools = ["internet-speed-test", "wifi-speed-test", "ping-test"];
const localeIds = {
  en: "en_US", fr: "fr_FR", de: "de_DE", es: "es_ES", pt: "pt_BR", nl: "nl_NL", it: "it_IT",
  hi: "hi_IN", id: "id_ID", tr: "tr_TR", ar: "ar_SA", ja: "ja_JP", zh: "zh_CN", ru: "ru_RU", ko: "ko_KR",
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
  const [title, description] = localeData[slug === "internet-speed-test" ? "speed" : slug === "wifi-speed-test" ? "wifi" : "ping"];
  const canonical = `${origin}/${locale === "en" ? "" : `${locale}/`}${slug}/`;
  const displayTitle = title.replace(/\s*\|\s*Godafe\s*$/i, "");
  let html = template.replace('<html lang="en">', `<html lang="${locale}">`);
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
    const href = `${origin}/${code === "en" ? "" : `${code}/`}${slug}/`;
    return `<link rel="alternate" hreflang="${code}" href="${href}" />`;
  });
  alternates.push(`<link rel="alternate" hreflang="x-default" href="${origin}/${slug}/" />`);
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

  const related = tools.filter((item) => item !== slug).map((item) => {
    const pair = item === "internet-speed-test" ? localeData.speed : item === "wifi-speed-test" ? localeData.wifi : localeData.ping;
    const href = `${origin}/${locale === "en" ? "" : `${locale}/`}${item}/`;
    return `<li><a href="${href}">${escapeHtml(pair[0].replace(/\s*\|\s*Godafe\s*$/i, ""))}</a></li>`;
  }).join("");
  const landingGuide = locale === "en" && slug === "internet-speed-test" ? `<section><h2>How to check your internet speed</h2><p>Pause downloads and cloud backups, connect to your usual WiFi or Ethernet, and run the test. Repeat at another time if your connection is busy.</p><h2>What do download, upload, ping and jitter mean?</h2><p>Download speed is how quickly data reaches your device. Upload speed is how quickly your device sends data. Ping is response time in milliseconds, and jitter describes how that response time varies. Mbps measures megabits per second.</p><h2>Why can speed test results change?</h2><p>Results are a snapshot of the route between your device and the test endpoint. WiFi signal, other devices, provider congestion, server load and time of day can affect the measurement. Compare repeated tests and use Ethernet when you want to check whether WiFi is the limiting factor.</p><h2>Internet speed test questions</h2><h3>How do I test my internet speed?</h3><p>Keep this page open, pause other network activity if possible, and select Start speed test. The page measures download, upload, ping and jitter without requiring registration.</p><h3>Is a WiFi speed test the same as an internet speed test?</h3><p>A test over WiFi includes both the wireless connection and the route to the test endpoint. It cannot isolate WiFi from the router or internet provider.</p><h3>Does one result represent every app?</h3><p>No. Games, video calls and websites may use different servers and routes. Use the result as a connection snapshot and compare it with the experience you are troubleshooting.</p></section>` : "";
  const staticContent = `<div id="root"><main><h1>${escapeHtml(displayTitle)}</h1><p>${escapeHtml(description)}</p><p>${escapeHtml(description)}</p>${landingGuide}<nav aria-label="Related connection tests"><ul>${related}</ul></nav></main></div>`;
  html = html.replace(/<div id="root">[\s\S]*?\n    <\/div>/, staticContent);

  const output = path.join(root, "dist", ...(locale === "en" ? [] : [locale]), slug, "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
}

for (const locale of Object.keys(seoLocales)) {
  for (const slug of tools) await renderPage(locale, slug);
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
const homepageFaq = [
  { question: "Why can speed test results differ?", answer: "Endpoint, route, server load, WiFi quality and competing traffic can all change the measurement. A browser test is one snapshot, not a guarantee for every app." },
  { question: "Does a browser ping test use ICMP?", answer: "No. Browser tools time web requests and cannot send ICMP echo packets. Their timing includes server and browser processing." },
];
const homepageSchema = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: homepageFaq.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }).replace(/</g, "\\u003c");
const homepageIntro = `<main class="shell"><script type="application/ld+json">${homepageSchema}</script><h1>Free internet speed test and network tools</h1><p>Check download, upload, browser request timing and WiFi performance. Explore practical guides for the network tools below. Results are informational snapshots and can vary with device, server and route.</p><section><h2>How to get a useful speed test</h2><ol><li>Pause large downloads and backups on your network.</li><li>Use your normal connection, and try Ethernet if you want to compare with WiFi.</li><li>Run the test more than once and compare results taken under similar conditions.</li></ol></section><section><h2>Internet and network tool guides</h2>${coreGroups.map(([category, items]) => `<section><h3>${escapeHtml(category)}</h3><ul>${items.map(([slug, name, description]) => `<li><article><h4><a href="/${slug}/">${escapeHtml(name)}</a></h4><p>${escapeHtml(description)}</p><p><strong>How it works:</strong> ${escapeHtml(explain(slug, description))}</p><details><summary>How should I use this result?</summary><p>Read the measurement method and limitations on the tool page. Repeat network checks under similar conditions; calculations depend on the values and units entered.</p></details></article></li>`).join("")}</ul></section>`).join("")}</section><section><h2>More browser-based tools</h2><p>Explore PDF, CSV, image conversion and everyday utility guides in the <a href="/file-tools/">file tools directory</a>. Tool pages explain which operations are available locally in your browser and which remain guide-only.</p><h2>Common speed test questions</h2><h3>Why can speed test results differ?</h3><p>${escapeHtml(homepageFaq[0].answer)}</p><h3>Does a browser ping test use ICMP?</h3><p>${escapeHtml(homepageFaq[1].answer)}</p></section><p>Read our <a href="/methodology/">testing methodology</a>, <a href="/privacy/">privacy policy</a>, and <a href="/contact/">contact details</a>.</p></main>`;
const rootStart = template.indexOf('<div id="root">');
const rootEnd = template.indexOf("\n    </div>", rootStart) + "\n    </div>".length;
if (rootStart < 0 || rootEnd < 0) throw new Error("Could not locate homepage root in built HTML");
await writeFile(path.join(root, "dist/index.html"), template.slice(0, rootStart) + `<div id="root">${homepageIntro}</div>` + template.slice(rootEnd));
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
const oldSpeedPage = await readFile(path.join(root, "dist/internet-speed-test/index.html"), "utf8");
const legacyPage = oldSpeedPage.replaceAll(`${origin}/internet-speed-test/`, `${origin}/products/test/`);
const legacyOutput = path.join(root, "dist/products/test/index.html");
await mkdir(path.dirname(legacyOutput), { recursive: true });
await writeFile(legacyOutput, legacyPage);
let sitemap = await readFile(path.join(root, "dist/sitemap.xml"), "utf8");
for (const slug of [...coreTools.map(([toolSlug]) => toolSlug), ...Object.keys(legalPages)]) {
  const url = `${origin}/${slug}/`;
  if (!sitemap.includes(url)) sitemap = sitemap.replace("</urlset>", `<url><loc>${url}</loc></url>\n</urlset>`);
}
await writeFile(path.join(root, "dist/sitemap.xml"), sitemap);
console.log(`Pre-rendered ${Object.keys(seoLocales).length * tools.length} localized diagnostics pages, ${coreTools.length} core tool guides and ${Object.keys(legalPages).length} policy pages.`);

