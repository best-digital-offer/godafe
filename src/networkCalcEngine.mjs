// Decimal rate units, decimal/binary file-size units, and duration in seconds.
export const fileUnits={KB:1e3,MB:1e6,GB:1e9,TB:1e12,KiB:1024,MiB:1048576,GiB:1073741824};
export const rateUnits={Kbps:1e3,Mbps:1e6,Gbps:1e9,"MB/s":8e6};
export const timeUnits={seconds:1,minutes:60,hours:3600};
function positive(x){const value=Number(x);return Number.isFinite(value)&&value>0?value:NaN;}
function unit(map,k){return Object.hasOwn(map,k)?map[k]:NaN;}
function valid(n){return Number.isFinite(n)&&n>0?n:null;}
export function transferSeconds(size,sizeUnit,rate,rateUnit){return valid(positive(size)*unit(fileUnits,sizeUnit)*8/(positive(rate)*unit(rateUnits,rateUnit)));}
export function requiredMbps(size,sizeUnit,duration,timeUnit){return valid(positive(size)*unit(fileUnits,sizeUnit)*8/(positive(duration)*unit(timeUnits,timeUnit)*1e6));}
export function convertRate(rate,from,to){return valid(positive(rate)*unit(rateUnits,from)/unit(rateUnits,to));}
