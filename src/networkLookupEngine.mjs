export const recordTypes=["A","AAAA","CNAME","MX","TXT","NS","SOA","CAA","SRV","PTR"];
export const typeCodes={A:1,AAAA:28,CNAME:5,MX:15,TXT:16,NS:2,SOA:6,CAA:257,SRV:33,PTR:12};
const reverseTypes=Object.fromEntries(Object.entries(typeCodes).map(([k,v])=>[v,k]));
export const resolvers={google:"https://dns.google/resolve",cloudflare:"https://cloudflare-dns.com/dns-query"};
export function normalizeName(input){
 const s=String(input).trim().replace(/\.$/,"");
 if(!s||s.length>253||/[\s:/?#@%\\\[\]]/.test(s))return null;
 let host;
 try{host=new URL("https://"+s).hostname.toLowerCase();}catch{return null;}
 if(host.length>253||!host.includes(".")||host.split(".").some(label=>!/^[_a-z0-9](?:[_a-z0-9-]{0,61}[_a-z0-9])?$/.test(label)))return null;
 if(parseIP(host))return null;
 return host;
}
function ipv4(s){
 const a=s.split(".");
 if(a.length!==4||a.some(n=>! /^(0|[1-9][0-9]{0,2})$/.test(n)||+n>255))return null;
 return a.map(Number);
}
function ipv6(s){
 if(!/^[0-9a-f:.]+$/i.test(s)||!s.includes(":")||s.includes(":::")||s.split("::").length>2)return null;
 if(s.includes(".")){const last=s.lastIndexOf(":");const tail=ipv4(s.slice(last+1));if(!tail)return null;s=s.slice(0,last+1)+((tail[0]<<8)|tail[1]).toString(16)+":"+((tail[2]<<8)|tail[3]).toString(16);}
 const compressed=s.includes("::");const [left,right=""]=s.split("::");
 const l=left?left.split(":"):[],r=right?right.split(":"):[];
 if([...l,...r].some(x=>!/^[a-f0-9]{1,4}$/i.test(x)))return null;
 const missing=8-l.length-r.length;
 if(compressed?missing<1:missing!==0)return null;
 return [...l,...Array(compressed?missing:0).fill("0"),...r].map(x=>parseInt(x,16));
}
function compact(a){
 let start=-1,len=1;
 for(let i=0;i<a.length;){if(a[i]!==0){i++;continue;}let j=i;while(j<a.length&&a[j]===0)j++;if(j-i>len){start=i;len=j-i;}i=j;}
 const h=a.map(x=>x.toString(16));
 return start<0?h.join(":"):h.slice(0,start).join(":")+"::"+h.slice(start+len).join(":");
}
function v4special(a){
 const [x,y,z]=a;
 if(x===10||x===127||x===0||x>=224||x===169&&y===254||x===172&&y>=16&&y<=31||x===192&&y===168||x===100&&y>=64&&y<=127||x===192&&y===0&&(z===0||z===2)||x===198&&(y===18||y===19||y===51&&z===100)||x===203&&y===0&&z===113)return true;
 return false;
}
export function parseIP(input){
 const s=String(input).trim();const a=ipv4(s);
 if(a)return {version:4,canonical:a.join("."),expanded:a.join("."),special:v4special(a)};
 const b=ipv6(s);if(!b)return null;
 const mapped=b.slice(0,5).every(x=>x===0)&&b[5]===65535;
 return {version:6,canonical:compact(b),expanded:b.map(x=>x.toString(16).padStart(4,"0")).join(":"),special:mapped||(b[0]&0xe000)!==0x2000||b[0]===0x2001&&b[1]===0xdb8};
}
export function reverseName(input){
 const ip=parseIP(input);if(!ip)return null;
 return ip.version===4?ip.canonical.split(".").reverse().join(".")+".in-addr.arpa":ip.expanded.replaceAll(":","").split("").reverse().join(".")+".ip6.arpa";
}
export function dnsStatus(status){return ({0:"NOERROR",1:"FORMERR",2:"SERVFAIL",3:"NXDOMAIN",4:"NOTIMP",5:"REFUSED"})[status]??"RCODE "+status;}
export function normalizeDNS(data){
 if(!data||!Number.isInteger(data.Status)||data.Status<0||data.Status>4095)throw new Error("response");
 const records=(Array.isArray(data.Answer)?data.Answer:[]).filter(r=>r&&typeof r.name==="string"&&Number.isInteger(r.type)&&Number.isFinite(r.TTL)&&r.TTL>=0&&typeof r.data==="string").slice(0,100).map(r=>({name:r.name,type:reverseTypes[r.type]??String(r.type),ttl:r.TTL,value:r.data}));
 return {status:dnsStatus(data.Status),code:data.Status,records,truncated:data.TC===true||(Array.isArray(data.Answer)&&data.Answer.length>100)};
}
export function compareDNS(a,b,type){
 if(!a||!b||a.code!==0||b.code!==0||a.truncated||b.truncated)return "unknown";
 const values=x=>[...new Set(x.records.filter(r=>r.type===type||r.type==="CNAME").map(r=>r.name.toLowerCase().replace(/\.$/,"")+"|"+r.type+"|"+(r.type==="TXT"?r.value:r.value.toLowerCase().replace(/\.$/,""))))].sort();
 const x=values(a),y=values(b);
 return !x.length&&!y.length?"empty":!x.length||!y.length||JSON.stringify(x)!==JSON.stringify(y)?"different":"match";
}
