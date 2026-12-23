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
  const staticContent = `<div id="root"><main><h1>${escapeHtml(displayTitle)}</h1><p>${escapeHtml(description)}</p><p>${escapeHtml(description)}</p><nav aria-label="Related connection tests"><ul>${related}</ul></nav></main></div>`;
  html = html.replace(/<div id="root">[\s\S]*?\n    <\/div>/, staticContent);

  const output = path.join(root, "dist", ...(locale === "en" ? [] : [locale]), slug, "index.html");
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, html);
}

for (const locale of Object.keys(seoLocales)) {
  for (const slug of tools) await renderPage(locale, slug);
}
const oldSpeedPage = await readFile(path.join(root, "dist/internet-speed-test/index.html"), "utf8");
const legacyPage = oldSpeedPage.replaceAll(`${origin}/internet-speed-test/`, `${origin}/products/test/`);
const legacyOutput = path.join(root, "dist/products/test/index.html");
await mkdir(path.dirname(legacyOutput), { recursive: true });
await writeFile(legacyOutput, legacyPage);
console.log(`Pre-rendered ${Object.keys(seoLocales).length * tools.length} localized diagnostics pages.`);

