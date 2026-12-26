// Decimal file-size units, consistent with the bandwidth calculators.
export function estimateTransferSeconds(sizeMB, measuredMbps) {
 const size=Number(sizeMB),rate=Number(measuredMbps);
 if(sizeMB===""||measuredMbps==null||!(size>0&&rate>0&&Number.isFinite(size)&&Number.isFinite(rate)))return null;
 const seconds=size*8/rate;
 return Number.isFinite(seconds)?seconds:null;
}
export function planPercentage(measuredMbps,planMbps) {
 const actual=Number(measuredMbps),plan=Number(planMbps);
 if(measuredMbps==null||planMbps===""||!(actual>=0&&plan>0&&Number.isFinite(actual)&&Number.isFinite(plan)))return null;
 const percent=actual/plan*100;
 return Number.isFinite(percent)?percent:null;
}
