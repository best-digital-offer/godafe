export const PROBE_COUNT:number,PROBE_TIMEOUT_MS:number,PROBE_INTERVAL_MS:number,PROBE_MARKER:string;
export type ProbeSample={status:"ok";ms:number}|{status:"timeout"|"network"|"invalid"}|{status:"http";code:number};
export type ProbeSummary={attempted:number;succeeded:number;failed:number;failurePercent:number|null;mean:number|null;median:number|null;min:number|null;max:number|null;p95:number|null;variation:number|null;pairs:number};
export function summarizeProbes(samples:ProbeSample[]):ProbeSummary;
export function pingNonresponse(sent:string|number,received:string|number):{sent:number;received:number;missing:number;percent:number}|null;
export function speedComparison(near:string|number,room:string|number,wired:string|number):{near:number|null;room:number|null;wired:number|null;roomVsNear:number|null;roomVsWired:number|null};
export function runProbes(options?:{signal?:AbortSignal;onSample?:(sample:ProbeSample,all:ProbeSample[])=>void}):Promise<ProbeSample[]>;
