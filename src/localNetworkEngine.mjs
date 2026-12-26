// Local command preparation only: no network I/O and no shell execution.
import {parseIP} from "./networkLookupEngine.mjs";
export function localTarget(value,ipOnly=false){
 const s=String(value).trim(),ip=parseIP(s);
 if(ip)return {host:ip.canonical,version:ip.version};
 if(ipOnly||s.length>253||!s||!/^([a-z0-9-]+\.)*[a-z0-9-]+\.?$/i.test(s))return null;
 const host=s.replace(/\.$/,"").toLowerCase();
 if(host.split(".").some(label=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)))return null;
 // Reject ambiguous numeric addresses (abbreviated, octal or otherwise not strict IPv4).
 if(/^[0-9.]+$/.test(host))return null;
 return {host,version:null};
}
export function localCommands(kind,value,port=""){
 const target=localTarget(value,kind==="ping");
 if(!target)return null;
 const {host,version}=target;
 if(kind==="ping")return [["Windows",`ping -n 20 ${host}`],["macOS",`${version===6?"ping6":"ping"} -c 20 ${host}`],["Linux",`ping${version===6?" -6":""} -c 20 ${host}`]];
 if(kind==="trace")return [["Windows",`tracert ${host}`],["macOS",`${version===6?"traceroute6":"traceroute"} ${host}`],["Linux",`traceroute${version===6?" -6":""} ${host}`]];
 if(kind==="port"){
  const n=Number(port);if(String(port).trim()===""||!Number.isSafeInteger(n)||n<1||n>65535)return null;
  return [["Windows PowerShell",`Test-NetConnection -ComputerName ${host} -Port ${n}`],["macOS / Linux",`nc -vz ${host} ${n}`]];
 }
 return null;
}
// Recognize numbered lines, preserve original content without guessing network paths or loss.
export function traceRows(text){
 if(typeof text!=="string"||text.length>65536)return null;
 const out=[];
 for(const row of text.split(/\r?\n/)){
  const m=row.match(/^\s*(\d{1,3})\s+(\S.*)$/);
  if(m&&+m[1]>=1&&+m[1]<=255)out.push({hop:+m[1],line:m[2].trim()});
  if(out.length>=64)break;
 }
 return out;
}
function number(value){
 if((typeof value!=="number"&&typeof value!=="string")||String(value).trim()==="")return null;
 const n=Number(value);return Number.isFinite(n)?n:null;
}
export function signalNoise(signal,noise){
 const s=number(signal),n=number(noise);
 return s===null||n===null||s< -150||s>0||n< -150||n>0?null:s-n;
}
export function lowestChannel(values){
 if(!Array.isArray(values)||values.length!==3)return null;
 const vals=values.map(number);if(vals.some(n=>n===null||n<0||n>100))return null;
 const min=Math.min(...vals);
 return {value:min,channels:[1,6,11].filter((_,i)=>vals[i]===min)};
}
export function linkRatio(measured,link){
 const m=number(measured),l=number(link);if(m===null||l===null||m<0||l<=0)return null;
 const n=m/l*100;return Number.isFinite(n)?n:null;
}
