import { Laptop, Smartphone } from "lucide-react";
import { useT } from "@/i18n";
import { PingScene, TransferScene } from "./Illustrations";
import { SectionHeading } from "./SectionHeading";

const SCENES = [<TransferScene key="d" />, <TransferScene key="u" up />, <PingScene key="p" />];

export function Understand() {
  const { understand: t } = useT();
  return (
    <section aria-labelledby="understand-title" className="border-y border-line bg-deep py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="understand-title" title={t.title} text={t.text} />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {t.cards.map((card, i) => (
            <article key={card.title} className="glass flex flex-col overflow-hidden rounded-card">
              <div className="h-52 border-b border-line bg-ink/50 p-3 lg:h-60">{SCENES[i]}</div>
              <div className="p-6 lg:p-7">
                <h3 className="wide text-xl">{card.title}</h3>
                <p className="mt-3 font-medium">{card.lead}</p>
                <p className="mt-2 text-mute">{card.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Explains the measuring window: slow start is dropped, the plateau is kept. */
function MethodChart() {
  const { why } = useT();
  const t = why.accurate;
  const curve = "M0 150 C40 146 60 60 100 44 S150 30 180 36 S240 26 290 32 S380 24 430 31 S520 26 600 29";
  return (
    <figure className="mt-8 flex flex-1 flex-col">
      <svg viewBox="0 0 600 150" preserveAspectRatio="none" className="min-h-36 w-full flex-1 basis-36 sm:min-h-44" aria-hidden="true">
        <defs>
          <linearGradient id="m-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#2f6bff" stopOpacity=".55" />
            <stop offset="1" stopColor="#2f6bff" stopOpacity=".04" />
          </linearGradient>
          <clipPath id="m-warm">
            <rect width="110" height="150" />
          </clipPath>
          <clipPath id="m-count">
            <rect x="110" width="490" height="150" />
          </clipPath>
        </defs>
        <path d={`${curve} V150 H0Z`} fill="url(#m-fill)" clipPath="url(#m-count)" />
        <g fill="none" strokeWidth="3">
          <path d={curve} stroke="#5c6d92" strokeDasharray="6 6" clipPath="url(#m-warm)" vectorEffect="non-scaling-stroke" />
          <path d={curve} stroke="#3fd5ff" clipPath="url(#m-count)" vectorEffect="non-scaling-stroke" />
          <path d="M110 0V150" stroke="#3a4c75" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <div className="mt-3 flex justify-between gap-4 text-sm">
        <span className="max-w-[45%] text-mute">{t.warmup}</span>
        <span className="text-right font-semibold text-cyan">{t.counted}</span>
      </div>
      <figcaption className="mt-3 text-sm text-mute">{t.caption}</figcaption>
    </figure>
  );
}

export function Why() {
  const { why: t } = useT();
  return (
    <section aria-labelledby="why-title" className="shell py-20 sm:py-28">
      <SectionHeading id="why-title" title={t.title} />
      <div className="mt-12 grid gap-5 lg:grid-cols-5 lg:grid-rows-3">
        <article className="glass flex flex-col rounded-card p-6 sm:p-8 lg:col-span-3 lg:row-span-3">
          <h3 className="wide text-2xl">{t.accurate.title}</h3>
          <p className="mt-3 max-w-xl text-mute">{t.accurate.text}</p>
          <MethodChart />
        </article>
        <article className="glass rounded-card p-6 sm:p-7 lg:col-span-2">
          <h3 className="wide text-xl">{t.free.title}</h3>
          <p className="mt-2 text-mute">{t.free.text}</p>
        </article>
        <article className="glass rounded-card p-6 sm:p-7 lg:col-span-2">
          <h3 className="wide text-xl">{t.registration.title}</h3>
          <p className="mt-2 text-mute">{t.registration.text}</p>
        </article>
        <article className="glass flex items-center gap-6 rounded-card p-6 sm:p-7 lg:col-span-2">
          <div>
            <h3 className="wide text-xl">{t.devices.title}</h3>
            <p className="mt-2 text-mute">{t.devices.text}</p>
          </div>
          <div className="hidden shrink-0 items-end text-cyan sm:flex" aria-hidden="true">
            <Laptop className="size-16" strokeWidth={1.1} />
            <Smartphone className="size-9" strokeWidth={1.4} />
          </div>
        </article>
      </div>
    </section>
  );
}
