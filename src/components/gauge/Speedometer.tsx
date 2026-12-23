import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { useTest } from "@/engine/store";
import { formatNumber, useLocale, useT } from "@/i18n";
import { speedToFraction } from "@/lib/quality";
import { GaugeSvg } from "./GaugeSvg";

const Gauge3D = lazy(() => import("./Gauge3D"));

/** If the 3D gauge throws for any reason, the flat gauge stays in place. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Speedometer({ use3d, onFail }: { use3d: boolean; onFail: () => void }) {
  const t = useT();
  const locale = useLocale();
  const reducedMotion = useReducedMotion() ?? false;
  const phase = useTest((s) => s.phase);
  const live = useTest((s) => s.live);
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);

  // Let the page paint and become usable before building the 3D scene.
  useEffect(() => {
    const begin = () => void document.fonts.ready.then(() => setIdle(true));
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(begin, { timeout: 1500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(begin, 300);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!use3d) setReady(false);
  }, [use3d]);

  const isLatency = phase === "latency";
  const fraction = isLatency ? 0 : speedToFraction(live);
  const value = phase === "idle" || phase === "connecting" || phase === "error" ? 0 : live;
  const caption = isLatency
    ? t.metrics.ping
    : phase === "upload"
      ? t.metrics.upload
      : t.metrics.download;

  return (
    <div
      role="img"
      aria-label={`${t.hero.gauge}: ${t.hero.phases[phase]}`}
      className="relative aspect-square w-full [container-type:inline-size]"
    >
      {!ready && <GaugeSvg fraction={fraction} phase={phase} />}
      {use3d && idle && (
        <Guard onFail={onFail}>
          <Suspense fallback={null}>
            <Gauge3D
              fraction={fraction}
              phase={phase}
              reducedMotion={reducedMotion}
              onReady={() => setReady(true)}
              onFail={onFail}
            />
          </Suspense>
        </Guard>
      )}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="text-[2.9cqw] text-mute">{caption}</span>
        <span className="readout my-[1cqw] text-[9.6cqw] text-white">{value ? formatNumber(value, locale) : "0"}</span>
        <span className="text-[3.2cqw] font-semibold text-cyan">{isLatency ? "ms" : "Mbps"}</span>
      </div>
    </div>
  );
}
