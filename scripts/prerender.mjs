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
console.log(`Pre-rendered ${Object.keys(seoLocales).length * tools.length} localized diagnostics pages and ${Object.keys(legalPages).length} policy pages.`);

