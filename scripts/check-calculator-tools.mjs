import assert from "node:assert/strict";
import {calendarDay,calendarParts,calculateAge,CALENDARS,MIN_DAY,MAX_DAY,estimateZakat,estimateSalaryTax} from "../src/calculatorEngine.mjs";
import {calculatorSlugs,calculatorCopy,calculatorDetails} from "../src/calculatorCopy.mjs";
import {fileLanguages,filePath,localFileTool} from "../src/fileLocales.mjs";
import {readFile} from "node:fs/promises";
const g=(year,month,day)=>calendarDay({year,month,day},"gregory");
assert.deepEqual(calendarParts(g(2024,3,20),"persian"),{year:1403,month:1,day:1});
assert.deepEqual(calendarParts(g(2024,3,11),"islamic-umalqura"),{year:1445,month:9,day:1});
for(const cal of CALENDARS){
 for(let day=MIN_DAY;day<=MAX_DAY;day+=337)assert.equal(calendarDay(calendarParts(day,cal),cal),day,cal);
 assert.equal(calendarDay(calendarParts(MAX_DAY,cal),cal),MAX_DAY);
}
for(const parts of [{year:2025,month:2,day:29},{year:2024,month:4,day:31},{year:2024,month:0,day:1},{year:1899,month:12,day:31},{year:2101,month:1,day:1}])assert.throws(()=>calendarDay(parts,"gregory"),/date/);
assert.deepEqual(calculateAge(g(2000,2,29),g(2025,2,28),"gregory"),{years:25,months:0,days:0,totalDays:9131,nextBirthday:0});
const monthEnd=calculateAge(g(2000,1,31),g(2026,3,1),"gregory");
assert.equal(monthEnd.years,26);assert.equal(monthEnd.months,1);assert.equal(monthEnd.days,1);
const cross=calculateAge(g(2024,2,28),g(2024,3,1),"gregory");assert.equal(cross.totalDays,2);assert.equal(cross.days,2);
assert.throws(()=>calculateAge(g(2026,4,1),g(2025,4,1),"gregory"),/order/);
const hb=calendarDay({year:1440,month:1,day:1},"islamic-umalqura"),he=calendarDay({year:1445,month:1,day:1},"islamic-umalqura");
const ha=calculateAge(hb,he,"islamic-umalqura");assert.equal(ha.years,5);assert.equal(ha.months,0);assert.equal(ha.days,0);
assert(ha.totalDays<5*365);
for(const cal of CALENDARS){
 for(let start=MIN_DAY;start<MAX_DAY-1000;start+=755){
  const res=calculateAge(start,start+999,cal);assert(res.years>=0&&res.months>=0&&res.months<12&&res.days>=0&&res.days<=31);assert.equal(res.totalDays,999);
 }
}
const z=estimateZakat({cash:6000,metals:3000,other:2000,debts:1000,nisab:10000,rate:2.5});
assert.deepEqual(z,{assets:11000,net:10000,eligible:true,due:250});
assert.equal(estimateZakat({cash:100,metals:0,other:0,debts:120,nisab:50,rate:2.5}).due,0);
assert.equal(estimateZakat({cash:99,metals:0,other:0,debts:0,nisab:100,rate:2.5}).eligible,false);
assert.throws(()=>estimateZakat({cash:0,metals:0,other:0,debts:0,nisab:0,rate:2.5}),/amount/);
const s=estimateSalaryTax({gross:50000,deductions:5000,brackets:[[0,0],[10000,10],[30000,20]]});
assert.equal(s.taxable,45000);assert.equal(s.tax,5000);assert.equal(s.afterTax,45000);assert.equal(s.effective,10);
assert.deepEqual(s.breakdown.map(x=>x.tax),[0,2000,3000]);
assert.equal(estimateSalaryTax({gross:10000,deductions:0,brackets:[[0,10],[10000,20]]}).tax,1000);
for(const brackets of [[[100,10]],[[0,0],[1000,10],[1000,20]],[[0,101]],[[0,NaN]],[]])assert.throws(()=>estimateSalaryTax({gross:10000,deductions:0,brackets}),/brackets/);
const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
let count=0;
for(const locale of fileLanguages){
 const c=calculatorCopy(locale);assert(Object.values(c).every(Boolean),locale);
 for(const slug of calculatorSlugs){
  const p=calculatorDetails(slug,locale),local=localFileTool([slug,"",""],locale);
  assert.equal(p.title+" | Godafe",local.title);
  const page=await readFile("dist"+filePath(slug,locale)+"index.html","utf8");
  for(const value of [p.name,p.title,p.description,p.note,c.privacy])assert(page.includes(value)||page.includes(esc(value)),locale+" "+slug+" "+value.slice(0,25));
  count++;
 }
}
console.log("Calculator checks:",count,"localized pages; date round trips, invalid dates, leap years, month ends, Hijri age, threshold and marginal tax math.");
