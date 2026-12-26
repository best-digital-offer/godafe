// Date-only arithmetic. UTC day numbers avoid DST and time-zone rollover.
const DAY=86400000;
export const CALENDARS=["gregory","islamic-umalqura","islamic-civil","persian"];
export const MIN_DAY=Date.UTC(1900,0,1)/DAY,MAX_DAY=Date.UTC(2100,11,31)/DAY;
const formats=new Map();
function calendarFormatter(calendar){
 if(!CALENDARS.includes(calendar))throw new Error("calendar");
 if(!formats.has(calendar)){
  const f=new Intl.DateTimeFormat("en-US",{calendar,numberingSystem:"latn",timeZone:"UTC",year:"numeric",month:"numeric",day:"numeric"});
  if(f.resolvedOptions().calendar!==calendar)throw new Error("calendar");
  formats.set(calendar,f);
 }
 return formats.get(calendar);
}
export function calendarParts(day,calendar){
 if(!Number.isInteger(day))throw new Error("date");
 const p=Object.fromEntries(calendarFormatter(calendar).formatToParts(new Date(day*DAY)).map(({type,value})=>[type,value]));
 const result={year:+p.year,month:+p.month,day:+p.day};
 if(!Object.values(result).every(Number.isInteger))throw new Error("calendar");
 return result;
}
function compare(a,b){return a.year-b.year||a.month-b.month||a.day-b.day;}
export function calendarDay(parts,calendar){
 const {year,month,day}=parts;
 if(![year,month,day].every(Number.isInteger)||year<1||month<1||month>12||day<1||day>31)throw new Error("date");
 let lo=MIN_DAY,hi=MAX_DAY;
 while(lo<=hi){
  const m=Math.floor((lo+hi)/2),v=compare(calendarParts(m,calendar),parts);
  if(v===0)return m;if(v<0)lo=m+1;else hi=m-1;
 }
 throw new Error("date");
}
export function todayDay(){
 const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY;
}
export function formattedDate(day,calendar,locale){
 return new Intl.DateTimeFormat(locale,{calendar,timeZone:"UTC",year:"numeric",month:"long",day:"numeric"}).format(new Date(day*DAY));
}
function addMonthsClamped(parts,count,calendar){
 const index=parts.year*12+parts.month-1+count,year=Math.floor(index/12),month=index%12+1;
 for(let day=parts.day;day>0;day--){
  try{return calendarDay({year,month,day},calendar);}catch(e){if(e.message!=="date")throw e;}
 }
 throw new Error("date");
}
export function calculateAge(birthDay,asOfDay,calendar){
 if(!Number.isInteger(birthDay)||!Number.isInteger(asOfDay)||birthDay<MIN_DAY||asOfDay>MAX_DAY||birthDay>asOfDay)throw new Error("order");
 const birth=calendarParts(birthDay,calendar),end=calendarParts(asOfDay,calendar);
 let months=(end.year-birth.year)*12+end.month-birth.month;
 let anchor=addMonthsClamped(birth,months,calendar);
 if(anchor>asOfDay){months--;anchor=addMonthsClamped(birth,months,calendar);}
 let nextBirthday=null;
 try{
  const years=Math.floor(months/12),anniversary=addMonthsClamped(birth,years*12,calendar);
  nextBirthday=anniversary===asOfDay?0:addMonthsClamped(birth,(years+1)*12,calendar)-asOfDay;
 }catch{}
 return {years:Math.floor(months/12),months:months%12,days:asOfDay-anchor,totalDays:asOfDay-birthDay,nextBirthday};
}
function money(n){if(!Number.isFinite(n)||n<0||n>1e12)throw new Error("amount");return n;}
export function estimateZakat({cash,metals,other,debts,nisab,rate}){
 for(const n of [cash,metals,other,debts,nisab])money(n);
 if(nisab<=0||!Number.isFinite(rate)||rate<=0||rate>100)throw new Error("amount");
 const assets=cash+metals+other,net=Math.max(0,assets-debts),eligible=net>=nisab;
 return {assets,net,eligible,due:eligible?net*rate/100:0};
}
export function estimateSalaryTax({gross,deductions,brackets}){
 money(gross);money(deductions);
 if(deductions>gross||!Array.isArray(brackets)||!brackets.length||brackets.length>20)throw new Error("brackets");
 for(let i=0;i<brackets.length;i++){
  const [from,rate]=brackets[i];money(from);
  if(!Number.isFinite(rate)||rate<0||rate>100||(!i&&from!==0)||(i&&from<=brackets[i-1][0]))throw new Error("brackets");
 }
 const taxable=gross-deductions;
 const breakdown=brackets.map(([from,rate],i)=>{
  const to=brackets[i+1]?.[0]??null,portion=Math.max(0,Math.min(taxable,to??taxable)-from);
  return {from,to,rate,portion,tax:portion*rate/100};
 });
 const tax=breakdown.reduce((n,b)=>n+b.tax,0);
 return {taxable,tax,afterTax:gross-tax,effective:gross?tax/gross*100:0,breakdown};
}
