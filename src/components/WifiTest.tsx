import { useEffect, useState } from "react";
import { DoorOpen, Router } from "lucide-react";
import { isRunning, startTestInView, useTest } from "@/engine/store";
import { formatNumber, useLocale, useT } from "@/i18n";
import { SectionHeading } from "./SectionHeading";

type Spot = "router" | "room";
type Saved = Partial<Record<Spot, { download: number; ping: number }>>;
const KEY = "godafe-wifi";
const valid = (v: unknown): v is { download: number; ping: number } =>
  !!v && typeof (v as { download: unknown }).download === "number" && typeof (v as { ping: unknown }).ping === "number";

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Saved;
    return {
      ...(valid(raw.router) && { router: raw.router }),
      ...(valid(raw.room) && { room: raw.room }),
    };
  } catch {
    return {};
  }
}

export function WifiTest() {
  const t = useT();
  const w = t.wifi;
  const locale = useLocale();
  const result = useTest((s) => s.result);
  const running = useTest((s) => isRunning(s.phase));
  const [saved, setSaved] = useState<Saved>({});
  useEffect(() => { setSaved(load()); }, []);

  const store = (next: Saved) => {
    setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* comparison still works until the page closes */
    }
  };

  const { router, room } = saved;
  const kept = router && room && router.download > 0 ? Math.round((room.download / router.download) * 100) : null;
  const spots = [
    { id: "router" as const, label: w.router, hint: w.routerHint, Icon: Router },
    { id: "room" as const, label: w.room, hint: w.roomHint, Icon: DoorOpen },
  ];

  return (
    <section id="wifi" aria-labelledby="wifi-title" className="border-y border-line bg-deep py-20 sm:py-28">
      <div className="shell grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center">
        <div>
          <SectionHeading id="wifi-title" title={w.title} text={w.text} />
          <p className="mt-6 text-sm text-mute">{w.stored}</p>
        </div>
        <div className="glass rounded-card">
          <div className="grid divide-line max-sm:divide-y sm:grid-cols-2 sm:divide-x">
            {spots.map(({ id, label, hint, Icon }) => {
              const value = saved[id];
              return (
                <div key={id} className="flex flex-col p-6 sm:p-7">
                  <h3 className="flex items-center gap-2.5 text-lg font-semibold">
                    <Icon className="size-5 text-cyan" aria-hidden="true" />
                    {label}
                  </h3>
                  <p className="mt-1 text-sm text-mute sm:min-h-11">{hint}</p>
                  <div className="my-5 min-h-16">
                    {value ? (
                      <>
                        <p>
                          <span className="readout text-4xl">{formatNumber(value.download, locale)}</span>{" "}
                          <span className="text-mute">Mbps</span>
                        </p>
                        <p className="mt-1.5 text-sm text-mute">
                          {t.metrics.ping} {formatNumber(value.ping, locale)} ms
                        </p>
                      </>
                    ) : (
                      <p className="text-mute">{w.empty}</p>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2">
                    {result ? (
                      <button
                        type="button"
                        onClick={() => store({ ...saved, [id]: { download: result.download, ping: result.ping } })}
                        className="key-quiet min-h-11 rounded-lg px-4 text-[0.95rem]"
                      >
                        {w.save}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={running}
                      onClick={startTestInView}
                      className="key-quiet min-h-11 rounded-lg px-4 text-[0.95rem]"
                    >
                      {running ? w.running : w.run}
                    </button>
                    {value && (
                      <button
                        type="button"
                        onClick={() => store({ ...saved, [id]: undefined })}
                        className="min-h-11 rounded-lg px-3 text-[0.95rem] text-mute hover:text-text"
                      >
                        {w.clear}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-line p-6 sm:p-7" aria-live="polite">
            {kept === null ? (
              <p className="text-mute">{w.outcomeEmpty}</p>
            ) : (
              <>
                <p>
                  <span className="readout mr-1.5 text-3xl text-cyan">{kept}%</span> {w.outcomeKept}
                </p>
                <p className="mt-2 text-mute">{kept >= 70 ? w.adviceGood : kept >= 35 ? w.adviceFair : w.advicePoor}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
