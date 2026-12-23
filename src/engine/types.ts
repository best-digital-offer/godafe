/** A LibreSpeed-compatible test server. URLs may be absolute or relative. */
export interface TestServer {
  id: string;
  name: string;
  location?: string;
  downloadUrl: string;
  uploadUrl: string;
  pingUrl: string;
  ipUrl?: string;
}

export type Phase =
  | "idle"
  | "connecting"
  | "download"
  | "upload"
  | "latency"
  | "complete"
  | "error";

/**
 * full:    a dedicated test server answered, all four metrics are measured.
 * limited: no test server answered, so only download and latency are measured,
 *          against the host that serves this page. Upload stays null.
 */
export type TestMode = "full" | "limited";

export type ErrorCode = "offline" | "no-server" | "timeout" | "interrupted";

export class SpeedTestError extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface ClientInfo {
  ip?: string;
  isp?: string;
  location?: string;
}

export interface Measurements {
  download: number | null;
  upload: number | null;
  ping: number | null;
  jitter: number | null;
}

export interface TestResult extends Measurements {
  download: number;
  ping: number;
  jitter: number;
  mode: TestMode;
  serverName: string;
  serverLocation?: string;
  client: ClientInfo;
  bytesUsed: number;
  finishedAt: number;
}
