import { useEffect, useRef, useState } from "react";
import { median, ping, wait } from "@/engine/latency";
import { selectServer } from "@/engine/servers";
import { TEST_CONFIG } from "@/engine/config";
import { isRunning, useTest } from "@/engine/store";
import { formatNumber, useLocale, useT } from "@/i18n";
import { SectionHeading } from "./SectionHeading";

const SAMPLES = 30;

function LatencyMonitor() {
  const { tools } = useT();
  const t = tools.monitor;
  const locale = useLocale();
  const testing = useTest((s) => isRunning(s.phase));
  const [status, setStatus] = useState<"idle" | "connecting" | "running" | "failed">("idle");
  const [samples, setSamples] = useState<(number | null)[]>([]);
  const ctrl = useRef<AbortController | null>(null);

  const stop = () => {
    ctrl.current?.abort();
    ctrl.current = null;
    setStatus("idle");
  };
  // A speed test saturates the line, so the two never run together.
  useEffect(() => {
    if (testing && ctrl.current) stop();
  }, [testing]);
  useEffect(() => () => ctrl.current?.abort(), []);

  const start = async () => {
    const c = new AbortController();
    ctrl.current = c;
    setSamples([]);
    setStatus("connecting");
    try {
      const target = await selectServer(c.signal).then(
        (s) => ({ url: s.pingUrl, opts: { requireEmpty: true } }),
        (e) => {
          if (c.signal.aborted || !TEST_CONFIG.limited.enabled) throw e;
          return { url: location.pathname, opts: { method: "HEAD" as const } };
        },
      );
      await ping(target.url, c.signal, target.opts); // confirms the target and opens the connection
      setStatus("running");
      for (let i = 0; i < SAMPLES; i++) {
        const ms = await ping(target.url, c.signal, target.opts).catch(() => null);
        c.signal.throwIfAborted();
        setSamples((s) => [...s, ms]);
        if (i < SAMPLES - 1) await wait(1000, c.signal);
      }
      ctrl.current = null;
      setStatus("idle");
    } catch {
      if (c.signal.aborted) return;
      ctrl.current = null;
      setStatus("failed");
    }
  };

  const replies = samples.filter((s): s is number => s !== null);
  const top = Math.max(...replies, 20) * 1.15;
  const active = status === "connecting" || status === "running";
  const stats = [
    [t.median, replies.length ? `${formatNumber(median(replies), locale)} ms` : "–"],
    [t.worst, replies.length ? `${formatNumber(Math.max(...replies), locale)} ms` : "–"],
    [t.lost, samples.length ? String(samples.length - replies.length) : "–"],
  ];

  return (
    <article className="glass flex flex-col rounded-card p-6 sm:p-8 lg:row-span-2">
      <h3 className="wide text-2xl">{t.title}</h3>
      <p className="mt-2 text-mute">{t.text}</p>
      <div className="relative mt-7 flex h-52 flex-1 items-end gap-[3px] border-b border-line">
        {samples.length === 0 && (
          <p className="absolute inset-0 grid place-items-center text-center text-mute" role="status">
            {status === "failed" ? t.failed : active ? `${t.connecting}…` : t.empty}
          </p>
        )}
        {samples.length > 0 &&
          Array.from({ length: SAMPLES }, (_, i) => {
            const v = samples[i];
            return (
              <span
                key={i}
                title={typeof v === "number" ? `${formatNumber(v, locale)} ms` : undefined}
                className={`flex-1 rounded-t-sm ${v === undefined ? "" : v === null ? "bg-bad" : "bg-blue"}`}
                style={{ height: v === undefined ? 0 : v === null ? "100%" : `${Math.max((v / top) * 100, 2)}%` }}
              />
            );
          })}
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-mute">{label}</dt>
            <dd className="readout mt-1.5 text-xl">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        disabled={testing}
        onClick={active ? stop : () => void start()}
        className="key-quiet mt-6 h-12 rounded-xl px-5 sm:self-start"
      >
        {testing ? t.busy : active ? t.stop : t.start}
      </button>
    </article>
  );
}

