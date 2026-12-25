import { Play } from "lucide-react";
import { isRunning, startTestInView, useTest } from "@/engine/store";
import { useT } from "@/i18n";
import { useNavLinks, useNavigation } from "./Header";
import { Logo } from "./Logo";

/** The dial again, cropped by the panel edge. */
function DialArc() {
  const ticks = Array.from({ length: 73 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 600 600"
      className="pointer-events-none absolute top-1/2 right-0 hidden h-[52rem] translate-x-[24%] -translate-y-1/2 md:block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="c-arc" x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#3fd5ff" />
          <stop offset=".5" stopColor="#2f6bff" />
          <stop offset="1" stopColor="#9a6bff" />
        </linearGradient>
      </defs>
      <circle cx="300" cy="300" r="280" fill="none" stroke="url(#c-arc)" strokeWidth="3" />
      <g stroke="url(#c-arc)">
        {ticks.map((i) => (
          <rect
            key={i}
            x="298"
            y="42"
            width="4"
            height={i % 6 ? 16 : 30}
            fill={i < 26 ? "#4d6aa8" : i < 50 ? "#3f7dff" : "#3fd5ff"}
            stroke="none"
            transform={`rotate(${i * 5} 300 300)`}
          />
        ))}
      </g>
    </svg>
  );
}

export function Cta() {
  const t = useT();
  const running = useTest((s) => isRunning(s.phase));
  return (
    <section aria-labelledby="cta-title" className="shell pb-20 sm:pb-28">
      <div className="glass relative overflow-hidden rounded-[1.75rem] px-6 py-14 sm:px-12 sm:py-20">
        <DialArc />
        <div className="relative max-w-xl">
          <h2 id="cta-title" className="wide text-[clamp(1.9rem,4vw,3.2rem)]">
            {t.cta.title}
          </h2>
          <p className="mt-4 text-lg text-mute">{t.cta.text}</p>
          <button
            type="button"
            disabled={running}
            onClick={startTestInView}
            className="key mt-8 flex min-h-14 items-center gap-3 rounded-2xl px-7 py-3 text-lg disabled:opacity-60"
          >
            <Play className="size-5 fill-current" aria-hidden="true" />
            {running ? t.wifi.running : t.cta.button}
          </button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const nav = useNavigation();
  const links = useNavLinks();
  return (
    <footer className="border-t border-line">
      <div className="shell flex flex-col gap-8 py-12 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Logo className="h-7" />
          <p className="mt-4 max-w-sm text-mute">{nav.footerNote}</p>
          <p className="mt-2 text-sm text-mute">© {new Date().getFullYear()} GODAFE.COM</p>
        </div>
        <nav aria-label={nav.label}>
          <ul className="flex flex-wrap gap-x-7">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="flex min-h-11 items-center text-mute transition-colors hover:text-text">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={nav.label}>
          <ul className="flex flex-wrap gap-x-5">
            {[[nav.about, "/about/"], [nav.contact, "/contact/"], [nav.privacy, "/privacy/"], [nav.terms, "/terms/"], [nav.cookies, "/cookies/"], [nav.advertising, "/advertising-disclosure/"]].map(([label, href]) => (
              <li key={href}><a href={href} className="flex min-h-11 items-center text-mute transition-colors hover:text-text">{label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}


