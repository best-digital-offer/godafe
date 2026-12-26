import { getPathname } from "@/routeContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Closing";
import { seoLocales } from "@/i18n/seo";

// Resolve only the requested route before mounting React. The pre-rendered HTML
// stays readable while its interactive route downloads.
function NotFound() { return <><Header/><main id="main" className="shell py-20"><h1 className="wide text-4xl">Page not found</h1><p className="mt-4 text-mute">This page is no longer available. Try the internet speed test, or browse our network tools.</p><div className="mt-7 flex flex-wrap gap-4"><a className="text-cyan underline" href="/products/test">Internet speed test</a><a className="text-cyan underline" href="/tools/">All network tools</a><a className="text-cyan underline" href="/">Home</a></div></main><Footer/></>; }

export default async function loadApp() {
  const slug = getPathname().replace(/^\/+|\/+$/g, "");
  if (slug === "products/test") { const { ToolPage } = await import("@/ToolPage"); return <ToolPage slug="internet-speed-test" canonicalPath="/products/test" />; }
  const localNetworkMatch=slug.match(/^(?:([a-z]{2})\/)?(network-speed-test|ip-ping-test|traceroute|port-checker|wifi-signal-strength|wifi-channel-guide|wifi-speed-guide)$/);
  if(localNetworkMatch){
    const [,locale="en",localSlug]=localNetworkMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(localNetworkMatch[1]==="en"){window.location.replace(`/${localSlug}/`);return null;}
    const {LocalNetworkTools}=await import("@/LocalNetworkTools");
    return <LocalNetworkTools slug={localSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const connectionMatch=slug.match(/^(?:([a-z]{2})\/)?(network-quality-test|internet-connection-test|isp-speed-test|adsl-speed-test|internet-speed-troubleshooter)$/);
  if(connectionMatch){
    const [,locale="en",connectionSlug]=connectionMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(connectionMatch[1]==="en"){window.location.replace(`/${connectionSlug}/`);return null;}
    const {ConnectionTools}=await import("@/ConnectionTools");
    return <ConnectionTools slug={connectionSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const focusMatch=slug.match(/^(?:([a-z]{2})\/)?(download-speed-test|upload-speed-test|broadband-speed-test|mobile-internet-speed-test)$/);
  if(focusMatch){
    const [,locale="en",focusSlug]=focusMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(focusMatch[1]==="en"){window.location.replace(`/${focusSlug}/`);return null;}
    const {SpeedFocus}=await import("@/SpeedFocus");
    return <SpeedFocus slug={focusSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const lookupMatch=slug.match(/^(?:([a-z]{2})\/)?(dns-lookup|dns-propagation-checker|what-is-my-ip|ip-address-lookup|ipv4-checker|ipv6-checker|ip-location|my-isp)$/);
  if(lookupMatch){
    const [,locale="en",lookupSlug]=lookupMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(lookupMatch[1]==="en"){window.location.replace(`/${lookupSlug}/`);return null;}
    const {NetworkLookup}=await import("@/NetworkLookup");
    return <NetworkLookup slug={lookupSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const diagMatch=slug.match(/^(?:([a-z]{2})\/)?(ping-test|latency-test|jitter-test|packet-loss-test|wifi-troubleshooter)$/);
  if(diagMatch){
    const [,locale="en",diagSlug]=diagMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(diagMatch[1]==="en"){window.location.replace(`/${diagSlug}/`);return null;}
    const {NetworkDiagnostic}=await import("@/NetworkDiagnostic");
    return <NetworkDiagnostic slug={diagSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const planningMatch=slug.match(/^(?:([a-z]{2})\/)?(data-transfer-calculator|gb-download-time-calculator|internet-speed-requirements|streaming-speed-calculator|gaming-speed-calculator)$/);
  if(planningMatch){
    const [,locale="en",planningSlug]=planningMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(planningMatch[1]==="en"){window.location.replace(`/${planningSlug}/`);return null;}
    const {BandwidthPlanning}=await import("@/BandwidthPlanning");
    return <BandwidthPlanning slug={planningSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const calcMatch=slug.match(/^(?:([a-z]{2})\/)?(download-time-calculator|upload-time-calculator|mbps-to-mbs|bandwidth-calculator)$/);
  if(calcMatch){
    const [,locale="en",calcSlug]=calcMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(calcMatch[1]==="en"){window.location.replace(`/${calcSlug}/`);return null;}
    const {NetworkCalculator}=await import("@/NetworkCalculator");
    return <NetworkCalculator slug={calcSlug} locale={locale as keyof typeof seoLocales}/>;
  }
  const fileMatch=slug.match(/^(?:([a-z]{2})\/)?file-tools(?:\/([a-z0-9-]+))?$/);
  if(fileMatch){
    const [,locale="en",fileToolSlug=""]=fileMatch;
    if(!(locale in seoLocales))return <NotFound/>;
    if(fileMatch[1]==="en"){window.location.replace(`/file-tools/${fileToolSlug?fileToolSlug+"/":""}`);return null;}
    const {asliTools}=await import("@/asliTools");
    if(!fileToolSlug||asliTools.some(([id])=>id===fileToolSlug)){
      const {AsliToolPage}=await import("@/AsliToolPage");
      return <AsliToolPage slug={fileToolSlug} locale={locale}/>;
    }
    return <NotFound/>;
  }
  const internationalGuideMatch = slug.match(/^([a-z]{2})\/guides(?:\/([a-z0-9-]+))?$/);
  if(internationalGuideMatch){
    const [,lang,articleSlug=""]=internationalGuideMatch;
    const { InternationalGuide, guideGroups } = await import("@/InternationalGuide");
    if(lang in guideGroups && (!articleSlug || guideGroups[lang].articles.some(a=>a.slug===articleSlug))) return <InternationalGuide locale={lang as keyof typeof seoLocales} slug={articleSlug}/>;
    return <NotFound/>;
  }
  const localizedToolMatch = slug.match(/^([a-z]{2})\/(internet-speed-test|wifi-speed-test|ping-test)$/);
  if (localizedToolMatch && localizedToolMatch[1] in seoLocales) {
    if (localizedToolMatch[1] === "en") { window.location.replace(localizedToolMatch[2] === "internet-speed-test" ? "/products/test" : `/${localizedToolMatch[2]}/`); return null; }
    const { ToolPage } = await import("@/ToolPage");
    return <ToolPage slug={localizedToolMatch[2]} seoLocale={localizedToolMatch[1] as keyof typeof seoLocales} />;
  }
  const guideRoutes = new Set(["guide-good-internet-speed", "guide-check-internet-speed", "guide-why-wifi-slow", "guide-improve-internet-speed", "guide-download-speed-explained", "guide-upload-speed-explained", "guide-ping-explained", "guide-internet-speed-needed", "guide-gaming-internet-speed", "guide-wifi-vs-ethernet", "guide-internet-speed-fluctuates", "guide-how-speed-tests-work"]);
  const known = new Set(["tools", "guides", "about", "contact", "privacy", "terms", "cookies", "methodology", "advertising-disclosure", "internet-speed-test", "wifi-speed-test", "download-speed-test", "upload-speed-test", "broadband-speed-test", "network-speed-test", "internet-connection-test", "isp-speed-test", "adsl-speed-test", "mobile-internet-speed-test", "ping-test", "jitter-test", "latency-test", "packet-loss-test", "dns-lookup", "dns-propagation-checker", "ip-ping-test", "traceroute", "port-checker", "network-quality-test", "what-is-my-ip", "ip-address-lookup", "ipv4-checker", "ipv6-checker", "ip-location", "my-isp", "download-time-calculator", "upload-time-calculator", "bandwidth-calculator", "data-transfer-calculator", "mbps-to-mbs", "gb-download-time-calculator", "internet-speed-requirements", "streaming-speed-calculator", "gaming-speed-calculator", "wifi-signal-strength", "wifi-troubleshooter", "wifi-channel-guide", "wifi-speed-guide", "internet-speed-troubleshooter"]);
  if (known.has(slug) || guideRoutes.has(slug)) { const { ToolPage } = await import("@/ToolPage"); return <ToolPage slug={slug} />; }
  if (slug && !known.has(slug) && !guideRoutes.has(slug) && !["about", "contact", "privacy", "terms", "cookies", "methodology", "advertising-disclosure"].includes(slug)) {
    return <NotFound />;
  }
  const { HomePage } = await import("@/HomePage");
  return <HomePage />;
}
