import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ChevronDown, Globe, Menu, X } from "lucide-react";
import { LOCALES, setLocale, useLocale, useT, type Locale } from "@/i18n";
import { seoLocales } from "@/i18n/seo";
import { Logo } from "./Logo";

export function useNavLinks() {
  const { nav } = useT();
  return [
    { href: "/", label: nav.home },
    { href: "/internet-speed-test/", label: nav.test },
    { href: "/tools/", label: nav.tools },
    { href: "/file-tools/", label: "File Tools" },
    { href: "/wifi-speed-test/", label: nav.wifi },
    { href: "/guides/", label: nav.guide },
  ];
}

function LanguageSelect() {
  const t = useT();
  const locale = useLocale();
  const localizedPath = window.location.pathname.match(/^\/(?:([a-z]{2})\/)?(internet-speed-test|wifi-speed-test|ping-test|products\/test)\/?$/);
  const toolSlug = localizedPath?.[2] === "products/test" ? "internet-speed-test" : localizedPath?.[2];
  const localizedLocale = localizedPath?.[1] ?? (toolSlug ? "en" : undefined);
  const changeLocale = (value: string) => {
    if (toolSlug && value in seoLocales) {
      window.location.assign(value === "en" ? `/${toolSlug}/` : `/${value}/${toolSlug}/`);
      return;
    }
    setLocale(value as Locale);
  };
  return (
    <label className="relative flex items-center text-sm text-mute transition-colors hover:text-text">
      <span className="sr-only">{t.nav.language}</span>
      <Globe className="pointer-events-none absolute left-3 size-4 max-[359px]:hidden" aria-hidden="true" />
      <select
        value={localizedLocale ?? locale}
        onChange={(e) => changeLocale(e.target.value)}
        className="h-11 appearance-none rounded-lg bg-transparent pr-7 pl-1 min-[360px]:pr-8 min-[360px]:pl-9 text-inherit [&>option]:bg-panel [&>option]:text-text"
      >
        {localizedLocale
          ? Object.entries(seoLocales).map(([code, l]) => (
          <option key={code} value={code} lang={code}>
            {l.name}
          </option>
          ))
          : Object.entries(LOCALES).map(([code, l]) => (
          <option key={code} value={code} lang={code}>
            {l.name}
          </option>
          ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-4" aria-hidden="true" />
    </label>
  );
}

export function Header() {
  const t = useT();
  const links = useNavLinks();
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
        {t.nav.skip}
      </a>
      <div className="shell flex h-16 items-center justify-between gap-1 sm:gap-6">
        <a href="#top" aria-label="Godafe" className="rounded-md">
          <Logo className="h-7 min-[360px]:h-8" />
        </a>
        <nav aria-label={t.nav.label} className="hidden lg:block">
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
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            className="-mr-2.5 grid size-11 place-items-center rounded-lg lg:hidden"
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <m.nav
            id="mobile-nav"
            aria-label={t.nav.label}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute inset-x-0 top-full overflow-hidden border-b border-line bg-ink lg:hidden"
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

