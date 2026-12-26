import { useSyncExternalStore } from "react";
import { runSpeedTest } from "./speedTest";
import {
  SpeedTestError,
  type ErrorCode,
  type Measurements,
  type Phase,
  type TestMode,
  type TestResult,
} from "./types";

export interface TestState {
  phase: Phase;
  live: number;
  progress: number;
  mode: TestMode | null;
  serverName: string | null;
  measured: Measurements;
  result: TestResult | null;
  error: ErrorCode | null;
}

const EMPTY: Measurements = { download: null, upload: null, ping: null, jitter: null };
const INITIAL: TestState = {
  phase: "idle",
  live: 0,
  progress: 0,
  mode: null,
  serverName: null,
  measured: EMPTY,
  result: null,
  error: null,
};

let state = INITIAL;
let controller: AbortController | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<TestState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const isRunning = (phase: Phase) =>
  phase === "connecting" || phase === "download" || phase === "upload" || phase === "latency";

export async function startTest() {
  if (isRunning(state.phase)) return;
  const ctrl = new AbortController();
  controller = ctrl;
  set({ ...INITIAL, phase: "connecting" });
  try {
    const result = await runSpeedTest(ctrl.signal, ({ measured, ...rest }) => {
      if (ctrl.signal.aborted) return;
      set({ ...rest, ...(measured && { measured: { ...state.measured, ...measured } }) });
    });
    if (!ctrl.signal.aborted) set({ phase: "complete", live: result.download, progress: 1, result });
  } catch (e) {
    if (ctrl.signal.aborted) return; // stopped by the visitor, already reset
    const code = !navigator.onLine
      ? "offline"
      : e instanceof SpeedTestError
        ? e.code
        : "interrupted";
    set({ phase: "error", live: 0, progress: 0, error: code });
  }
}

export function stopTest() {
  controller?.abort();
  set(INITIAL);
}

/** Starts a test from anywhere on the page and brings the gauge into view. */
export function startTestInView() {
  document.getElementById("speed-test")?.scrollIntoView({ block: "start" });
  void startTest();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useTest = <T,>(select: (s: TestState) => T): T =>
  useSyncExternalStore(subscribe, () => select(state), () => select(INITIAL));
