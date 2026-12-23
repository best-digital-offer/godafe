import { SAME_ORIGIN_SERVER, TEST_CONFIG } from "./config";
import { median, ping, withTimeout } from "./latency";
import { SpeedTestError, type ClientInfo, type TestServer } from "./types";

const isServer = (s: Partial<TestServer> | null): s is TestServer =>
  !!s && [s.id, s.downloadUrl, s.uploadUrl, s.pingUrl].every((v) => typeof v === "string" && v);

export async function loadServers(signal?: AbortSignal): Promise<TestServer[]> {
  try {
    return await withTimeout(TEST_CONFIG.selection.timeoutMs, signal, async (s) => {
      const list: unknown = await (await fetch(TEST_CONFIG.serverListUrl, { signal: s })).json();
      const valid = Array.isArray(list) ? list.filter(isServer) : [];
      return valid.length ? valid : [SAME_ORIGIN_SERVER];
    });
  } catch {
    signal?.throwIfAborted();
    return [SAME_ORIGIN_SERVER];
  }
}

/** Pings every configured server and returns the one with the lowest latency. */
export async function selectServer(signal?: AbortSignal): Promise<TestServer> {
  const { pings, timeoutMs } = TEST_CONFIG.selection;
  const servers = await loadServers(signal);
  const checks = await Promise.allSettled(
    servers.map(async (server) => {
      const samples: number[] = [];
      for (let i = 0; i <= pings; i++) {
        const ms = await ping(server.pingUrl, signal, { requireEmpty: true, timeoutMs });
        if (i > 0) samples.push(ms); // the first request includes connection setup
      }
      return { server, latency: median(samples) };
    }),
  );
  signal?.throwIfAborted();
  const reachable = checks
    .flatMap((c) => (c.status === "fulfilled" ? [c.value] : []))
    .sort((a, b) => a.latency - b.latency);
  if (!reachable.length) throw new SpeedTestError("no-server");
  const { server } = reachable[0];
  return { ...server, name: server.name || location.host };
}

/** Reads what the test server knows about the visitor. Missing fields stay missing. */
export async function fetchClientInfo(server: TestServer, signal: AbortSignal): Promise<ClientInfo> {
  if (!server.ipUrl) return {};
  const url = `${server.ipUrl}${server.ipUrl.includes("?") ? "&" : "?"}isp=true`;
  try {
    return await withTimeout(3000, signal, async (s) => {
      const data = await (await fetch(url, { cache: "no-store", signal: s })).json();
      const ip = String(data.processedString ?? "").split(" - ")[0].trim();
      const raw = data.rawIspInfo && typeof data.rawIspInfo === "object" ? data.rawIspInfo : {};
      return {
        ip: /^[\d.]+$|^[\da-f:.]+$/i.test(ip) ? ip : undefined,
        isp: raw.org ? String(raw.org).replace(/^AS\d+\s+/, "") : undefined,
        location: [raw.city, raw.country].filter(Boolean).join(", ") || undefined,
      };
    });
  } catch {
    signal.throwIfAborted();
    return {};
  }
}
