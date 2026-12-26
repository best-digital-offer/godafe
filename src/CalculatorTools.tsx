import {useState,useEffect} from "react";
import {calculatorCopy} from "./calculatorCopy.mjs";
import {fileText} from "./fileLocales.mjs";
import {CALENDARS,MIN_DAY,MAX_DAY,calendarDay,calendarParts,todayDay,formattedDate,calculateAge,estimateZakat,estimateSalaryTax} from "./calculatorEngine.mjs";
import type {Calendar,DateParts} from "./calculatorEngine.mjs";
const field="mt-2 block w-full rounded-lg border border-line bg-ink p-3 text-text";
const panel="glass mt-8 max-w-3xl rounded-card p-6 space-y-5";
type Fields={year:string;month:string;day:string};
const blank:Fields={year:"",month:"",day:""};
const strParts=(p:DateParts):Fields=>({year:String(p.year),month:String(p.month),day:String(p.day)});
const asParts=(p:Fields)=>({year:p.year.trim()?Number(p.year):NaN,month:p.month.trim()?Number(p.month):NaN,day:p.day.trim()?Number(p.day):NaN});
function initialDay(){return Math.max(MIN_DAY,Math.min(MAX_DAY,todayDay()));}
function Dates({slug,locale}:{slug:string;locale:string}){
 const c=calculatorCopy(locale),t=fileText(locale),age=slug==="age-calculator";
 const [cal,setCal]=useState<Calendar>("gregory");
 const [birth,setBirth]=useState<Fields>(blank),[reference,setReference]=useState(()=>strParts(calendarParts(initialDay(),"gregory")));
 const [result,setResult]=useState<{day:number;age?:ReturnType<typeof calculateAge>}|null>(null),[error,setError]=useState("");
 const fmt=new Intl.NumberFormat(locale);
 function changeCalendar(next:Calendar){
  const convert=(v:Fields)=>{try{return strParts(calendarParts(calendarDay(asParts(v),cal),next));}catch{return blank;}};
  setBirth(convert(birth));setReference(convert(reference));setCal(next);setResult(null);setError("");
 }
 function changeInput(set:(v:Fields)=>void,v:Fields){set(v);setResult(null);setError("");}
 function run(){
  setError("");setResult(null);
  try{
   const end=calendarDay(asParts(reference),cal);
   if(age){
    const start=calendarDay(asParts(birth),cal);
    if(start>end){setError(c.invalidOrder);return;}
    setResult({day:end,age:calculateAge(start,end,cal)});
   }else setResult({day:end});
  }catch(e){setError(e instanceof Error&&e.message==="order"?c.invalidOrder:c.invalidDate);}
 }
 const dateFields=(label:string,value:Fields,set:(v:Fields)=>void)=><fieldset className="space-y-2"><legend className="text-sm font-semibold">{label}</legend><div className="grid grid-cols-3 gap-2">{(["year","month","day"] as const).map(key=><label key={key} className="text-sm text-mute">{c[key]}<input type="number" inputMode="numeric" min={1} max={key==="year"?2100:key==="month"?12:31} step={1} value={value[key]} onChange={e=>changeInput(set,{...value,[key]:e.target.value})} className={field} required/></label>)}</div></fieldset>;
 return <section className={panel}><form onSubmit={e=>{e.preventDefault();run();}} className="space-y-5">
  <label className="block text-sm text-mute">{c.calendar}<select className={field} value={cal} onChange={e=>changeCalendar(e.target.value as Calendar)}>{CALENDARS.map(k=><option key={k} value={k}>{c[k]}</option>)}</select></label>
  {age&&dateFields(t.birth,birth,setBirth)}
  {dateFields(age?c.asOf:c.calendar+" · "+c[cal],reference,setReference)}
  <button type="button" className="key-quiet rounded-lg px-4 py-2 text-sm" onClick={()=>changeInput(setReference,strParts(calendarParts(initialDay(),cal)))}>{c.today}</button>
  <p className="text-sm text-mute">{c.calendarLimit}</p>
  <button type="submit" className="key min-h-12 rounded-xl px-5">{age?t.calcAge:t.convertDate}</button>
 </form>
 {error&&<p role="alert" className="text-amber-300">{error}</p>}
 {result&&<div aria-live="polite" className="rounded-xl border border-line bg-ink p-4 space-y-4">
  {result.age?<><p className="text-sm text-mute">{c[cal]} · {formattedDate(result.day,cal,locale)}</p><div className="grid grid-cols-3 gap-3">
    {([["years",result.age.years],["months",result.age.months],["days",result.age.days]] as const).map(([k,v])=><div key={k}><div className="readout text-3xl text-cyan">{fmt.format(v)}</div><div className="text-sm text-mute">{t[k]}</div></div>)}
   </div><p>{c.totalDays}: <strong>{fmt.format(result.age.totalDays)}</strong></p>{result.age.nextBirthday!==null&&<p>{c.nextBirthday}: <strong>{fmt.format(result.age.nextBirthday)}</strong></p>}</>:<div className="grid gap-3 sm:grid-cols-2">{CALENDARS.map(k=><div key={k} className="rounded-lg border border-line p-4"><p className="text-sm text-mute">{c[k]}</p><p className="font-semibold">{formattedDate(result.day,k,locale)}</p><p className="text-sm text-mute" dir="ltr">{Object.values(calendarParts(result.day,k)).map((n,i)=>String(n).padStart(i===0?4:2,"0")).join("-")}</p></div>)}</div>}
 </div>}
 <p className="text-sm text-mute">{c.privacy}</p>
 </section>;
}
const COUNTER_KEY="godafe-tasbih-v1",COUNT_MAX=1_000_000;
function initialCounter(){
 try{const old=JSON.parse(localStorage.getItem(COUNTER_KEY)||"null");if(old&&Number.isInteger(old.count)&&old.count>=0&&old.count<=COUNT_MAX&&Number.isInteger(old.target)&&old.target>0&&old.target<=COUNT_MAX)return old as {count:number;target:number};}catch{}
 return {count:0,target:33};
}
function Tasbih({locale}:{locale:string}){
 const c=calculatorCopy(locale),t=fileText(locale),fmt=new Intl.NumberFormat(locale);
 const [state,setState]=useState({count:0,target:33}),[targetText,setTargetText]=useState("33"),[restored,setRestored]=useState(false);
 useEffect(()=>{const saved=initialCounter();setState(saved);setTargetText(String(saved.target));setRestored(true);},[]);
 useEffect(()=>{if(restored)try{localStorage.setItem(COUNTER_KEY,JSON.stringify(state));}catch{}},[state,restored]);
 const setTarget=(target:number)=>{setTargetText(String(target));setState(s=>({...s,target}));};
 const valid=Number.isInteger(Number(targetText))&&Number(targetText)>0&&Number(targetText)<=COUNT_MAX;
 return <section className={panel+" text-center"}>
  <div className="flex justify-center flex-wrap gap-2">{[33,99,100].map(n=><button key={n} type="button" aria-pressed={state.target===n} onClick={()=>setTarget(n)} className={(state.target===n?"key":"key-quiet")+" rounded-lg px-4 py-2"}>{fmt.format(n)}</button>)}</div>
  <label className="block max-w-xs mx-auto text-sm text-mute">{c.target}<input type="number" min={1} max={COUNT_MAX} step={1} value={targetText} aria-invalid={!valid} onChange={e=>{setTargetText(e.target.value);const n=+e.target.value;if(Number.isInteger(n)&&n>0&&n<=COUNT_MAX)setState(s=>({...s,target:n}));}} className={field}/></label>
  <div className="readout text-6xl" aria-live="polite">{fmt.format(state.count)}</div>
  <progress className="w-full accent-cyan" value={Math.min(state.count,state.target)} max={state.target} aria-label={c.target}/>
  <p className="text-sm text-mute">{fmt.format(state.count)} / {fmt.format(state.target)}{state.count>=state.target?" · "+c.reached:""}</p>
  <button type="button" disabled={state.count>=COUNT_MAX||!valid} onClick={()=>setState(s=>({...s,count:Math.min(COUNT_MAX,s.count+1)}))} className="key min-h-20 w-full rounded-xl text-2xl disabled:opacity-50">{t.count} +</button>
  <div className="flex justify-center gap-3"><button disabled={state.count===0} type="button" onClick={()=>setState(s=>({...s,count:Math.max(0,s.count-1)}))} className="key-quiet rounded-lg px-4 py-3 disabled:opacity-50">{c.minus}</button><button type="button" onClick={()=>setState(s=>({...s,count:0}))} className="key-quiet rounded-lg px-4 py-3">{t.reset}</button></div>
  <p className="text-sm text-mute">{c.saved}</p>
 </section>;
}
const currencies=["USD","INR","SAR","AED","EUR","GBP","IDR","TRY","BRL","JPY","CNY","CAD","AUD","PKR","MYR","KRW","RUB"];
function Finances({slug,locale}:{slug:string;locale:string}){
 const c=calculatorCopy(locale),t=fileText(locale),zakat=slug==="zakat-calculator";
 const [currency,setCurrency]=useState("");
 const [cash,setCash]=useState("0"),[metals,setMetals]=useState("0"),[other,setOther]=useState("0"),[liabilities,setLiabilities]=useState("0"),[nisab,setNisab]=useState(""),[rate,setRate]=useState("2.5");
 const [gross,setGross]=useState(""),[deductions,setDeductions]=useState("0"),[brackets,setBrackets]=useState([{from:"0",rate:""}]);
 const [zr,setZr]=useState<ReturnType<typeof estimateZakat>|null>(null),[sr,setSr]=useState<ReturnType<typeof estimateSalaryTax>|null>(null),[error,setError]=useState("");
 const fmt=new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}),money=(n:number)=>fmt.format(n)+(currency?" "+currency:"");
 const reset=()=>{setZr(null);setSr(null);setError("");};
 const val=(s:string)=>s.trim()?Number(s):NaN;
 const amount=(label:string,value:string,set:(s:string)=>void,max=1e12)=><label className="block text-sm text-mute">{label}<input type="number" inputMode="decimal" min="0" max={max} step="any" value={value} onChange={e=>{reset();set(e.target.value);}} className={field} required/></label>;
 function run(){
  reset();
  try{
   if(zakat)setZr(estimateZakat({cash:val(cash),metals:val(metals),other:val(other),debts:val(liabilities),nisab:val(nisab),rate:val(rate)}));
   else setSr(estimateSalaryTax({gross:val(gross),deductions:val(deductions),brackets:brackets.map(b=>[val(b.from),val(b.rate)])}));
  }catch(e){setError(e instanceof Error&&e.message==="brackets"?c.invalidBrackets:c.invalidAmount);}
 }
 function editBracket(i:number,key:"from"|"rate",value:string){reset();setBrackets(old=>old.map((b,j)=>j===i?{...b,[key]:value}:b));}
 return <section className={panel}><form onSubmit={e=>{e.preventDefault();run();}} className="space-y-4">
  <label className="block text-sm text-mute">{t.currency}<select className={field} value={currency} onChange={e=>{reset();setCurrency(e.target.value);}}><option value="">—</option>{currencies.map(k=><option key={k} value={k}>{k}</option>)}</select></label>
  <p className="text-sm text-mute">{c.currencyHint}</p>
  {zakat?<div className="grid gap-4 sm:grid-cols-2">
   {amount(c.cash,cash,setCash)}{amount(c.metals,metals,setMetals)}{amount(c.other,other,setOther)}{amount(t.debts,liabilities,setLiabilities)}{amount(t.nisab,nisab,setNisab)}{amount(t.rate,rate,setRate,100)}
  </div>:<>
   <div className="grid gap-4 sm:grid-cols-2">{amount(c.gross,gross,setGross)}{amount(c.deductions,deductions,setDeductions)}</div>
   <p className="text-sm text-mute">{t.taxExample}</p>
   <div className="space-y-3">{brackets.map((b,i)=><div key={i} className="flex flex-wrap items-end gap-3 rounded-lg border border-line p-3">
    <label className="flex-1 min-w-28 text-sm text-mute">{c.threshold}<input type="number" min={0} max={1e12} step="any" value={b.from} readOnly={i===0} onChange={e=>editBracket(i,"from",e.target.value)} className={field} required/></label>
    <label className="flex-1 min-w-24 text-sm text-mute">{t.rate}<input type="number" min={0} max={100} step="any" value={b.rate} onChange={e=>editBracket(i,"rate",e.target.value)} className={field} required/></label>
    {i>0&&<button type="button" onClick={()=>{reset();setBrackets(old=>old.filter((_,j)=>j!==i));}} className="key-quiet rounded-lg px-3 py-3">{c.remove}</button>}
   </div>)}</div>
   <button type="button" disabled={brackets.length>=20} onClick={()=>{reset();setBrackets(old=>[...old,{from:"",rate:""}]);}} className="key-quiet rounded-lg px-4 py-3 disabled:opacity-50">{c.addBracket}</button>
  </>}
  <button type="submit" className="key min-h-12 rounded-xl px-5">{c.calc}</button>
 </form>
 {error&&<p role="alert" className="text-amber-300">{error}</p>}
 {zr&&<div className="rounded-xl border border-line bg-ink p-4 space-y-3" aria-live="polite"><p className="text-mute">{t.assets}: {money(zr.assets)}</p><p>{t.netAssets}: {money(zr.net)}</p><p>{t.nisab}: {money(+nisab)}</p>{!zr.eligible&&<p className="text-mute">{c.below}</p>}<div className="text-mute">{t.estimatedZakat}</div><p className="readout text-3xl text-cyan">{money(zr.due)}</p></div>}
 {sr&&<div className="rounded-xl border border-line bg-ink p-4 space-y-4" aria-live="polite">
  <p>{c.taxable}: {money(sr.taxable)}</p><p className="text-sm text-mute">{t.estimatedTax}</p><p className="readout text-3xl text-cyan">{money(sr.tax)}</p><p>{t.afterTax}: {money(sr.afterTax)} · {t.effectiveRate}: {fmt.format(sr.effective)}%</p>
  <div className="overflow-x-auto"><table className="w-full text-sm text-start"><thead><tr className="text-mute"><th className="p-2 text-start">{c.threshold}</th><th className="p-2 text-start">{t.rate}</th><th className="p-2 text-start">{c.portion}</th><th className="p-2 text-start">{c.tax}</th></tr></thead><tbody>{sr.breakdown.map(b=><tr key={b.from} className="border-t border-line"><td className="p-2">{fmt.format(b.from)}</td><td className="p-2">{fmt.format(b.rate)}%</td><td className="p-2">{money(b.portion)}</td><td className="p-2">{money(b.tax)}</td></tr>)}</tbody></table></div>
 </div>}
 <p className="text-sm text-mute">{c.privacy}</p>
 </section>;
}
export function CalculatorTools({slug,locale}:{slug:string;locale:string}){
 if(slug==="age-calculator"||slug==="date-converter")return <Dates slug={slug} locale={locale}/>;
 if(slug==="tasbih-counter")return <Tasbih locale={locale}/>;
 return <Finances slug={slug} locale={locale}/>;
}
