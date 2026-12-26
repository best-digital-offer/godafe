export const PROBE_COUNT=12, PROBE_TIMEOUT_MS=4000, PROBE_INTERVAL_MS=400;
export const PROBE_MARKER="godafe-diagnostic-v1";
const average = numbers => numbers.length?numbers.reduce((sum,x)=>sum+x,0)/numbers.length:null;
export function summarizeProbes(samples){
 const successes=samples.filter(s=>s.status==="ok"&&Number.isFinite(s.ms)&&s.ms>=0);
 const times=successes.map(s=>s.ms).sort((a,b)=>a-b);
 const n=times.length, middle=Math.floor(n/2);
 const adjacent=[];
 for(let i=1;i<samples.length;i++)if(samples[i-1].status==="ok"&&samples[i].status==="ok"&&Number.isFinite(samples[i-1].ms)&&Number.isFinite(samples[i].ms)&&samples[i-1].ms>=0&&samples[i].ms>=0)
   adjacent.push(Math.abs(samples[i].ms-samples[i-1].ms));
 const failed=samples.length-n;
 return {attempted:samples.length,succeeded:n,failed,failurePercent:samples.length?failed/samples.length*100:null,
  mean:average(times),median:n?(n%2?times[middle]:(times[middle-1]+times[middle])/2):null,
  min:n?times[0]:null,max:n?times[n-1]:null,p95:n?times[Math.ceil(n*0.95)-1]:null,
  variation:average(adjacent),pairs:adjacent.length};
}
export function pingNonresponse(sent,received){
 if(String(sent).trim()===""||String(received).trim()==="")return null;
 const s=Number(sent),r=Number(received);
 return Number.isSafeInteger(s)&&Number.isSafeInteger(r)&&s>0&&r>=0&&r<=s?{sent:s,received:r,missing:s-r,percent:(s-r)/s*100}:null;
}
export function speedComparison(near,room,wired){
 const parse=x=>String(x).trim()!==""&&Number.isFinite(Number(x))&&Number(x)>0?Number(x):null;
 const n=parse(near),r=parse(room),w=parse(wired);
 return {near:n,room:r,wired:w,roomVsNear:n!==null&&r!==null&&Number.isFinite(r/n*100)?r/n*100:null,
  roomVsWired:w!==null&&r!==null&&Number.isFinite(r/w*100)?r/w*100:null};
}
export async function probeOnce({url,signal,fetcher=fetch,clock=()=>performance.now(),timeout=PROBE_TIMEOUT_MS}){
 if(signal?.aborted)return null;
 const controller=new AbortController();
 const cancel=()=>controller.abort();
 signal?.addEventListener("abort",cancel,{once:true});
 let timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeout);
 const start=clock();
 try{
  const response=await fetcher(url,{cache:"no-store",credentials:"omit",redirect:"error",signal:controller.signal});
  if(signal?.aborted)return null;
  if(timedOut)return {status:"timeout"};
  if(!response.ok)return {status:"http",code:response.status};
  const body=await response.text();
  if(signal?.aborted)return null;
  if(timedOut)return {status:"timeout"};
  if(body.trim()!==PROBE_MARKER)return {status:"invalid"};
  return {status:"ok",ms:Math.max(0,clock()-start)};
 }catch{
  if(signal?.aborted)return null;
  return {status:timedOut?"timeout":"network"};
 }finally{
  clearTimeout(timer);signal?.removeEventListener("abort",cancel);
 }
}
function pause(ms,signal){
 return new Promise(resolve=>{
  if(signal?.aborted){resolve();return;}
  const done=()=>{clearTimeout(timer);signal?.removeEventListener("abort",done);resolve();};
  const timer=setTimeout(done,ms);
  signal?.addEventListener("abort",done,{once:true});
 });
}
export async function runProbes({signal,onSample=()=>{},probe=probeOnce,wait=pause,nonce=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}={}){
 const results=[];
 for(let i=0;i<PROBE_COUNT&&!signal?.aborted;i++){
  const sample=await probe({url:"/diagnostic-probe.txt?run="+encodeURIComponent(nonce)+"&n="+i,signal});
  if(!sample||signal?.aborted)break;
  results.push(sample);onSample(sample,[...results]);
  if(i<PROBE_COUNT-1)await wait(PROBE_INTERVAL_MS,signal);
 }
 return results;
}
