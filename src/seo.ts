import { seoLocales } from "@/i18n/seo";

export const previewOrigin = "https://godafe.vercel.app";
export const siteOrigin = new URL(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? previewOrigin).origin;
export const isStaging = siteOrigin !== "https://godafe.com";
export const localizedTools = ["internet-speed-test", "wifi-speed-test", "ping-test"];
export function toolPath(slug: string, locale = "en"): string {
  return locale === "en" ? (slug === "internet-speed-test" ? "/products/test" : `/${slug}/`) : `/${locale}/${slug}/`;
}
export function languageEntries(slug: string) {
  return Object.entries(seoLocales).map(([code, data]) => ({ code, name: data.name, href: toolPath(slug, code) }));
}
