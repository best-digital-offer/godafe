import type { TestResult } from "@/engine/types";

export type Metric = "download" | "upload" | "ping" | "jitter";
export type Rating = "excellent" | "good" | "fair" | "poor";
export type Activity = "stream4k" | "videoCalls" | "gaming" | "largeUploads";

/** Dial stops. Equal angular steps keep slow and fast lines equally readable. */
export const SPEED_STOPS = [0, 5, 10, 25, 50, 100, 250, 500, 1000];

/** Position of a speed on the dial, 0 to 1. */
export function speedToFraction(mbps: number) {
  const last = SPEED_STOPS.length - 1;
  if (!(mbps > 0)) return 0;
  if (mbps >= SPEED_STOPS[last]) return 1;
  const i = SPEED_STOPS.findIndex((stop) => mbps < stop) - 1;
  return (i + (mbps - SPEED_STOPS[i]) / (SPEED_STOPS[i + 1] - SPEED_STOPS[i])) / last;
}

// Upper-to-lower limits for excellent, good, fair.
const LIMITS: Record<Metric, [number, number, number]> = {
  download: [200, 50, 15],
  upload: [50, 15, 4],
  ping: [20, 50, 100],
  jitter: [5, 15, 30],
};
const RATINGS: Rating[] = ["excellent", "good", "fair", "poor"];

export function rate(metric: Metric, value: number): Rating {
  const higherIsBetter = metric === "download" || metric === "upload";
  const i = LIMITS[metric].findIndex((l) => (higherIsBetter ? value >= l : value <= l));
  return RATINGS[i === -1 ? 3 : i];
}

/** Fill for the indicator bar. Fuller always means better. */
export function indicator(metric: Metric, value: number) {
  if (metric === "download" || metric === "upload") return speedToFraction(value);
  return 1 / (1 + value / LIMITS[metric][1]);
}

/** The connection is as good as its weakest measured metric. */
export function overall(r: TestResult): Rating {
  const all = (["download", "upload", "ping", "jitter"] as const)
    .filter((m) => r[m] !== null)
    .map((m) => RATINGS.indexOf(rate(m, r[m]!)));
  return RATINGS[Math.max(...all)];
}

/** true, false, or null when the metric it depends on was not measured. */
export function suitability(r: TestResult): Record<Activity, boolean | null> {
  const { download, upload, ping, jitter } = r;
  return {
    stream4k: download >= 25,
    videoCalls: upload === null ? null : download >= 4 && upload >= 4 && ping <= 150 && jitter <= 30,
    gaming: download >= 10 && ping <= 50 && jitter <= 15,
    largeUploads: upload === null ? null : upload >= 20,
  };
}
