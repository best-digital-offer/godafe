import {txt,csv,esc,readCsv,stem,Options} from "./fileEngineCommon";
import {makePdf,makeXlsx} from "./fileDocumentEngine";
function ofxRows(s:string):string[][]{
  if(!/<OFX\b/i.test(s))throw new Error("This file is not an OFX/QFX/QBO statement.");
  const tx=[...s.matchAll(/<STMTTRN\b[^>]*>([\s\S]*?)(?:<\/STMTTRN>|(?=<STMTTRN\b)|(?=<\/BANKTRANLIST>))/gi)];
  const tag=(a:string,k:string)=>{const m=a.match(new RegExp("<"+k+">([^<\r\n]*)","i"));return (m?.[1]||"").trim().replaceAll("&amp;","&").replaceAll("&lt;","<").replaceAll("&gt;",">");};
  if(!tx.length)throw new Error("No bank transactions found.");
  const headers=["DTPOSTED","TRNAMT","TRNTYPE","FITID","NAME","MEMO","CHECKNUM"];
  return [headers,...tx.map(x=>headers.map(h=>tag(x[1],h)))];
}
function qifRows(s:string):string[][]{
  const out=[["Date","Amount","Payee","Memo","Number","Category"]];let row:Record<string,string>={};
  for(const line of s.split(/\r?\n/)){if(line==="^"){if(Object.keys(row).length)out.push(["D","T","P","M","N","L"].map(k=>row[k]||""));row={};}else if(/^[DTPMNL]/.test(line))row[line[0]]=line.slice(1);}
  if(out.length===1)throw new Error("No supported QIF transactions found.");return out;
}
function iifRows(s:string){const r=s.replace(/^\uFEFF/,"").split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split("\t"));if(!r.length||!r.some(x=>x[0].startsWith("!")))throw new Error("Not a recognizable QuickBooks IIF file.");return r;}
function normalizeOfx(s:string){const i=s.search(/<OFX\b/i);if(i<0)throw new Error("Not a valid OFX-family statement.");return s;}
function qboFromCsv(s:string,options:Options){
  const currency=(options.currency||"").toUpperCase(),institution=options.institutionId?.trim(),bank=options.bankId?.trim(),account=options.accountId?.trim(),balance=options.balance?.trim();
  if(!/^[A-Z]{3}$/.test(currency)||!institution||!bank||!account||!balance||!/^[-+]?\d+(?:\.\d{1,2})?$/.test(balance))throw new Error("Enter the ISO currency, institution ID (INTU.BID), bank ID, account ID and closing balance from your statement.");
  const rows=readCsv(s);if(rows.length<2)throw new Error("CSV needs a header row and at least one transaction.");
  const headers=rows[0].map(x=>x.trim().toLowerCase()),find=(keys:string[])=>headers.findIndex(h=>keys.includes(h));const date=find(["date","dtposted","transaction date"]),amount=find(["amount","trnamt"]),payee=find(["payee","name","description"]),id=find(["fitid","id","transaction id"]),memo=find(["memo","notes"]);
  if(date<0||amount<0)throw new Error("CSV must contain Date and Amount columns. Use ISO dates (YYYY-MM-DD), signed amounts, and optional Payee, Memo, ID columns.");
  const transactions=rows.slice(1).filter(r=>r.some(Boolean)).map((r,i)=>{
    const d=r[date].trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)throw new Error("Invalid ISO date in row "+(i+2));
    const value=r[amount]?.trim();if(!/^[+-]?\d+(?:\.\d{1,2})?$/.test(value||"")||!Number.isFinite(Number(value)))throw new Error("Invalid signed amount in row "+(i+2));
    return {date:d.replaceAll("-",""),value:Number(value).toFixed(2),payee:payee>=0?r[payee]||"":"",memo:memo>=0?r[memo]||"":"",id:id>=0?r[id]||"":d+"-"+i+"-"+value};
  });
  if(!transactions.length)throw new Error("No transactions found.");
  // OFX-compatible statement: user-supplied CSV may need real currency/account/bank ID before import.
  const min=transactions.map(x=>x.date).sort()[0],max=transactions.map(x=>x.date).sort().at(-1);
  return "OFXHEADER:100\r\nDATA:OFXSGML\r\nVERSION:102\r\nSECURITY:NONE\r\nENCODING:USASCII\r\nCHARSET:1252\r\nCOMPRESSION:NONE\r\nOLDFILEUID:NONE\r\nNEWFILEUID:NONE\r\n\r\n<OFX><SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><DTSERVER>"+max+"120000<LANGUAGE>ENG<INTU.BID>"+esc(institution)+"</SONRS></SIGNONMSGSRSV1><BANKMSGSRSV1><STMTTRNRS><TRNUID>1<STATUS><CODE>0<SEVERITY>INFO</STATUS><STMTRS><CURDEF>"+esc(currency)+"<BANKACCTFROM><BANKID>"+esc(bank)+"<ACCTID>"+esc(account)+"<ACCTTYPE>CHECKING</BANKACCTFROM><BANKTRANLIST><DTSTART>"+min+"<DTEND>"+max+transactions.map(t=>"<STMTTRN><TRNTYPE>"+(Number(t.value)<0?"DEBIT":"CREDIT")+"<DTPOSTED>"+t.date+"120000<TRNAMT>"+t.value+"<FITID>"+esc(t.id)+"<NAME>"+esc(t.payee)+"<MEMO>"+esc(t.memo)+"</STMTTRN>").join("")+"</BANKTRANLIST><LEDGERBAL><BALAMT>"+esc(balance)+"<DTASOF>"+max+"120000</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>";
}
export async function financialEngine(slug:string,file:File,options:Options={}){
  const s=await file.text(),n=stem(file.name),target=slug.split("-to-")[1];
  if(slug==="csv-to-qbo")return txt(qboFromCsv(s,options),n+".qbo","application/vnd.intu.qbo");
  if(target==="ofx")return txt(normalizeOfx(s).replace(/<INTU\.[A-Z]+>[^<\r\n]*(?:<\/INTU\.[A-Z]+>)?/gi,""),n+".ofx","application/x-ofx");
  if(target==="qfx"){const id=options.institutionId?.trim();if(!id)throw new Error("Enter the Quicken financial institution ID (INTU.BID).");const original=normalizeOfx(s);if(!/<\/SONRS>/i.test(original))throw new Error("The OFX statement must include a complete sign-on response.");const result=original.replace(/<INTU\.BID>[^<\r\n]*(?:<\/INTU\.BID>)?/gi,"").replace(/<\/SONRS>/i,"<INTU.BID>"+esc(id)+"</INTU.BID></SONRS>");return txt(result,n+".qfx","application/x-ofx");}
  const rows=slug.startsWith("qif-")?qifRows(s):slug.startsWith("iif-")?iifRows(s):ofxRows(s);
  if(target==="csv")return txt(csv(rows),n+".csv","text/csv");
  if(target==="excel")return makeXlsx(rows,n+".xlsx");
  if(target==="pdf")return makePdf(rows.map(r=>r.join(" | ")).join("\n"),n+".pdf");
  throw new Error("Unsupported financial file format.");
}
