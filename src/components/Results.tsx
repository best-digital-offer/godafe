import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import {
  Activity as ActivityIcon,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  Info,
  Minus,
  RotateCcw,
  Share2,
  Timer,
  X,
} from "lucide-react";
import { isRunning, startTestInView, useTest } from "@/engine/store";
import type { TestResult } from "@/engine/types";
import { formatNumber, useLocale, useT, type Locale } from "@/i18n";
import type { Dictionary } from "@/i18n/en";
import { indicator, overall, rate, suitability, type Activity, type Metric, type Rating } from "@/lib/quality";

const RATING_COLOR: Record<Rating, string> = {
  excellent: "text-good",
  good: "text-cyan",
  fair: "text-warn",
  poor: "text-bad",
};
const METRICS = [
  { id: "download", unit: "Mbps", Icon: ArrowDown, color: "text-cyan", bar: "bg-cyan" },
  { id: "upload", unit: "Mbps", Icon: ArrowUp, color: "text-violet", bar: "bg-violet" },
  { id: "ping", unit: "ms", Icon: Timer, color: "text-[#7ea4ff]", bar: "bg-[#7ea4ff]" },
  { id: "jitter", unit: "ms", Icon: ActivityIcon, color: "text-[#9fc3e8]", bar: "bg-[#9fc3e8]" },
] as const;

/** Counts up to a finished measurement. */
function AnimatedValue({ value, locale }: { value: number; locale: Locale }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current!;
    const final = formatNumber(value, locale);
    if (reduced) {
      el.textContent = final;
      return;
    }
    const run = animate(0, value, {
      duration: 0.9,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => (el.textContent = formatNumber(v, locale)),
      onComplete: () => (el.textContent = final),
    });
    return () => run.stop();
  }, [value, locale, reduced]);
  return <span ref={ref} />;
}

function MetricTile({ metric }: { metric: (typeof METRICS)[number] }) {
  const t = useT();
  const locale = useLocale();
  const value = useTest((s) => s.measured[metric.id]);
  const skipped = useTest((s) => s.mode === "limited" && metric.id === "upload" && s.phase !== "error");
  const rating = value === null ? null : rate(metric.id as Metric, value);
  const { Icon } = metric;
  return (
    <div className="p-5 sm:p-7">
      <dt className="flex items-center gap-2 text-mute">
        <Icon className={`size-5 ${metric.color}`} strokeWidth={2.4} aria-hidden="true" />
        {t.metrics[metric.id]}
      </dt>
      <dd className="mt-4">
        <span className="readout text-[clamp(2.2rem,4.6vw,3.7rem)]">
          {value === null ? <span className="text-[#5c6d92]">–</span> : <AnimatedValue value={value} locale={locale} />}
        </span>{" "}
        <span className="ml-1 text-mute">{metric.unit}</span>
        <span className="mt-5 block h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
          <span
            className={`block h-full origin-left rounded-full transition-transform duration-700 ${metric.bar}`}
            style={{ transform: `scaleX(${value === null ? 0 : Math.max(indicator(metric.id, value), 0.02)})` }}
          />
        </span>
        <span className={`mt-2.5 block text-sm font-semibold ${rating ? RATING_COLOR[rating] : "text-mute"}`}>
          {rating ? t.results.ratings[rating] : skipped ? t.results.notMeasured : t.results.pending}
        </span>
      </dd>
    </div>
  );
}

function resultText(r: TestResult, t: Dictionary, locale: Locale) {
  const line = (m: Metric, unit: string) =>
    `${t.metrics[m]}: ${r[m] === null ? t.results.notMeasured : `${formatNumber(r[m]!, locale)} ${unit}`}`;
  return [
    `Godafe${r.mode === "limited" ? ` (${t.results.limitedTitle})` : ""}`,
    line("download", "Mbps"),
    line("upload", "Mbps"),
    line("ping", "ms"),
    line("jitter", "ms"),
  ].join("\n");
}

function Actions({ result }: { result: TestResult }) {
  const t = useT();
  const locale = useLocale();
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(id);
  }, [note]);

  const text = resultText(result, t, locale);
  const pageUrl = location.origin + location.pathname;
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNote(t.results.copied);
    } catch {
      setNote(t.results.copyFailed);
    }
  };
  const share = async () => {
    if (!navigator.share) return copy(`${text}\n${pageUrl}`);
    try {
      await navigator.share({ title: t.results.shareTitle, text, url: pageUrl });
    } catch (e) {
      if ((e as Error).name !== "AbortError") await copy(`${text}\n${pageUrl}`);
    }
  };
  const button = "flex h-12 items-center justify-center gap-2.5 rounded-xl px-5";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={startTestInView} className={`key ${button}`}>
        <RotateCcw className="size-4.5" aria-hidden="true" />
        {t.hero.again}
      </button>
      <button type="button" onClick={() => void share()} className={`key-quiet ${button}`}>
        <Share2 className="size-4.5" aria-hidden="true" />
        {t.results.share}
      </button>
      <button type="button" onClick={() => void copy(text)} className={`key-quiet ${button}`}>
        <Copy className="size-4.5" aria-hidden="true" />
        {t.results.copy}
      </button>
      <span role="status" className="text-sm font-semibold text-cyan">
        {note}
      </span>
    </div>
  );
}

