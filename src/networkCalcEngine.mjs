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
// A constant throughput over an interval, converted back to a chosen file-size unit.
export function transferVolume(rate,rateUnit,duration,timeUnit,outUnit){
 return valid(positive(rate)*unit(rateUnits,rateUnit)*positive(duration)*unit(timeUnits,timeUnit)/8/unit(fileUnits,outUnit));
}
function nonnegative(x){
 if((typeof x!=="string"&&typeof x!=="number")||String(x).trim()==="")return NaN;
 const n=Number(x);return Number.isFinite(n)&&n>=0?n:NaN;
}
export function activityPlan(rows,headroom){
 const margin=nonnegative(headroom);
 if(!Array.isArray(rows)||!Number.isFinite(margin)||margin>1000)return null;
 let down=0,up=0;
 for(const row of rows){
  const count=nonnegative(row.count);
  if(!Number.isSafeInteger(count)||count>10000)return null;
  if(count===0)continue;
  const d=nonnegative(row.down),u=nonnegative(row.up);
  if(!Number.isFinite(d)||!Number.isFinite(u))return null;
  down+=count*d;up+=count*u;
 }
 const factor=1+margin/100,result={down,up,totalDown:down*factor,totalUp:up*factor};
 return Object.values(result).every(Number.isFinite)?result:null;
}
