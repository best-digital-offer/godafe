import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {percentage,dateDifference,dateOffset,parseDate,isoDate} from "../src/mathDateEngine.mjs";
import {mathDateLocales,mathDateCopy,mathDateDetails,mathDateSlugs} from "../src/mathDateCopy.mjs";
import {fileLanguages,filePath,fileText} from "../src/fileLocales.mjs";
const near=(a,b)=>assert(Math.abs(a-b)<1e-9);
near(percentage("of",20,150),30);
near(percentage("ratio",30,150),20);
near(percentage("change",80,100),25);
near(percentage("change",100,80),-20);
near(percentage("increase",80,25),100);
near(percentage("decrease",150,20),120);
near(percentage("of",-10,50),-5);
near(percentage("of",0,10),0);
assert.throws(()=>percentage("ratio",1,0));assert.throws(()=>percentage("change",-1,10));assert.throws(()=>percentage("increase",100,-1));assert.throws(()=>percentage("of",NaN,1));assert.throws(()=>percentage("of",1e13,1));
const day=parseDate;
assert.throws(()=>day("2023-02-29"));assert.throws(()=>day("2024-02-30"));assert.throws(()=>day("2101-01-01"));assert.throws(()=>day("2024-13-01"));assert.throws(()=>day("2024-2-1"));
assert.deepEqual(dateDifference(day("2024-02-28"),day("2024-03-01")),{days:2,weeks:0,remainder:2,weekdays:2});
assert.deepEqual(dateDifference(day("2024-02-28"),day("2024-03-01"),true),{days:3,weeks:0,remainder:3,weekdays:3});
assert.deepEqual(dateDifference(day("2024-03-02"),day("2024-03-04"),true),{days:3,weeks:0,remainder:3,weekdays:1});
assert.deepEqual(dateDifference(day("2024-03-04"),day("2024-03-11")),{days:7,weeks:1,remainder:0,weekdays:5});
assert.equal(dateDifference(day("2024-03-04"),day("2024-03-04"),true).days,1);
assert.equal(dateDifference(day("2024-03-04"),day("2024-03-04")).days,0);
assert.throws(()=>dateDifference(day("2024-03-04"),day("2024-03-01")));
const offset=(s,o,d=1)=>isoDate(dateOffset(day(s),{years:0,months:0,weeks:0,days:0,...o},d));
assert.equal(offset("2024-01-31",{months:1}),"2024-02-29");
assert.equal(offset("2023-01-31",{months:1}),"2023-02-28");
assert.equal(offset("2024-02-29",{years:1}),"2025-02-28");
assert.equal(offset("2024-03-31",{months:1},-1),"2024-02-29");
assert.equal(offset("2024-01-31",{months:1,weeks:1,days:2}),"2024-03-09");
assert.equal(offset("2024-03-01",{days:1},-1),"2024-02-29");
assert.throws(()=>offset("1900-01-01",{days:1},-1));assert.throws(()=>offset("2100-12-31",{days:1}));assert.throws(()=>offset("2024-01-31",{days:0.5}));
assert.deepEqual(mathDateLocales,fileLanguages);
for(const l of fileLanguages){
 const t=mathDateCopy(l);assert(Object.values(t).every(v=>typeof v==="string"&&v.length));
 assert(fileText(l).hubDesc.includes("158"));
 if(l!=="en"){assert.notEqual(t.percentName,mathDateCopy("en").percentName);assert.notEqual(t.dateName,mathDateCopy("en").dateName);}
 for(const slug of mathDateSlugs){
  const details=mathDateDetails(slug,l),html=await readFile("dist"+filePath(slug,l)+"index.html","utf8");
  assert(html.includes(details.name),slug+" "+l);
  assert(html.includes("https://www.godafe.com"+filePath(slug,l)),slug+" canonical");
  assert(html.includes('content="index,follow,max-image-preview:large"'),slug+" robots");
 }
}
console.log("Verified percentage modes, invalid inputs, date differences, inclusive dates, weekdays, leap years, month-end clamping, ranges and 32 localized pages.");
