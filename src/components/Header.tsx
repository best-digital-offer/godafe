import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ChevronDown, Globe, Menu, X } from "lucide-react";
import { setLocale, useLocale } from "@/i18n";
import { getNavigation, pathLanguage, hasLocalGuides } from "@/i18n/navigation";
import { seoLocales } from "@/i18n/seo";
import { toolPath } from "@/seo";
const filePath=(slug="",locale="en")=>`${locale==="en"?"":"/"+locale}/file-tools/${slug?slug+"/":""}`;
import { Logo } from "./Logo";

export function useNavigation() {
  const selected = useLocale();
  return getNavigation(pathLanguage() ?? (window.location.pathname === "/" ? selected : "en"));
}
export function useNavLinks() {
  const nav = useNavigation();
  const localized = pathLanguage();
  if (localized && localized !== "en") return [
    { href: toolPath("internet-speed-test", localized), label: nav.test },
    { href: toolPath("wifi-speed-test", localized), label: nav.wifi },
    { href: toolPath("ping-test", localized), label: nav.ping },
    { href: "/tools/", label: nav.tools },
    { href: filePath("",localized), label: nav.fileTools },
    { href: hasLocalGuides(localized) ? `/${localized}/guides/` : "/guides/", label: nav.guide },
  ];
  return [
    { href: "/", label: nav.home },
    { href: "/products/test", label: nav.test },
    { href: "/tools/", label: nav.tools },
    { href: "/file-tools/", label: nav.fileTools },
    { href: "/wifi-speed-test/", label: nav.wifi },
    { href: "/guides/", label: nav.guide },
  ];
}

function LanguageSelect() {
  const nav = useNavigation();
  const savedLocale = useLocale();
  const localizedPath = window.location.pathname.match(/^\/(?:([a-z]{2})\/)?(internet-speed-test|wifi-speed-test|ping-test|download-speed-test|upload-speed-test|broadband-speed-test|mobile-internet-speed-test|network-speed-test|ip-ping-test|traceroute|port-checker|wifi-signal-strength|wifi-channel-guide|wifi-speed-guide|network-quality-test|internet-connection-test|isp-speed-test|adsl-speed-test|internet-speed-troubleshooter|dns-lookup|dns-propagation-checker|what-is-my-ip|ip-address-lookup|ipv4-checker|ipv6-checker|ip-location|my-isp|latency-test|jitter-test|packet-loss-test|wifi-troubleshooter|download-time-calculator|upload-time-calculator|mbps-to-mbs|bandwidth-calculator|data-transfer-calculator|gb-download-time-calculator|internet-speed-requirements|streaming-speed-calculator|gaming-speed-calculator|products\/test)\/?$/);
  const fileMatch=window.location.pathname.match(/^\/(?:[a-z]{2}\/)?file-tools(?:\/([a-z0-9-]+))?\/?$/);
  const toolSlug = localizedPath?.[2] === "products/test" ? "internet-speed-test" : localizedPath?.[2];
  const selected = pathLanguage() ?? (window.location.pathname === "/" ? savedLocale : "en");
  const changeLocale = (value: string) => {
    if (!(value in seoLocales)) return;
    if(fileMatch){window.location.assign(filePath(fileMatch[1]??"",value));return;}
    if (value === "en" && !toolSlug && window.location.pathname === "/") {
      setLocale("en");
      return;
    }
    if(/\/guides(?:\/|$)/.test(window.location.pathname) && (value==="en" || hasLocalGuides(value))) {window.location.assign(value==="en"?"/guides/":`/${value}/guides/`);return;}
    window.location.assign(toolPath(toolSlug ?? "internet-speed-test", value));
  };
  return (
    <label className="relative flex shrink-0 items-center rounded-lg border border-line text-sm text-mute transition-colors hover:text-text">
      <span className="sr-only">{nav.language}</span>
      <Globe className="pointer-events-none absolute left-3 size-4 max-[359px]:hidden" aria-hidden="true" />
      <select aria-label={nav.choose} title={nav.choose}
        value={selected}
        onChange={(e) => changeLocale(e.target.value)}
        className="h-11 max-w-[9rem] cursor-pointer appearance-none rounded-lg bg-transparent pr-7 pl-1 min-[360px]:pr-8 min-[360px]:pl-9 text-inherit [&>option]:bg-panel [&>option]:text-text"
      >
        {Object.entries(seoLocales).map(([code, l]) => (
          <option key={code} value={code} lang={code}>{l.name}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-4" aria-hidden="true" />
    </label>
  );
}

export function LanguageDirectory() {
  const nav = useNavigation();
  return <section className="shell my-8" aria-labelledby="choose-language">
    <div className="glass rounded-card px-5 py-5">
      <h2 id="choose-language" className="wide mb-3 flex items-center gap-2 text-lg"><Globe className="size-5 text-cyan" aria-hidden="true"/>{nav.choose}</h2>
      <div className="flex flex-wrap gap-2">{Object.entries(seoLocales).map(([code, language])=><a key={code} lang={code} hrefLang={code} href={toolPath("internet-speed-test",code)} className="rounded-lg border border-line px-3 py-2 text-sm text-mute hover:border-cyan hover:text-text focus-visible:outline-2 focus-visible:outline-cyan">{language.name}</a>)}</div>
    </div>
  </section>;
}

export function Header() {
  const nav = useNavigation();
  const links = useNavLinks();
  const localized = pathLanguage();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(scrollY > 12);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-200 ${
        solid || open ? "border-line bg-ink/90 backdrop-blur-lg" : "border-transparent"
      }`}
    >
      <a
        href="#main"
        className="key absolute top-2 left-4 z-10 -translate-y-32 rounded-lg px-4 py-2 focus:translate-y-0"
      >
        {nav.skip}
      </a>
      <div className="shell flex h-16 items-center justify-between gap-1 sm:gap-6">
        <a href={localized && localized !== "en" ? toolPath("internet-speed-test", localized) : "/"} aria-label="Godafe" className="rounded-md">
          <Logo className="h-7 min-[360px]:h-8" />
        </a>
        <nav aria-label={nav.label} className={localized && localized !== "en" ? "hidden 2xl:block" : "hidden lg:block"}>
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="flex h-11 items-center rounded-lg px-3 text-[0.94rem] whitespace-nowrap text-mute transition-colors hover:text-text"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center">
          <LanguageSelect />
          <button
            ref={toggle}
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? nav.closeMenu : nav.openMenu}
            className={`-mr-2.5 grid size-11 place-items-center rounded-lg ${localized && localized !== "en" ? "2xl:hidden" : "lg:hidden"}`}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <m.nav
            id="mobile-nav"
            aria-label={nav.label}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className={`absolute inset-x-0 top-full overflow-hidden border-b border-line bg-ink ${localized && localized !== "en" ? "2xl:hidden" : "lg:hidden"}`}
          >
            <ul className="shell py-3">
              {links.map((l) => (
                <li key={l.href} className="border-line not-last:border-b">
                  <a href={l.href} onClick={() => setOpen(false)} className="wide flex min-h-14 items-center text-lg">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}




