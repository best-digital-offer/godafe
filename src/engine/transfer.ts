import { TEST_CONFIG } from "./config";
import { bust } from "./latency";
import { SpeedTestError } from "./types";

type AddBytes = (bytes: number) => void;
type OnTick = (mbps: number, progress: number) => void;

interface WindowOptions {
  durationMs: number;
  graceMs: number;
  streams: number;
  maxBytes?: number;
}

const toMbps = (bytes: number, ms: number) => (ms > 0 ? (bytes * 8) / ms / 1000 : 0);

/**
 * Runs parallel transfer loops for a fixed window and returns average payload
 * throughput after the warm-up period.
 */
function measureWindow(
  opts: WindowOptions,
  signal: AbortSignal,
  onTick: OnTick,
  transfer: (signal: AbortSignal, add: AddBytes) => Promise<void>,
): Promise<{ mbps: number; bytes: number }> {
  return new Promise((resolve, reject) => {
    const ctrl = new AbortController();
    const history: { t: number; bytes: number }[] = [];
    const created = performance.now();
    let total = 0;
    let firstByte = 0;
    let lastByte = created;
    let base: { t: number; bytes: number } | null = null;
    let alive = opts.streams;

    const finish = (error?: unknown) => {
      clearInterval(timer);
      signal.removeEventListener("abort", onAbort);
      ctrl.abort();
      if (error) return reject(error);
      const from = base ?? { t: firstByte, bytes: 0 };
      resolve({ mbps: toMbps(total - from.bytes, performance.now() - from.t), bytes: total });
    };
    const onAbort = () => finish(signal.reason);

    const add: AddBytes = (bytes) => {
      if (bytes <= 0 || ctrl.signal.aborted) return;
      const now = performance.now();
      firstByte ||= now;
      lastByte = now;
      total += bytes;
    };

    const stream = async () => {
      let failures = 0;
      while (!ctrl.signal.aborted) {
        try {
          await transfer(ctrl.signal, add);
          failures = 0;
        } catch {
          if (ctrl.signal.aborted) return;
          if (++failures >= 3) {
            if (--alive === 0) finish(new SpeedTestError("interrupted"));
            return;
          }
          await new Promise((r) => setTimeout(r, 250 * failures));
        }
      }
    };

    const timer = setInterval(() => {
      const now = performance.now();
      if (now - lastByte > TEST_CONFIG.stallMs) return finish(new SpeedTestError("timeout"));
      if (!firstByte) return;

      history.push({ t: now, bytes: total });
      while (history.length > 2 && now - history[0].t > 1000) history.shift();
      const elapsed = now - firstByte;
      if (!base && elapsed >= opts.graceMs) base = { t: now, bytes: total };

      const progress = Math.max(
        elapsed / opts.durationMs,
        opts.maxBytes ? total / opts.maxBytes : 0,
      );
      onTick(toMbps(total - history[0].bytes, now - history[0].t), Math.min(progress, 1));
      if (progress >= 1) finish();
    }, 100);

    if (signal.aborted) return onAbort();
    signal.addEventListener("abort", onAbort, { once: true });
    for (let i = 0; i < opts.streams; i++) void stream();
  });
}

async function readStream(res: Response, onChunk: (bytes: number) => void) {
  if (!res.ok || !res.body) throw new SpeedTestError("interrupted");
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    onChunk(value.byteLength);
  }
}

export function measureDownload(url: string, signal: AbortSignal, onTick: OnTick) {
  const cfg = TEST_CONFIG.download;
  const target = `${url}${url.includes("?") ? "&" : "?"}ckSize=${cfg.chunkMb}`;
  return measureWindow(cfg, signal, onTick, async (s, add) => {
    await readStream(await fetch(bust(target), { cache: "no-store", signal: s }), add);
  });
}

/** Random data, so nothing on the path can compress it. */
function randomBlob(megabytes: number) {
  const block = new Uint8Array(1 << 20);
  for (let i = 0; i < block.length; i += 65536) crypto.getRandomValues(block.subarray(i, i + 65536));
  return new Blob(Array.from({ length: megabytes }, () => block), {
    type: "application/octet-stream",
  });
}

export function measureUpload(url: string, signal: AbortSignal, onTick: OnTick) {
  const cfg = TEST_CONFIG.upload;
  const blob = randomBlob(cfg.blobMb);
  return measureWindow(cfg, signal, onTick, (s, add) =>
    // fetch() has no upload progress, XHR does.
    new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      let sent = 0;
      const abort = () => xhr.abort();
      const done = (ok: boolean) => {
        s.removeEventListener("abort", abort);
        if (ok) resolve();
        else reject(new SpeedTestError("interrupted"));
      };
      xhr.upload.onprogress = (e) => {
        add(e.loaded - sent);
        sent = e.loaded;
      };
      xhr.onload = () => done(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = xhr.onabort = () => done(false);
      s.addEventListener("abort", abort, { once: true });
      xhr.open("POST", bust(url));
      xhr.send(blob);
    }),
  );
}

/**
 * Limited mode: repeatedly downloads this page from its own host. The body is
 * usually compressed, so decoded bytes are scaled to bytes on the wire using
 * the ratio the browser reports.
 */
export async function measurePageDownload(signal: AbortSignal, onTick: OnTick) {
  const page = location.origin + location.pathname;
  const probe = bust(page);
  let decoded = 0;
  performance.clearResourceTimings();
  const res = await fetch(probe, { cache: "no-store", signal });
  await readStream(res, (n) => (decoded += n));
  await new Promise((r) => setTimeout(r, 50));
  const entry = performance.getEntriesByName(probe).pop() as PerformanceResourceTiming | undefined;
  const encoded = entry?.encodedBodySize || Number(res.headers.get("content-length")) || 0;
  if (!encoded || !decoded) throw new SpeedTestError("no-server");
  const ratio = Math.min(encoded / decoded, 1);

  return measureWindow(TEST_CONFIG.limited, signal, onTick, async (s, add) => {
    await readStream(await fetch(bust(page), { cache: "no-store", signal: s }), (n) =>
      add(n * ratio),
    );
  });
}
