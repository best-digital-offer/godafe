import { TEST_CONFIG } from "./config";
import { measureLatency, median, wait } from "./latency";
import { fetchClientInfo, selectServer } from "./servers";
import { measureDownload, measurePageDownload, measureUpload } from "./transfer";
import {
  SpeedTestError,
  type Measurements,
  type Phase,
  type TestMode,
  type TestResult,
  type TestServer,
} from "./types";

export interface TestUpdate {
  phase?: Phase;
  /** Current reading: Mbps while transferring, ms while measuring latency. */
  live?: number;
  /** Progress of the current phase, 0 to 1. */
  progress?: number;
  mode?: TestMode;
  serverName?: string;
  measured?: Partial<Measurements>;
}

export async function runSpeedTest(
  signal: AbortSignal,
  update: (u: TestUpdate) => void,
): Promise<TestResult> {
  if (!navigator.onLine) throw new SpeedTestError("offline");
  update({ phase: "connecting", live: 0, progress: 0 });

  let server: TestServer | null = null;
  try {
    server = await selectServer(signal);
  } catch (e) {
    signal.throwIfAborted();
    const canFallBack = TEST_CONFIG.limited.enabled && location.protocol.startsWith("http");
    if (!canFallBack) throw e;
  }
  const mode: TestMode = server ? "full" : "limited";
  const serverName = server?.name ?? location.host;
  const client = server ? await fetchClientInfo(server, signal) : {};
  update({ mode, serverName });

  const onTick = (live: number, progress: number) => update({ live, progress });

  let down: { mbps: number; bytes: number };
  update({ phase: "download", live: 0, progress: 0 });
  try {
    down = server
      ? await measureDownload(server.downloadUrl, signal, onTick)
      : await measurePageDownload(signal, onTick);
  } catch (e) {
    signal.throwIfAborted();
    // The page host could not be used either, so there is nothing to test against.
    throw server ? e : new SpeedTestError("no-server");
  }
  update({ measured: { download: down.mbps } });

  let up: { mbps: number; bytes: number } | null = null;
  if (server) {
    update({ phase: "upload", live: 0, progress: 0 });
    up = await measureUpload(server.uploadUrl, signal, onTick);
    update({ measured: { upload: up.mbps } });
  }

  update({ phase: "latency", live: 0, progress: 0 });
  await wait(TEST_CONFIG.latency.settleMs, signal); // let router queues drain
  const latency = await measureLatency(
    server?.pingUrl ?? location.pathname,
    signal,
    server ? { requireEmpty: true } : { method: "HEAD" },
    (samples, progress) => update({ live: median(samples), progress }),
  );
  update({ measured: latency });

  return {
    download: down.mbps,
    upload: up?.mbps ?? null,
    ...latency,
    mode,
    serverName,
    serverLocation: server?.location,
    client,
    bytesUsed: down.bytes + (up?.bytes ?? 0),
    finishedAt: Date.now(),
  };
}