function Suitability({ result }: { result: TestResult }) {
  const t = useT();
  const fit = suitability(result);
  return (
    <div className="glass rounded-card p-6 sm:p-7">
      <h3 className="wide text-xl">{t.results.activitiesTitle}</h3>
      <ul className="mt-4 divide-y divide-line">
        {(Object.keys(fit) as Activity[]).map((key) => {
          const ok = fit[key];
          const Icon = ok === null ? Minus : ok ? Check : X;
          return (
            <li key={key} className="flex items-center justify-between gap-4 py-3.5">
              <span>{t.results.activities[key]}</span>
              <span
                className={`flex items-center gap-2 text-sm font-semibold ${ok === null ? "text-mute" : ok ? "text-good" : "text-warn"}`}
              >
                {ok === null ? t.results.unknown : ok ? t.results.yes : t.results.no}
                <Icon className="size-4.5" strokeWidth={2.6} aria-hidden="true" />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Details({ result }: { result: TestResult }) {
  const t = useT();
  const locale = useLocale();
  const [showIp, setShowIp] = useState(false);
  const { client } = result;
  const none = <span className="text-mute">{t.results.unavailable}</span>;
  const rows: [string, React.ReactNode][] = [
    [t.results.isp, client.isp ?? none],
    [
      t.results.ip,
      client.ip ? (
        <span className="flex items-center justify-end gap-1">
          <span className="break-all tabular-nums">{showIp ? client.ip : "•••••••••"}</span>
          <button
            type="button"
            onClick={() => setShowIp(!showIp)}
            aria-label={showIp ? t.results.hideIp : t.results.showIp}
            className="-my-3 -mr-3 grid size-11 shrink-0 place-items-center text-mute hover:text-text"
          >
            {showIp ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        </span>
      ) : (
        none
      ),
    ],
    [t.results.location, client.location ?? none],
    [t.results.server, [result.serverName, result.serverLocation].filter(Boolean).join(", ")],
    [
      t.results.time,
      new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "medium" }).format(result.finishedAt),
    ],
    [t.results.data, `${formatNumber(result.bytesUsed / 1e6, locale)} MB`],
  ];
  return (
    <div className="glass rounded-card p-6 sm:p-7">
      <h3 className="wide text-xl">{t.results.detailsTitle}</h3>
      <dl className="mt-4 divide-y divide-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-6 py-3">
            <dt className="shrink-0 text-mute">{label}</dt>
            <dd className="min-w-0 text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {client.ip && <p className="mt-3 text-sm text-mute">{t.results.privacy}</p>}
    </div>
  );
}

export function Results() {
  const t = useT();
  const phase = useTest((s) => s.phase);
  const result = useTest((s) => s.result);
  return (
    <section id="results" aria-labelledby="results-title" className="shell pb-24">
      <h2 id="results-title" className="wide text-2xl sm:text-3xl">
        {t.results.title}
      </h2>
      <p className="mt-2 max-w-2xl text-mute">
        {result
          ? result.mode === "full" && t.results.summary[overall(result)]
          : isRunning(phase)
            ? t.results.running
            : t.results.empty}
      </p>

      {result?.mode === "limited" && (
        <p className="mt-6 flex max-w-4xl gap-3 rounded-xl border border-warn/35 bg-warn/8 p-4 text-[0.95rem]">
          <Info className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden="true" />
          <span>
            <strong className="font-semibold">{t.results.limitedTitle}.</strong> {t.results.limited}
          </span>
        </p>
      )}

      <dl className="glass mt-6 grid grid-cols-2 rounded-card lg:grid-cols-4 [&>*]:border-line [&>*:nth-child(even)]:border-l [&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(3)]:border-l lg:[&>*:nth-child(n+3)]:border-t-0">
        {METRICS.map((metric) => (
          <MetricTile key={metric.id} metric={metric} />
        ))}
      </dl>

      {result && (
        <>
          <div className="mt-6">
            <Actions result={result} />
          </div>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
            <Suitability result={result} />
            <Details result={result} />
          </div>
        </>
      )}
    </section>
  );
}
