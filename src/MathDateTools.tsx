import {useState} from "react";
import {mathDateCopy} from "./mathDateCopy.mjs";
import {calculatorCopy} from "./calculatorCopy.mjs";
import {fileText} from "./fileLocales.mjs";
import {todayDay,formattedDate} from "./calculatorEngine.mjs";
import {percentage,parseDate,isoDate,dateDifference,dateOffset} from "./mathDateEngine.mjs";
import type {PercentMode} from "./mathDateEngine.mjs";
const field="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text";
const panel="glass mt-8 max-w-3xl rounded-card p-6 space-y-5";
const button="key min-h-12 rounded-xl px-5";
const output="rounded-xl border border-line bg-ink p-4";
const modes:PercentMode[]=["of","ratio","change","increase","decrease"];
const formulas={of:"A × B ÷ 100",ratio:"A ÷ B × 100",change:"(B − A) ÷ A × 100",increase:"A × (1 + B ÷ 100)",decrease:"A × (1 − B ÷ 100)"};
const labelKeys={of:["percent","number"],ratio:["part","total"],change:["old","new"],increase:["number","percent"],decrease:["number","percent"]};
// 'of' takes the percent as A and the amount as B, so multiplication is commutative.
function PercentCalculator({locale}:{locale:string}){
 const t=mathDateCopy(locale),c=calculatorCopy(locale);
 const [mode,setMode]=useState<PercentMode>("of"),[a,setA]=useState(""),[b,setB]=useState("");
 const [result,setResult]=useState<number|null>(null),[error,setError]=useState("");
 const clear=()=>{setResult(null);setError("");};
 const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:8});
 return <form className={panel} onSubmit={e=>{e.preventDefault();clear();try{if(!a.trim()||!b.trim())throw Error();setResult(percentage(mode,Number(a),Number(b)));}catch{setError(t.numberError);}}}>
  <label className="block text-sm text-mute">{c.calc}<select className={field} value={mode} onChange={e=>{setMode(e.target.value as PercentMode);setA("");setB("");clear();}}>{modes.map(x=><option key={x} value={x}>{t[x]}</option>)}</select></label>
  <div className="grid gap-4 sm:grid-cols-2">{[a,b].map((value,i)=><label key={i} className="block text-sm text-mute">{t[labelKeys[mode][i]]}<input className={field} dir="ltr" type="number" step="any" required value={value} onChange={e=>{(i?setB:setA)(e.target.value);clear();}}/></label>)}</div>
  <button className={button} type="submit">{c.calc}</button>
  <p className="text-sm text-mute">{t.formula}: <bdi dir="ltr">{formulas[mode]}</bdi></p>
  {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
  {result!==null&&<div className={output} aria-live="polite"><p className="text-sm text-mute">{c.result}</p><p className="wide break-all text-3xl text-cyan"><bdi>{mode==="ratio"||mode==="change"?new Intl.NumberFormat(locale,{style:"percent",maximumFractionDigits:8}).format(result/100):fmt.format(result)}</bdi></p></div>}
 </form>;
}
type Offset={years:string;months:string;weeks:string;days:string};
function DateCalculator({locale}:{locale:string}){
 const t=mathDateCopy(locale),c=calculatorCopy(locale),f=fileText(locale);
 const today=isoDate(todayDay());
 const [mode,setMode]=useState("difference"),[start,setStart]=useState(today),[end,setEnd]=useState(today);
 const [inclusive,setInclusive]=useState(false),[direction,setDirection]=useState<1|-1>(1);
 const [offset,setOffset]=useState<Offset>({years:"0",months:"0",weeks:"0",days:"0"}),[error,setError]=useState("");
 const [diff,setDiff]=useState<ReturnType<typeof dateDifference>|null>(null),[date,setDate]=useState<number|null>(null);
 const clear=()=>{setDiff(null);setDate(null);setError("");};
 const fmt=new Intl.NumberFormat(locale);
 const labels={years:f.years,months:f.months,weeks:t.weeks,days:f.days};
 const dateInput=(label:string,value:string,setter:(v:string)=>void)=><label className="block text-sm text-mute">{label}<input dir="ltr" className={field} type="date" required min="1900-01-01" max="2100-12-31" value={value} onChange={e=>{setter(e.target.value);clear();}}/></label>;
 return <form className={panel} onSubmit={e=>{e.preventDefault();clear();try{
   const s=parseDate(start);
   if(mode==="difference")setDiff(dateDifference(s,parseDate(end),inclusive));
   else {if(Object.values(offset).some(v=>!v.trim()))throw Error("date");setDate(dateOffset(s,{years:Number(offset.years),months:Number(offset.months),weeks:Number(offset.weeks),days:Number(offset.days)},direction));}
 }catch(e){setError(e instanceof Error&&e.message==="order"?t.orderError:t.dateError);}}}>
  <label className="block text-sm text-mute">{c.calc}<select className={field} value={mode} onChange={e=>{setMode(e.target.value);clear();}}><option value="difference">{t.difference}</option><option value="offset">{t.offset}</option></select></label>
  <div className="grid gap-4 sm:grid-cols-2">{dateInput(t.start,start,setStart)}{mode==="difference"&&dateInput(t.end,end,setEnd)}</div>
  {mode==="difference"?<label className="flex items-center gap-2 text-sm text-mute"><input type="checkbox" checked={inclusive} onChange={e=>{setInclusive(e.target.checked);clear();}}/>{t.inclusive}</label>:<>
  <label className="block text-sm text-mute">{t.offset}<select className={field} value={direction} onChange={e=>{setDirection(Number(e.target.value) as 1|-1);clear();}}><option value="1">{t.add}</option><option value="-1">{t.subtract}</option></select></label>
  <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">{(Object.keys(offset) as (keyof Offset)[]).map(k=><label key={k} className="block text-sm text-mute">{labels[k]}<input type="number" dir="ltr" className={field} min="0" max="100000" step="1" required value={offset[k]} onChange={e=>{setOffset({...offset,[k]:e.target.value});clear();}}/></label>)}</div></>}
  <button className={button} type="submit">{c.calc}</button>
  {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
  {diff&&<div className={output+" grid gap-4 sm:grid-cols-3"} aria-live="polite"><div><p className="text-sm text-mute">{f.days}</p><p className="wide text-3xl text-cyan">{fmt.format(diff.days)}</p></div><div><p className="text-sm text-mute">{t.weeks} / {f.days}</p><p className="wide text-2xl"><bdi>{fmt.format(diff.weeks)} / {fmt.format(diff.remainder)}</bdi></p></div><div><p className="text-sm text-mute">{t.weekdays}</p><p className="wide text-2xl">{fmt.format(diff.weekdays)}</p></div></div>}
  {date!==null&&<div className={output} aria-live="polite"><p className="text-sm text-mute">{c.result}</p><p className="wide text-2xl text-cyan">{formattedDate(date,"gregory",locale)}</p><p className="mt-1"><bdi dir="ltr">{isoDate(date)}</bdi></p></div>}
 </form>;
}
export function MathDateTools({slug,locale}:{slug:string;locale:string}){return slug==="percentage-calculator"?<PercentCalculator locale={locale}/>:<DateCalculator locale={locale}/>;}
