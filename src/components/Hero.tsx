import { useState } from "react";
import { Box, Check, CircleAlert, Play, RotateCcw, Square } from "lucide-react";
import { isRunning, startTest, stopTest, useTest } from "@/engine/store";
import type { Phase } from "@/engine/types";
import { formatNumber, useLocale, useT } from "@/i18n";
import { Speedometer } from "./gauge/Speedometer";
import { Logo } from "./Logo";

const ORDER: Phase[] = ["connecting", "download", "upload", "latency", "complete"];

/** One track per stage. Each fills with that stage's real progress. */
function Stages() {
  const t = useT();
  const locale = useLocale();
  const phase = useTest((s) => s.phase);
  const progress = useTest((s) => s.progress);
  const measured = useTest((s) => s.measured);
  const mode = useTest((s) => s.mode);
  const stages = [
    { id: "download", label: t.metrics.download, value: measured.download, unit: "Mbps", color: "bg-cyan" },
    { id: "upload", label: t.metrics.upload, value: measured.upload, unit: "Mbps", color: "bg-violet" },
    { id: "latency", label: t.metrics.latency, value: measured.ping, unit: "ms", color: "bg-blue" },
  ] as const;

  return (
    <ol className="grid grid-cols-3 gap-3">
      {stages.map((s) => {
        const skipped = s.id === "upload" && mode === "limited";
        const done = ORDER.indexOf(phase) > ORDER.indexOf(s.id);
        const fill = skipped ? 0 : done ? 1 : phase === s.id ? progress : 0;
        return (
          <li key={s.id} aria-current={phase === s.id ? "step" : undefined}>
            <span className="block h-1 overflow-hidden rounded-full bg-raised">
              <span
                className={`block h-full origin-left rounded-full transition-transform duration-150 ease-linear ${s.color}`}
                style={{ transform: `scaleX(${fill})` }}
              />
            </span>
            <span className={`mt-2 block text-sm ${phase === s.id ? "text-text" : "text-mute"}`}>{s.label}</span>
            <span className="block min-h-6 text-sm font-semibold tabular-nums">
              {skipped
                ? t.results.notMeasured
                : done && s.value !== null && `${formatNumber(s.value, locale)} ${s.unit}`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function TestPanel() {
  const t = useT();
  const phase = useTest((s) => s.phase);
  const error = useTest((s) => s.error);
  const serverName = useTest((s) => s.serverName);
  const running = isRunning(phase);
  const [use3d, setUse3d] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="mx-auto w-full max-w-[24rem]">
      <div className="mx-auto w-full max-w-[24rem]">
        <Speedometer use3d={use3d && !failed} onFail={() => setFailed(true)} />
      </div>
      <div className="relative mx-auto max-w-md">
        <p className="wide text-center text-xl" role="status">
          {t.hero.phases[phase]}
          {running && <span aria-hidden="true">…</span>}
        </p>

        {running ? (
          <button
            type="button"
            onClick={stopTest}
            className="key-quiet mt-4 flex h-16 w-full items-center justify-center gap-3 rounded-2xl text-lg"
          >
            <Square className="size-4 fill-current" aria-hidden="true" />
            {t.hero.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startTest()}
            className="key mt-4 flex h-16 w-full items-center justify-center gap-3 rounded-2xl text-xl uppercase"
          >
            {phase === "idle" ? (
              <Play className="size-5 fill-current" aria-hidden="true" />
            ) : (
              <RotateCcw className="size-5" aria-hidden="true" />
            )}
            {phase === "idle" ? t.hero.start : t.hero.again}
          </button>
        )}

        <div className="mt-3 min-h-12">
          {phase === "idle" && <p className="text-center text-sm text-mute">{t.hero.dataNote}</p>}
          {phase === "error" && error && (
            <p role="alert" className="flex gap-3 rounded-xl border border-bad/40 bg-bad/10 p-4 text-[0.95rem]">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-bad" aria-hidden="true" />
              {t.errors[error]}
            </p>
          )}
          {(running || phase === "complete") && <Stages />}
        </div>

        <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-sm text-mute">
          {phase === "complete" ? (
            <a href="#results" className="flex min-h-11 items-center font-semibold text-cyan underline-offset-4 hover:underline">
              {t.hero.seeResults}
            </a>
          ) : (
            <span className="truncate">{serverName && `${t.hero.server}: ${serverName}`}</span>
          )}
          {!failed && (
            <button
              type="button"
              onClick={() => setUse3d(!use3d)}
              className="ml-auto flex min-h-11 items-center gap-2 transition-colors hover:text-text"
            >
              <Box className="size-4" aria-hidden="true" />
              {use3d ? t.hero.threeOff : t.hero.threeOn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const t = useT();
  return (
    <section id="speed-test" className="hero-light relative -mt-16 scroll-mt-0 overflow-x-clip pt-16">
      <div className="shell grid gap-x-8 pt-5 pb-8 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:grid-rows-[auto_auto] lg:items-center lg:pt-2 lg:pb-4">
        <div className="lg:col-start-1 lg:row-start-1">
          <div className="mb-5 hidden items-center gap-4 lg:flex">
            <Logo className="h-9" />
            <span className="border-l border-line pl-4 text-mute">{t.tagline}</span>
          </div>
          <h1 className="wide text-[clamp(2.1rem,5.4vw,4.1rem)] leading-[1.04]">{t.hero.title}</h1>
          <p className="mt-3 max-w-[34rem] text-[1.02rem] text-mute sm:text-lg lg:mt-4">{t.hero.text}</p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <TestPanel />
        </div>

        <div className="mt-5 lg:col-start-1 lg:row-start-2 lg:self-start lg:pb-1">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {t.hero.trust.map((item) => (
              <li key={item} className="flex items-center gap-2 font-medium">
                <Check className="size-4.5 text-cyan" strokeWidth={2.6} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-5 max-w-[34rem] border-t border-line pt-4">
            <h2 className="font-semibold">{t.hero.howTitle}</h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-mute marker:font-semibold marker:text-cyan">
              {t.hero.how.map((step) => (
                <li key={step} className="pl-1.5">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