function TimeCalculator() {
  const { tools } = useT();
  const t = tools.calculator;
  const result = useTest((s) => s.result);
  const [size, setSize] = useState("50");
  const [speed, setSpeed] = useState("100");

  const seconds = (Number(size) * 8000) / Number(speed);
  let output = t.invalid;
  const ok = Number(size) > 0 && Number(speed) > 0 && Number.isFinite(seconds);
  if (ok) {
    const s = Math.max(1, Math.round(seconds));
    const h = Math.floor(s / 3600);
    const min = Math.floor((s % 3600) / 60);
    output = h ? `${h} ${t.h} ${min} ${t.min}` : min ? `${min} ${t.min} ${s % 60} ${t.s}` : `${s} ${t.s}`;
  }
  const input =
    "mt-1.5 h-12 w-full rounded-lg border border-[#3a4c75] bg-ink px-3.5 text-lg tabular-nums text-text";

  return (
    <article className="glass rounded-card p-6 sm:p-7">
      <h3 className="wide text-xl">{t.title}</h3>
      <p className="mt-2 text-mute">{t.text}</p>
      <div className="mt-5 grid grid-cols-2 gap-4">
        <label className="flex flex-col justify-end text-sm text-mute">
          {t.size}
          <input type="number" inputMode="decimal" min="0" step="any" value={size} onChange={(e) => setSize(e.target.value)} className={input} />
        </label>
        <label className="flex flex-col justify-end text-sm text-mute">
          {t.speed}
          <input type="number" inputMode="decimal" min="0" step="any" value={speed} onChange={(e) => setSpeed(e.target.value)} className={input} />
        </label>
      </div>
      <div className="mt-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p aria-live="polite">
          <span className="text-mute">{ok && `${t.result}: `}</span>
          <strong className={ok ? "text-lg font-semibold tabular-nums" : "font-medium text-warn"}>{output}</strong>
        </p>
        {result && (
          <button
            type="button"
            onClick={() => setSpeed(result.download.toFixed(1))}
            className="key-quiet min-h-11 rounded-lg px-4 text-sm"
          >
            {t.useMine}
          </button>
        )}
      </div>
    </article>
  );
}

interface NetworkInformation extends EventTarget {
  type?: string;
  effectiveType?: string;
  saveData?: boolean;
}

function ConnectionDetails() {
  const { tools } = useT();
  const t = tools.connection;
  const [clientReady, setClientReady] = useState(false);
  const [, refresh] = useState(0);
  const connection = clientReady ? (navigator as Navigator & { connection?: NetworkInformation }).connection : undefined;
  useEffect(() => setClientReady(true), []);

  useEffect(() => {
    const update = () => refresh((n) => n + 1);
    addEventListener("online", update);
    addEventListener("offline", update);
    connection?.addEventListener?.("change", update);
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
      connection?.removeEventListener?.("change", update);
    };
  }, [connection]);

  const page = clientReady ? performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined : undefined;
  const hidden = <span className="text-mute">{t.hidden}</span>;
  const rows = [
    [t.status, clientReady ? (navigator.onLine ? t.online : t.offline) : hidden],
    [t.type, connection?.type ?? connection?.effectiveType?.toUpperCase() ?? hidden],
    [t.protocol, page?.nextHopProtocol?.toUpperCase() || hidden],
    [t.saver, connection?.saveData === undefined ? hidden : connection.saveData ? t.on : t.off],
  ];
  return (
    <article className="glass rounded-card p-6 sm:p-7">
      <h3 className="wide text-xl">{t.title}</h3>
      <p className="mt-2 text-mute">{t.text}</p>
      <dl className="mt-3 divide-y divide-line">
        {rows.map(([label, value], i) => (
          <div key={i} className="flex justify-between gap-6 py-2.5">
            <dt className="text-mute">{label}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export function Tools() {
  const { tools } = useT();
  return (
    <section id="tools" aria-labelledby="tools-title" className="shell py-20 sm:py-28">
      <SectionHeading id="tools-title" title={tools.title} text={tools.text} />
      <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <LatencyMonitor />
        <TimeCalculator />
        <ConnectionDetails />
      </div>
    </section>
  );
}
