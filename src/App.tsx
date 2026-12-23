import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { Understand, Why } from "@/components/About";
import { Cta, Footer } from "@/components/Closing";
import { Faq } from "@/components/Faq";
import { Guide } from "@/components/Guide";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Results } from "@/components/Results";
import { Tools } from "@/components/Tools";
import { WifiTest } from "@/components/WifiTest";
import { ToolPage } from "@/ToolPage";
import { AsliToolPage } from "@/AsliToolPage";

export default function App() {
  const slug = location.pathname.replace(/^\/+|\/+$/g, "");
  if (slug === "file-tools" || slug.startsWith("file-tools/")) return <AsliToolPage slug={slug.replace(/^file-tools\/?/, "")} />;
  const known = new Set(["tools", "guides", "about", "contact", "privacy", "terms", "cookies", "methodology", "internet-speed-test", "wifi-speed-test", "download-speed-test", "upload-speed-test", "broadband-speed-test", "network-speed-test", "internet-connection-test", "isp-speed-test", "adsl-speed-test", "mobile-internet-speed-test", "ping-test", "jitter-test", "latency-test", "packet-loss-test", "dns-lookup", "dns-propagation-checker", "ip-ping-test", "traceroute", "port-checker", "network-quality-test", "what-is-my-ip", "ip-address-lookup", "ipv4-checker", "ipv6-checker", "ip-location", "my-isp", "download-time-calculator", "upload-time-calculator", "bandwidth-calculator", "data-transfer-calculator", "mbps-to-mbs", "gb-download-time-calculator", "internet-speed-requirements", "streaming-speed-calculator", "gaming-speed-calculator", "wifi-signal-strength", "wifi-troubleshooter", "wifi-channel-guide", "wifi-speed-guide", "internet-speed-troubleshooter"]);
  if (known.has(slug) || slug.startsWith("guide-")) return <ToolPage slug={slug} />;
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div id="top">
          <Header />
          <main id="main">
            <Hero />
            <Results />
            <Understand />
            <Why />
            <WifiTest />
            <Tools />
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
