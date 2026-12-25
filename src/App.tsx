import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { Understand, Why } from "@/components/About";
import { Cta, Footer } from "@/components/Closing";
import { Faq } from "@/components/Faq";
import { Guide } from "@/components/Guide";
import { Header, LanguageDirectory } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Results } from "@/components/Results";
import { Tools } from "@/components/Tools";
import { ToolLibrary } from "@/components/ToolLibrary";
import { WifiTest } from "@/components/WifiTest";
import { ToolPage } from "@/ToolPage";
import { AsliToolPage } from "@/AsliToolPage";
import { asliTools } from "@/asliTools";
import { seoLocales } from "@/i18n/seo";
import { InternationalGuide, guideGroups } from "@/InternationalGuide";

function NotFound() { return <><Header/><main id="main" className="shell py-20"><h1 className="wide text-4xl">Page not found</h1><p className="mt-4 text-mute">This page is no longer available. Try the internet speed test, or browse our network tools.</p><div className="mt-7 flex flex-wrap gap-4"><a className="text-cyan underline" href="/products/test">Internet speed test</a><a className="text-cyan underline" href="/tools/">All network tools</a><a className="text-cyan underline" href="/">Home</a></div></main><Footer/></>; }

export default function App() {
  const slug = location.pathname.replace(/^\/+|\/+$/g, "");
  if (slug === "products/test") return <ToolPage slug="internet-speed-test" canonicalPath="/products/test" />;
  if (slug === "file-tools") return <AsliToolPage slug="" />;
  if (slug.startsWith("file-tools/")) {
    const fileToolSlug = slug.replace(/^file-tools\/?/, "");
    if (asliTools.some(([toolSlug]) => toolSlug === fileToolSlug)) return <AsliToolPage slug={fileToolSlug} />;
    return <NotFound />;
  }
  const internationalGuideMatch = slug.match(/^([a-z]{2})\/guides(?:\/([a-z0-9-]+))?$/);
  if(internationalGuideMatch){
    const [,lang,articleSlug=""]=internationalGuideMatch;
    if(lang in guideGroups && (!articleSlug || guideGroups[lang].articles.some(a=>a.slug===articleSlug))) return <InternationalGuide locale={lang as keyof typeof seoLocales} slug={articleSlug}/>;
    return <NotFound/>;
  }
  const localizedToolMatch = slug.match(/^([a-z]{2})\/(internet-speed-test|wifi-speed-test|ping-test)$/);
  if (localizedToolMatch && localizedToolMatch[1] in seoLocales) {
    if (localizedToolMatch[1] === "en") { window.location.replace(localizedToolMatch[2] === "internet-speed-test" ? "/products/test" : `/${localizedToolMatch[2]}/`); return null; }
    return <ToolPage slug={localizedToolMatch[2]} seoLocale={localizedToolMatch[1] as keyof typeof seoLocales} />;
  }
  const guideRoutes = new Set(["guide-good-internet-speed", "guide-check-internet-speed", "guide-why-wifi-slow", "guide-improve-internet-speed", "guide-download-speed-explained", "guide-upload-speed-explained", "guide-ping-explained", "guide-internet-speed-needed", "guide-gaming-internet-speed", "guide-wifi-vs-ethernet", "guide-internet-speed-fluctuates", "guide-how-speed-tests-work"]);
  const known = new Set(["tools", "guides", "about", "contact", "privacy", "terms", "cookies", "methodology", "advertising-disclosure", "internet-speed-test", "wifi-speed-test", "download-speed-test", "upload-speed-test", "broadband-speed-test", "network-speed-test", "internet-connection-test", "isp-speed-test", "adsl-speed-test", "mobile-internet-speed-test", "ping-test", "jitter-test", "latency-test", "packet-loss-test", "dns-lookup", "dns-propagation-checker", "ip-ping-test", "traceroute", "port-checker", "network-quality-test", "what-is-my-ip", "ip-address-lookup", "ipv4-checker", "ipv6-checker", "ip-location", "my-isp", "download-time-calculator", "upload-time-calculator", "bandwidth-calculator", "data-transfer-calculator", "mbps-to-mbs", "gb-download-time-calculator", "internet-speed-requirements", "streaming-speed-calculator", "gaming-speed-calculator", "wifi-signal-strength", "wifi-troubleshooter", "wifi-channel-guide", "wifi-speed-guide", "internet-speed-troubleshooter"]);
  if (known.has(slug) || guideRoutes.has(slug)) return <ToolPage slug={slug} />;
  if (slug && !known.has(slug) && !guideRoutes.has(slug) && !["about", "contact", "privacy", "terms", "cookies", "methodology", "advertising-disclosure"].includes(slug)) {
    return <NotFound />;
  }
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div id="top">
          <Header />
          <main id="main">
            <Hero />
            <LanguageDirectory />
            <Results />
            <Understand />
            <Why />
            <WifiTest />
            <Tools />
            <ToolLibrary />
            <Guide />
            <Faq />
            <Cta />
          </main>
          <Footer />
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}





