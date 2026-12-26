import {MIN_DAY,MAX_DAY} from "./calculatorEngine.mjs";
const DAY=86400000;
export function percentage(mode,a,b){
 if(![a,b].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e12))throw new Error("number");
 let n;
 switch(mode){
 case "of": n=a*b/100;break;
 case "ratio": if(b===0)throw new Error("number");n=a/b*100;break;
 case "change": if(a<=0)throw new Error("number");n=(b-a)/a*100;break;
 case "increase": case "decrease": if(b<0)throw new Error("number");n=a*(1+(mode==="increase"?1:-1)*b/100);break;
 default:throw new Error("number");
 }
 if(!Number.isFinite(n))throw new Error("number");
 return Object.is(n,-0)?0:n;
}
function check(day){
 if(!Number.isInteger(day)||day<MIN_DAY||day>MAX_DAY)throw new Error("date");
 return day;
}
export function parseDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error("date");
 const [y,m,d]=value.split("-").map(Number),day=check(Date.UTC(y,m-1,d)/DAY);
 if(isoDate(day)!==value)throw new Error("date");
 return day;
}
export function isoDate(day){return new Date(check(day)*DAY).toISOString().slice(0,10);}
export function dateDifference(start,end,inclusive=false){
 check(start);check(end);if(start>end)throw new Error("order");
 const days=end-start+(inclusive?1:0),weeks=Math.floor(days/7),remainder=days%7;
 let weekdays=weeks*5;
 for(let i=0;i<remainder;i++){const weekday=new Date((start+i)*DAY).getUTCDay();if(weekday>=1&&weekday<=5)weekdays++;}
 return {days,weeks,remainder,weekdays};
}
export function dateOffset(start,offset,direction){
 check(start);if(![1,-1].includes(direction)||!["years","months","weeks","days"].every(k=>Number.isInteger(offset[k])&&offset[k]>=0&&offset[k]<=100000))throw new Error("date");
 const date=new Date(start*DAY),index=date.getUTCFullYear()*12+date.getUTCMonth()+direction*(offset.years*12+offset.months);
 const y=Math.floor(index/12),m=index-y*12;
 if(y<1900||y>2100)throw new Error("date");
 const lastDay=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 const base=Date.UTC(y,m,Math.min(date.getUTCDate(),lastDay))/DAY;
 return check(base+direction*(offset.weeks*7+offset.days));
}
