import type { TestServer } from "./types";

export const TEST_CONFIG = {
  /** Editable at deploy time without rebuilding the frontend. */
  serverListUrl: "/servers.json",
  selection: { pings: 3, timeoutMs: 3000 },
  /** graceMs is discarded so TCP slow start does not drag the average down. */
  // Vercel Functions accept request and response payloads up to 4.5 MB by default.
  // Keep each upload and download chunk under that platform limit.
  download: { streams: 6, chunkMb: 4, durationMs: 10_000, graceMs: 1_500 },
  upload: { streams: 4, blobMb: 4, durationMs: 10_000, graceMs: 2_000 },
  latency: { samples: 20, timeoutMs: 4000, settleMs: 600 },
  /** No bytes for this long means the connection has dropped. */
  stallMs: 8_000,
  /**
   * With no test server reachable, measure download and latency against the
   * page host. Set enabled to false to show an error instead.
   */
  limited: { enabled: true, streams: 4, durationMs: 6_000, graceMs: 1_000, maxBytes: 60e6 },
};

/** Used when servers.json is missing: the Node server in /server on this origin. */
export const SAME_ORIGIN_SERVER: TestServer = {
  id: "same-origin",
  name: "",
  downloadUrl: "/api/backend/garbage",
  uploadUrl: "/api/backend/empty",
  pingUrl: "/api/backend/empty",
  ipUrl: "/api/backend/getIP",
};

