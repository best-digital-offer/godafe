import { TEST_CONFIG } from "./config";
import { SpeedTestError } from "./types";

export const bust = (url: string) =>
  `${url}${url.includes("?") ? "&" : "?"}r=${Math.random().toString(36).slice(2)}`;

export const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** Mean absolute difference between consecutive round trips. */
export const jitterOf = (values: number[]) => {
  if (values.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < values.length; i++) sum += Math.abs(values[i] - values[i - 1]);
  return sum / (values.length - 1);
};

export const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(id);
      reject(signal!.reason);
    };
    const id = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    if (signal?.aborted) abort();
    else signal?.addEventListener("abort", abort, { once: true });
  });

/** Runs a task with a deadline, still honouring the caller's abort signal. */
export async function withTimeout<T>(
  ms: number,
  signal: AbortSignal | undefined,
  task: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const ctrl = new AbortController();
  const forward = () => ctrl.abort(signal!.reason);
  if (signal?.aborted) forward();
  else signal?.addEventListener("abort", forward, { once: true });
  const id = setTimeout(() => ctrl.abort(new SpeedTestError("timeout")), ms);
  try {
    return await task(ctrl.signal);
  } finally {
    clearTimeout(id);
    signal?.removeEventListener("abort", forward);
  }
}

export interface PingOptions {
  method?: "GET" | "HEAD";
  /** Reject anything but the empty reply a test server sends (e.g. an SPA fallback page). */
  requireEmpty?: boolean;
  timeoutMs?: number;
}

/** One HTTP round trip in milliseconds. */
export function ping(url: string, signal?: AbortSignal, opts: PingOptions = {}) {
  const { method = "GET", requireEmpty = false, timeoutMs = TEST_CONFIG.latency.timeoutMs } = opts;
  return withTimeout(timeoutMs, signal, async (s) => {
    const target = new URL(bust(url), location.href).href;
    const started = performance.now();
    const res = await fetch(target, { method, cache: "no-store", signal: s });
    const wall = performance.now() - started;
    const body = await res.text();
    if (requireEmpty && (!res.ok || body.length > 0)) throw new SpeedTestError("no-server");

    // Resource Timing excludes script scheduling, so prefer it when exposed.
    const entry = performance.getEntriesByName(target).pop() as PerformanceResourceTiming | undefined;
    const network = entry && entry.requestStart > 0 ? entry.responseStart - entry.requestStart : 0;
    return network > 0 ? Math.min(network, wall) : wall;
  });
}

export async function measureLatency(
  url: string,
  signal: AbortSignal,
  opts: PingOptions,
  onSample: (samples: number[], progress: number) => void,
) {
  const total = TEST_CONFIG.latency.samples;
  const samples: number[] = [];
  let failures = 0;
  performance.clearResourceTimings();
  await ping(url, signal, opts).catch(() => signal.throwIfAborted()); // opens the connection, discarded

  for (let i = 0; i < total; i++) {
    try {
      samples.push(await ping(url, signal, opts));
      onSample(samples, (i + 1) / total);
    } catch {
      signal.throwIfAborted();
      if (++failures >= 4) throw new SpeedTestError("timeout");
    }
    await wait(60, signal);
  }
  if (samples.length < 5) throw new SpeedTestError("timeout");
  return { ping: median(samples), jitter: jitterOf(samples) };
}
