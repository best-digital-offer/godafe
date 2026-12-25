export const csvFormats = ["json", "xml", "sql", "html", "markdown", "tsv", "yaml", "txt", "vcard"];
export const pdfTools = ["pdf-merger", "pdf-splitter", "pdf-rotator", "remove-pdf-pages", "organize-pdf-pages", "pdf-watermark"];
export const rasterFormats = new Set(["png-to-jpg", "jpg-to-png", "jpg-to-webp", "webp-to-jpg", "webp-to-png", "png-to-webp", "avif-to-webp", "avif-to-jpg"]);
export const isAsliToolAvailable = (slug: string) => (slug.startsWith("csv-to-") && csvFormats.includes(slug.slice("csv-to-".length))) || pdfTools.includes(slug) || ["csv-converter-hub", "qr-code-generator", "age-calculator", "date-converter", "tasbih-counter"].includes(slug) || rasterFormats.has(slug);
