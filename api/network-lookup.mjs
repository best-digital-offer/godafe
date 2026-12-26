import {normalizeName,parseIP,recordTypes,resolvers,normalizeDNS} from "../src/networkLookupEngine.mjs";
function json(res,status,body){
 res.setHeader("Cache-Control","private, no-store, max-age=0");
 res.setHeader("Content-Type","application/json; charset=utf-8");
 res.setHeader("X-Content-Type-Options","nosniff");res.status(status).json(body);
}
const field=(h,name)=>{const v=h[name];return typeof v==="string"?v.slice(0,180):null;};
const decoded=v=>{try{return v?decodeURIComponent(v):null;}catch{return v;}};
export function visitorInfo(headers){
 const input=field(headers,"x-vercel-forwarded-for")??field(headers,"x-forwarded-for");
 const ip=input?parseIP(input.split(",")[0]):null;
 return {ip:ip?.canonical??null,version:ip?.version??null,country:field(headers,"x-vercel-ip-country"),region:field(headers,"x-vercel-ip-country-region"),city:decoded(field(headers,"x-vercel-ip-city"))};
}
async function getJSON(url,accept="application/json"){
 const response=await fetch(url,{headers:{Accept:accept},signal:AbortSignal.timeout(4500),cache:"no-store",redirect:"error"});
 if(!response.ok)throw new Error("upstream");
 return response.json();
}
export async function networkDetails(ip,fetchJSON=getJSON){
 const base="https://stat.ripe.net/data/";
 const d=await fetchJSON(base+"network-info/data.json?resource="+encodeURIComponent(ip)+"&sourceapp=godafe");
 if(d?.status!=="ok"||!d.data||!Array.isArray(d.data.asns))throw new Error("upstream");
 const asns=d.data.asns.map(String).filter(a=>/^\d{1,10}$/.test(a)).slice(0,3);
 const prefix=typeof d.data.prefix==="string"?d.data.prefix:null;
 const names=await Promise.all(asns.map(async asn=>{try{const x=await fetchJSON(base+"as-overview/data.json?resource=AS"+asn+"&sourceapp=godafe");return {asn:"AS"+asn,name:typeof x?.data?.holder==="string"?x.data.holder.slice(0,300):null};}catch{return {asn:"AS"+asn,name:null};}}));
 return {ip,prefix,networks:names};
}
export default async function handler(req,res){
 if(req.method!=="POST"){res.setHeader("Allow","POST");return json(res,405,{error:"method"});}
 let b=req.body;
 if(typeof b==="string"){try{b=JSON.parse(b);}catch{return json(res,400,{error:"invalid"});}}
 if(!b||typeof b!=="object")return json(res,400,{error:"invalid"});
 try{
  if(b.action==="visitor"){
   const v=visitorInfo(req.headers);return json(res,v.ip?200:503,v.ip?v:{error:"unavailable"});
  }
  if(b.action==="dns"){
   const name=typeof b.name==="string"&&normalizeName(b.name),type=b.type,resolver=b.resolver;
   if(!name||!recordTypes.includes(type)||!Object.hasOwn(resolvers,resolver))return json(res,400,{error:"invalid"});
   const url=resolvers[resolver]+"?name="+encodeURIComponent(name)+"&type="+encodeURIComponent(type);
   const d=normalizeDNS(await getJSON(url,"application/dns-json"));
   return json(res,200,d);
  }
  if(b.action==="network"){
   const ip=typeof b.ip==="string"&&parseIP(b.ip);
   if(!ip||ip.special)return json(res,400,{error:"invalid"});
   return json(res,200,await networkDetails(ip.canonical));
  }
  return json(res,400,{error:"invalid"});
 }catch{return json(res,502,{error:"unavailable"});}
}
