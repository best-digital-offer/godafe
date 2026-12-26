import {localNetworkSlugs,localNetworkDetails} from "@/localNetworkCopy.mjs";
import {connectionSlugs,connectionDetails} from "@/connectionCopy.mjs";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Closing";
import { startTest, useTest, isRunning } from "@/engine/store";
import { seoLocales } from "@/i18n/seo";
import legalPages from "@/legalPages.json";
import editorialData from "@/content/editorial.json";
import localData from "@/content/localized.json";
import { siteOrigin, toolPath, languageEntries, localizedTools } from "@/seo";
import { getNavigation } from "@/i18n/navigation";
import { GuideLinks, guideGroups, internationalGuidePath } from "@/InternationalGuide";
import { networkCalculatorSlugs, networkCalcDetails } from "@/networkCalcCopy.mjs";

import { networkDiagnosticSlugs, diagnosticDetails } from "@/networkDiagnosticCopy.mjs";

import { networkLookupSlugs, lookupDetails } from "@/networkLookupCopy.mjs";
import {speedFocusSlugs,speedFocusDetails} from "@/speedFocusCopy.mjs";

const editorial = editorialData as Record<string, {summary:string;sections:string[][];sources:string[][];related:string[]}>;
type Translation = {label:string;links:string;limits:string;check:string;failed:string;response:string;copy:string;copied:string;speed:string[][];wifi:string[][];ping:string[][];};
const translations = localData as Record<string, Translation>;
function translationKey(slug:string): "speed"|"wifi"|"ping" { return slug==="wifi-speed-test"?"wifi":slug==="ping-test"?"ping":"speed"; }
function LocalContent({slug,locale}:{slug:string;locale:string}) {
 const copy=translations[locale]??translations.en;
 const related=localizedTools.filter(x=>x!==slug);
 return <section className="mt-12 max-w-3xl" aria-label={copy.label}>
 {copy[translationKey(slug)].map(([heading,body])=><section className="mt-8" key={heading}><h2 className="wide text-2xl">{heading}</h2><p className="mt-3 leading-relaxed text-mute">{body}</p></section>)}
 <nav className="mt-8" aria-label={copy.links}><h2 className="wide text-xl">{copy.links}</h2><ul className="mt-3 flex flex-wrap gap-4">{related.map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{seoLocales[locale as keyof typeof seoLocales][translationKey(x)][0].replace(/\s*\|\s*Godafe\s*$/i,"")}</a></li>)}{locale==="en"&&[["Testing methodology","/methodology/"]].map(([name,href])=><li key={href}><a className="text-cyan underline" href={href}>{name}</a></li>)}</ul></nav>
 <nav className="mt-8" aria-label={copy.links}><ul className="flex flex-wrap gap-4">{localNetworkSlugs.map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{localNetworkDetails(x,locale).title}</a></li>)}{connectionSlugs.map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{connectionDetails(x,locale).title}</a></li>)}{speedFocusSlugs.map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{speedFocusDetails(x,locale).title}</a></li>)}{networkDiagnosticSlugs.filter(x=>x!=="ping-test").map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{diagnosticDetails(x,locale).title}</a></li>)}{networkLookupSlugs.map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{lookupDetails(x,locale).title}</a></li>)}{networkCalculatorSlugs.map(x=><li key={x}><a className="text-cyan underline" href={toolPath(x,locale)}>{networkCalcDetails(x,locale).title}</a></li>)}</ul></nav>
 <nav className="mt-8 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-5" aria-label={getNavigation(locale as keyof typeof seoLocales).choose}>{languageEntries(slug).map(({code,name,href})=><a key={code} lang={code} hrefLang={code} href={href} className={locale===code?"font-semibold text-text":"text-mute underline"}>{name}</a>)}</nav></section>;
}
function EditorialArticle({index}:{index:number}) {
 const article=editorial[guideSlugs[index]];
 return <article className="max-w-3xl"><h1 className="wide text-4xl">{guides[index]}</h1>
 <p className="mt-3 text-sm text-mute">Godafe editorial guide · Updated December 25, 2026</p>
 <p className="mt-6 text-lg leading-relaxed text-mute">{article.summary}</p>
 {article.sections.map(([heading,body])=><section key={heading} className="mt-8"><h2 className="wide text-2xl">{heading}</h2><p className="mt-3 leading-relaxed text-mute">{body}</p></section>)}
 <h2 className="wide mt-10 text-xl">Sources and further reading</h2><ul className="mt-3 list-disc space-y-2 pl-5">{article.sources.map(([name,href])=><li key={href}><a href={href} className="text-cyan underline">{name}</a></li>)}</ul>
 <p className="mt-6 text-sm text-mute">Examples are illustrative calculations, not results from an independent lab. Read how Godafe measures connections in our <a href="/methodology/" className="underline">methodology</a>.</p>
 <h2 className="wide mt-8 text-xl">Try this with your own connection</h2><div className="mt-3 flex flex-wrap gap-4">{article.related.map(path=><a className="text-cyan underline" key={path} href={path==="products/test"?"/products/test":`/${path}/`}>{path==="products/test"?"Free internet speed test":tools.find(x=>x[0]===path)?.[1]??guides[guideSlugs.indexOf(path.replace(/^guide-/,""))]??path}</a>)}</div><a className="mt-6 inline-block text-cyan underline" href="/guides/">Back to all guides</a></article>;
}

import { tools, categories, explanations } from "@/networkCatalogue";
export { tools, categories, explanations } from "@/networkCatalogue";
const localizedControls: Record<string,{start:string;again:string;run:string;download:string;upload:string;ping:string;jitter:string;how:string}>={
 en:{start:"Start speed test",again:"Run test again",run:"Run check",download:"Download",upload:"Upload",ping:"Ping",jitter:"Jitter",how:"How it works"},
 fr:{start:"Démarrer le test",again:"Refaire le test",run:"Lancer le test",download:"Téléchargement",upload:"Envoi",ping:"Ping",jitter:"Gigue",how:"Fonctionnement"},
 de:{start:"Speedtest starten",again:"Test wiederholen",run:"Prüfen",download:"Download",upload:"Upload",ping:"Ping",jitter:"Jitter",how:"So funktioniert es"},
 es:{start:"Iniciar prueba",again:"Repetir prueba",run:"Ejecutar prueba",download:"Descarga",upload:"Subida",ping:"Ping",jitter:"Jitter",how:"Cómo funciona"},
 pt:{start:"Iniciar teste",again:"Testar novamente",run:"Executar teste",download:"Download",upload:"Upload",ping:"Ping",jitter:"Jitter",how:"Como funciona"},
 nl:{start:"Start test",again:"Test opnieuw",run:"Controle uitvoeren",download:"Download",upload:"Upload",ping:"Ping",jitter:"Jitter",how:"Zo werkt het"},
 it:{start:"Avvia test",again:"Ripeti test",run:"Esegui controllo",download:"Download",upload:"Upload",ping:"Ping",jitter:"Jitter",how:"Come funziona"},
 hi:{start:"गति परीक्षण शुरू करें",again:"फिर से जांचें",run:"जांच शुरू करें",download:"डाउनलोड",upload:"अपलोड",ping:"पिंग",jitter:"जिटर",how:"यह कैसे काम करता है"},
 id:{start:"Mulai tes",again:"Tes lagi",run:"Jalankan pemeriksaan",download:"Unduh",upload:"Unggah",ping:"Ping",jitter:"Jitter",how:"Cara kerja"},
 tr:{start:"Testi başlat",again:"Tekrar test et",run:"Kontrolü çalıştır",download:"İndirme",upload:"Yükleme",ping:"Ping",jitter:"Jitter",how:"Nasıl çalışır"},
 ar:{start:"ابدأ الاختبار",again:"أعد الاختبار",run:"بدء الفحص",download:"التنزيل",upload:"الرفع",ping:"Ping",jitter:"التذبذب",how:"آلية العمل"},
 ja:{start:"速度テスト開始",again:"もう一度テスト",run:"チェックを実行",download:"ダウンロード",upload:"アップロード",ping:"Ping",jitter:"ジッター",how:"仕組み"},
 zh:{start:"开始测速",again:"重新测试",run:"运行检测",download:"下载",upload:"上传",ping:"Ping",jitter:"抖动",how:"工作原理"},
 ru:{start:"Начать тест",again:"Повторить тест",run:"Проверить",download:"Загрузка",upload:"Отдача",ping:"Ping",jitter:"Джиттер",how:"Как это работает"},
 ko:{start:"속도 측정 시작",again:"다시 테스트",run:"검사 실행",download:"다운로드",upload:"업로드",ping:"핑",jitter:"지터",how:"작동 방식"},
 fi:{start:"Aloita nopeustesti",again:"Testaa uudelleen",run:"Käynnistä testi",download:"Lataus",upload:"Lähetys",ping:"Ping",jitter:"Viiveen vaihtelu",how:"Näin testi toimii"},
};
const localizedExplanations: Record<string, Record<string, string>> = {
 en: {"internet-speed-test":"The test transfers data to an available endpoint and estimates download, upload and response time. Results reflect your device, local network, provider and route.","wifi-speed-test":"This measures internet performance over your current WiFi connection. It cannot separate wireless limits from router or provider performance.","ping-test":"This page measures browser request timing, including browser and server processing. It is not ICMP ping and may differ from latency to a game or other service."},
 fr: {"internet-speed-test":"Le test échange des données avec un serveur disponible et estime le débit descendant, le débit montant et le temps de réponse. Les résultats dépendent de l’appareil, du réseau local et du trajet réseau.","wifi-speed-test":"Cette mesure évalue Internet via votre WiFi actuel. Elle ne peut pas isoler les limites sans fil de celles du routeur ou du fournisseur.","ping-test":"Cette page mesure le temps des requêtes du navigateur, y compris le traitement du serveur. Ce n’est pas un ping ICMP et le résultat peut différer de celui d’un jeu."},
 de: {"internet-speed-test":"Der Test überträgt Daten zu einem verfügbaren Endpunkt und schätzt Download, Upload und Antwortzeit. Die Werte hängen von Gerät, lokalem Netzwerk, Anbieter und Verbindungspfad ab.","wifi-speed-test":"Dieser Test misst die Internetleistung über dein aktuelles WLAN. Einschränkungen durch Funk, Router und Anbieter lassen sich dabei nicht getrennt bestimmen.","ping-test":"Diese Seite misst die Dauer von Browseranfragen einschließlich Browser- und Serververarbeitung. Das ist kein ICMP-Ping und kann vom Ping zu einem Spiel abweichen."},
 es: {"internet-speed-test":"La prueba transfiere datos a un servidor disponible y estima la descarga, la subida y el tiempo de respuesta. Influyen el dispositivo, la red local, el proveedor y la ruta.","wifi-speed-test":"Esta medición comprueba Internet mediante tu WiFi actual. No permite separar los límites inalámbricos de los del router o proveedor.","ping-test":"Esta página mide el tiempo de las solicitudes del navegador, incluido el procesamiento del servidor. No es un ping ICMP y puede diferir del de un juego."},
 pt: {"internet-speed-test":"O teste transfere dados para um servidor disponível e estima download, upload e tempo de resposta. Os resultados dependem do dispositivo, da rede local, do provedor e da rota.","wifi-speed-test":"Esta medição verifica a Internet pela sua conexão WiFi atual. Ela não separa limitações do sinal sem fio das limitações do roteador ou provedor.","ping-test":"Esta página mede o tempo das solicitações do navegador, incluindo o processamento do servidor. Não é ping ICMP e pode diferir do ping de um jogo."},
 nl: {"internet-speed-test":"De test verstuurt gegevens naar een beschikbare server en schat download, upload en reactietijd. Apparaat, lokaal netwerk, provider en route beïnvloeden de uitkomst.","wifi-speed-test":"Deze meting controleert internet via je huidige wifi. Beperkingen van wifi, router en provider zijn hiermee niet afzonderlijk vast te stellen.","ping-test":"Deze pagina meet de tijd van browserverzoeken, inclusief verwerking door browser en server. Dit is geen ICMP-ping en kan afwijken van de ping naar een game."},
 it: {"internet-speed-test":"Il test trasferisce dati a un server disponibile e stima download, upload e tempo di risposta. I risultati dipendono da dispositivo, rete locale, provider e percorso.","wifi-speed-test":"Questa misurazione controlla Internet tramite il WiFi attuale. Non distingue i limiti wireless da quelli del router o del provider.","ping-test":"Questa pagina misura i tempi delle richieste del browser, inclusa l’elaborazione del server. Non è un ping ICMP e può differire da quello di un gioco."},
 hi: {"internet-speed-test":"यह जांच उपलब्ध सर्वर से डेटा भेजकर डाउनलोड, अपलोड और प्रतिक्रिया समय का अनुमान लगाती है। नतीजे डिवाइस, स्थानीय नेटवर्क, प्रदाता और नेटवर्क मार्ग पर निर्भर करते हैं।","wifi-speed-test":"यह जांच आपके मौजूदा WiFi पर इंटरनेट प्रदर्शन मापती है। इससे वायरलेस, राउटर और प्रदाता की सीमाओं को अलग-अलग नहीं मापा जा सकता।","ping-test":"यह पेज ब्राउज़र अनुरोधों का समय मापता है, जिसमें सर्वर प्रक्रिया भी शामिल है। यह ICMP पिंग नहीं है और गेम के पिंग से अलग हो सकता है।"},
 id: {"internet-speed-test":"Tes mengirim data ke server yang tersedia untuk memperkirakan download, upload, dan waktu respons. Hasil dipengaruhi perangkat, jaringan lokal, penyedia, dan rute.","wifi-speed-test":"Pengukuran ini memeriksa internet melalui WiFi yang sedang digunakan. Batas WiFi, router, dan penyedia tidak dapat dipisahkan secara akurat.","ping-test":"Halaman ini mengukur waktu permintaan browser, termasuk pemrosesan browser dan server. Ini bukan ping ICMP dan dapat berbeda dari ping ke game."},
 tr: {"internet-speed-test":"Test, indirme, yükleme ve yanıt süresini tahmin etmek için kullanılabilir bir sunucuya veri aktarır. Sonuçları cihaz, yerel ağ, sağlayıcı ve bağlantı rotası etkiler.","wifi-speed-test":"Bu ölçüm mevcut WiFi bağlantınız üzerinden internet performansını kontrol eder. Kablosuz, modem ve sağlayıcı sınırlarını birbirinden ayıramaz.","ping-test":"Bu sayfa, sunucu işlemleri dahil tarayıcı isteklerinin süresini ölçer. ICMP ping değildir ve oyun sunucusuna olan pingden farklı olabilir."},
 ar: {"internet-speed-test":"ينقل الاختبار البيانات إلى خادم متاح لتقدير التنزيل والرفع وزمن الاستجابة. تتأثر النتائج بالجهاز والشبكة المحلية ومزود الخدمة ومسار الاتصال.","wifi-speed-test":"يقيس هذا الاختبار أداء الإنترنت عبر شبكة WiFi الحالية. ولا يمكنه فصل قيود الاتصال اللاسلكي عن قيود الموجّه أو مزود الخدمة.","ping-test":"تقيس هذه الصفحة زمن طلبات المتصفح، بما في ذلك معالجة الخادم. هذا ليس Ping عبر ICMP وقد يختلف عن زمن الاستجابة إلى لعبة."},
 ja: {"internet-speed-test":"利用可能なサーバーとのデータ転送から、ダウンロード、アップロード、応答時間を測定します。端末、宅内ネットワーク、プロバイダー、経路によって結果は変わります。","wifi-speed-test":"現在接続中のWiFi経由でインターネットの速度を測定します。無線、ルーター、プロバイダーそれぞれの制限を分けて測ることはできません。","ping-test":"ブラウザーとサーバーの処理を含むリクエスト時間を測定します。ICMP Pingではないため、ゲームのPingとは異なる場合があります。"},
 zh: {"internet-speed-test":"测试会与可用服务器传输数据，以估算下载、上传速度和响应时间。设备、本地网络、运营商及网络路径都会影响结果。","wifi-speed-test":"此测试通过当前 WiFi 连接测量互联网表现，无法单独区分无线信号、路由器或运营商造成的限制。","ping-test":"此页面测量浏览器请求时间，其中包含浏览器和服务器处理时间。这不是 ICMP Ping，结果可能与游戏延迟不同。"},
 ru: {"internet-speed-test":"Тест передаёт данные доступному серверу и оценивает скорость загрузки и отдачи, а также время отклика. На результат влияют устройство, локальная сеть, провайдер и маршрут.","wifi-speed-test":"Тест измеряет интернет через текущую сеть WiFi. Он не позволяет отдельно определить ограничения WiFi, роутера и провайдера.","ping-test":"Страница измеряет время браузерных запросов с учётом обработки браузером и сервером. Это не ICMP ping, поэтому результат может отличаться от пинга в игре."},
 ko: {"internet-speed-test":"사용 가능한 서버와 데이터를 주고받아 다운로드, 업로드 및 응답 시간을 측정합니다. 기기, 로컬 네트워크, 통신사와 경로에 따라 결과가 달라집니다.","wifi-speed-test":"현재 WiFi 연결을 통해 인터넷 성능을 측정합니다. 무선 신호, 공유기, 통신사의 제한을 각각 구분할 수는 없습니다.","ping-test":"브라우저와 서버 처리 시간을 포함한 요청 응답 시간을 측정합니다. ICMP 핑이 아니므로 게임 서버의 핑과 다를 수 있습니다."},
 fi:{"internet-speed-test":"Testi siirtää dataa käytettävissä olevaan mittauspalvelimeen ja arvioi lataus- ja lähetysnopeutta sekä vasteaikaa. Tulokseen vaikuttavat laite, paikallinen verkko ja internetreitti.","wifi-speed-test":"Mittaus arvioi internetin toimintaa nykyisen WiFi-yhteyden kautta. Se ei yksin erota WLAN-verkon, reitittimen ja operaattorin vaikutuksia.","ping-test":"Sivu mittaa selainpyyntöjen keston, mukaan lukien palvelimen käsittelyaika. Se ei ole ICMP-ping, ja tulos voi erota pelipalvelimen viiveestä."},
};
function isValidIPv6(value:string) {
 const address=value.trim();
 if(!address||!/[a-fA-F0-9:]/.test(address)||/[^a-fA-F0-9:.]/.test(address)||address.includes(":::"))return false;
 const halves=address.split("::");
 if(halves.length>2)return false;
 const groups=address.includes("::")?[...halves[0].split(":"),...halves[1].split(":")].filter(Boolean):address.split(":");
 let ipv4Tail=false;
 if(groups.some((group,index)=>group.includes(".")&&index!==groups.length-1))return false;
 if(groups.at(-1)?.includes(".")){
  const octets=groups.at(-1)!.split(".");
  if(octets.length!==4||octets.some(part=>!/^\d{1,3}$/.test(part)||Number(part)>255))return false;
  ipv4Tail=true;
 }
 const hexGroups=ipv4Tail?groups.slice(0,-1):groups;
 if(hexGroups.some(group=>!/^\w{1,4}$/.test(group)||!/^[a-fA-F0-9]+$/.test(group)))return false;
 const groupCount=hexGroups.length+(ipv4Tail?2:0);
 return address.includes("::")?groupCount<8:groupCount===8;
}
function Tool({slug,seoLocale}:{slug:string;seoLocale?:keyof typeof seoLocales}) {
 const item=tools.find(t=>t[0]===slug)!; const [a,setA]=useState(""); const [b,setB]=useState("100"); const [result,setResult]=useState(""); const [copied,setCopied]=useState(false);
 const localCode=seoLocale??"en"; const localizedSeo=localizedTools.includes(slug)?seoLocales[localCode][translationKey(slug)]:undefined; const copy=translations[localCode]??translations.en;
 const controls=localizedControls[seoLocale??"en"]??localizedControls.en;
 const localizedExplanation=localizedExplanations[seoLocale??"en"]?.[slug]??explanations[slug]??"This tool uses browser-accessible information or a public lookup service. Results may vary due to routing, caching and browser restrictions.";
 const visibleTitle=localizedSeo?.[0].replace(/\s*\|\s*Godafe\s*$/i,"")??item[1];
 const intro=localizedSeo?.[1]??item[2];
 const test=useTest(s=>s); const speedTool=slug.includes("speed-test")||["broadband-speed-test","network-quality-test","internet-connection-test","isp-speed-test","adsl-speed-test","mobile-internet-speed-test"].includes(slug);
 const singleNumberTools=["mbps-to-mbs","internet-speed-requirements","streaming-speed-calculator","gaming-speed-calculator"];
 const twoNumberTools=["download-time-calculator","upload-time-calculator","gb-download-time-calculator","bandwidth-calculator","data-transfer-calculator"];
 const calculator=singleNumberTools.includes(slug)?Number.isFinite(+a)&&+a>0:twoNumberTools.includes(slug)?Number.isFinite(+a)&&+a>0&&Number.isFinite(+b)&&+b>0:true;
 const addressInput=["ipv4-checker","ipv6-checker","ip-address-lookup","ip-location","ip-ping-test"].includes(slug);
 const dnsInput=slug.includes("dns");
 const showFirstInput=addressInput||dnsInput||singleNumberTools.includes(slug)||twoNumberTools.includes(slug);
 const needsAddress=["ipv4-checker","ipv6-checker","ip-ping-test"].includes(slug);
 const canRun=calculator&&(!needsAddress&&!dnsInput||Boolean(a.trim()));
 const run=async()=>{setResult(copy.check); try { if(slug.includes("ipv4")||slug.includes("ipv6")){ const v=a; const ok=slug.includes("ipv4")?/^(\d{1,3}\.){3}\d{1,3}$/.test(v)&&v.split(".").every(n=>+n<=255):isValidIPv6(v);setResult(ok?"Valid address format":"Address format is not valid"); }
 else if(slug.includes("dns")){const domain=a.trim().replace(/^https?:\/\//,"").split("/")[0];const r=await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`);const d=await r.json();setResult((d.Answer||[]).map((x:any)=>x.data).join(", ")||"No A records found");}
 else if(["what-is-my-ip","ip-address-lookup","ip-location","my-isp"].includes(slug)){const address=/^[0-9a-fA-F:.]+$/.test(a)&&a.includes(".")||a.includes(":")?`/${encodeURIComponent(a)}/`:"/";const r=await fetch(`https://ipapi.co${address}json/`);const d=await r.json();setResult([d.ip,d.city,d.region,d.country_name,d.org].filter(Boolean).join(" · ")||d.reason||"No public IP details returned");}
 else if(slug==="ip-ping-test"){setResult("Browsers cannot send ICMP ping to an IP address. Use your device’s ping command for a true IP ping; this page does not claim to measure it.")}
 else if(slug.includes("ping")||slug.includes("latency")||slug.includes("jitter")||slug.includes("packet-loss")){let samples:number[]=[];let failed=0;for(let i=0;i<10;i++){let s=performance.now();try{const r=await fetch(`/robots.txt?probe=${Date.now()}-${i}`,{cache:"no-store"});if(!r.ok)failed++;else samples.push(performance.now()-s)}catch{failed++}} const avg=samples.reduce((x,y)=>x+y,0)/(samples.length||1);const jitter=samples.length>1?samples.slice(1).reduce((x,y,i)=>x+Math.abs(y-samples[i]),0)/(samples.length-1):0;setResult(slug.includes("jitter")?`Mean request-to-request variation: ${jitter.toFixed(1)} ms`:slug.includes("packet-loss")?`Browser request failures: ${failed}/10 (not ICMP packet-loss measurement)`:samples.length?`${copy.response}: ${avg.toFixed(1)} ms`:copy.failed);}
 else if(["download-time-calculator","upload-time-calculator","gb-download-time-calculator"].includes(slug)){const bytes=slug==="gb-download-time-calculator"?+a*1e9:+a*1e6;const sec=bytes*8/(+b*1e6);setResult(`Estimated time: ${Math.floor(sec/3600)}h ${Math.floor(sec%3600/60)}m ${Math.round(sec%60)}s`)}
 else if(["mbps-to-mbs","data-transfer-calculator","bandwidth-calculator","internet-speed-requirements","streaming-speed-calculator","gaming-speed-calculator"].includes(slug)){if(slug==="mbps-to-mbs"){setResult(`${(+a/8).toFixed(2)} MB/s (megabytes per second)`)}else if(slug==="data-transfer-calculator"){const sec=+a*8/(+b);setResult(`Estimated transfer time: ${Math.floor(sec/3600)}h ${Math.floor(sec%3600/60)}m ${Math.round(sec%60)}s`)}else if(slug==="bandwidth-calculator"){setResult(`Required throughput: ${(Number(a)*8/Number(b)).toFixed(2)} Mbps`)}else{const n=slug==="internet-speed-requirements"?Math.max(25,+a*5):slug==="streaming-speed-calculator"?+a*25:+a*5;setResult(`Estimated household requirement: ${n.toFixed(1)} Mbps`);}}
 else if(slug==="wifi-signal-strength"){const info=(navigator as Navigator&{connection?:{type?:string;effectiveType?:string;downlink?:number;rtt?:number}}).connection;setResult(info?`Browser-reported link: ${info.type??info.effectiveType??"unknown"}${info.downlink?` · estimated downlink ${info.downlink} Mbps`:""}${info.rtt?` · estimated RTT ${info.rtt} ms`:""}. Signal bars/RSSI are not exposed.`:"This browser does not expose WiFi signal level. Check your device’s WiFi icon or system network settings.")}
 else if(slug==="wifi-channel-guide"){setResult("Open your router’s WiFi settings and use its channel scan or an authorized local analyzer. For 2.4 GHz, channels 1, 6 and 11 are the usual non-overlapping choices; 5/6 GHz channel options depend on region and router.")}
 else if(slug==="wifi-speed-guide"){setResult("Compare tests beside the router and in the room you use. If Ethernet is faster, investigate WiFi distance, interference, band selection and router placement.")}
 else if(slug==="wifi-troubleshooter"||slug==="internet-speed-troubleshooter"){setResult("Try in order: restart router, check cables, pause downloads, test near router, compare Ethernet, then repeat speed test at another time. If wired results remain below your plan, contact your provider with test times and results.")}
 else if(slug==="traceroute"){setResult("Browsers cannot send traceroute probes. On Windows run `tracert example.com`; on macOS/Linux run `traceroute example.com`. Only trace systems you are authorized to diagnose.")}
 else if(slug==="port-checker"){setResult("This browser cannot open arbitrary TCP connections to remote hosts. Check a service you own from a trusted server or use your operating system’s network tools.")}
 else {setResult("This check depends on browser or server capabilities. See the notes below.")}}
 catch{setResult(copy.failed)}};
 return <><h1 className="wide text-4xl">{visibleTitle}</h1><p className="mt-4 max-w-2xl text-mute">{intro}</p><section className="glass mt-8 max-w-2xl rounded-card p-6">{speedTool?<><p className="text-mute">{localizedExplanation}</p><button onClick={()=>void startTest()} disabled={isRunning(test.phase)} className="key mt-5 min-h-12 rounded-xl px-6">{isRunning(test.phase)?`${copy.check} ${Math.round(test.progress*100)}%`:test.phase==="complete"?controls.again:controls.start}</button><div className="mt-5 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">{[[controls.download,test.result?.download,"Mbps"],[controls.upload,test.result?.upload,"Mbps"],[controls.ping,test.result?.ping,"ms"],[controls.jitter,test.result?.jitter,"ms"]].map(([l,v,u])=><div className="rounded-xl bg-ink p-3" key={String(l)}><div className="text-xs text-mute">{l}</div><strong className="mt-1 block text-xl">{v==null?"—":Number(v).toFixed(1)}</strong><small className="text-mute">{u}</small></div>)}</div>{test.phase==="complete"&&test.result&&<button className="mt-4 rounded-lg border border-line px-4 py-2 text-sm" onClick={()=>{void navigator.clipboard?.writeText(`Godafe: ${controls.download} ${test.result!.download.toFixed(1)} Mbps, ${controls.upload} ${test.result!.upload?.toFixed(1)??"—"} Mbps, ${controls.ping} ${test.result!.ping.toFixed(1)} ms`);setCopied(true)}}>{copied?copy.copied:copy.copy}</button>}{test.error&&<p role="alert" className="mt-3 text-warn">{copy.failed}</p>}</>:<><div className="flex flex-wrap gap-3">{showFirstInput&&<><input aria-label={dnsInput?"Domain name":addressInput?"Address or IP":singleNumberTools.includes(slug)?"Amount":"File size in MB"} placeholder={dnsInput?"example.com":addressInput?"IP address":"Enter a positive number"} value={a} onChange={e=>setA(e.target.value)} className="h-12 min-w-48 flex-1 rounded-lg border border-line bg-ink px-3"/>{twoNumberTools.includes(slug)&&<input aria-label={slug==="bandwidth-calculator"?"Transfer time in seconds":"Speed in Mbps"} placeholder={slug==="bandwidth-calculator"?"Transfer seconds":"Speed in Mbps"} value={b} onChange={e=>setB(e.target.value)} className="h-12 w-32 rounded-lg border border-line bg-ink px-3"/>}</>}<button onClick={run} disabled={!canRun} className="key min-h-12 rounded-lg px-5 disabled:opacity-50">{controls.run}</button></div><p aria-live="polite" className="mt-4 text-cyan">{result}</p></>}<p className="mt-3 text-sm text-mute">{localizedTools.includes(slug)?copy.limits:"Browser measurements are estimates and depend on your device, route and connection. This page does not save entered values."}</p></section>{!localizedTools.includes(slug)&&<><h2 className="wide mt-10 text-2xl">{controls.how}</h2><p className="mt-3 max-w-2xl text-mute">{localizedExplanation}</p><div className="mt-8 flex flex-wrap gap-4">{tools.filter(t=>t[0]!==slug).slice(0,6).map(t=><a className="text-cyan underline" href={t[0]==="internet-speed-test"?"/products/test":`/${t[0]}/`} key={t[0]}>{t[1]}</a>)}</div></>}</>;
}
const guides=["What Is a Good Internet Speed?","How to Check Your Internet Speed","Why Is My WiFi So Slow?","How to Improve Internet Speed","What Is Download Speed?","What Is Upload Speed?","What Is Ping and Why Does It Matter?","How Much Internet Speed Do I Need?","Best Internet Speed for Gaming","WiFi vs Ethernet Speed","Why Does Internet Speed Fluctuate?","How Does a Speed Test Work?"];
const guideSlugs=["good-internet-speed","check-internet-speed","why-wifi-slow","improve-internet-speed","download-speed-explained","upload-speed-explained","ping-explained","internet-speed-needed","gaming-internet-speed","wifi-vs-ethernet","internet-speed-fluctuates","how-speed-tests-work"];
function ToolGuide({ slug }: { slug: string }) {
 const item=tools.find((tool)=>tool[0]===slug);
 if(!item)return null;
 const name=item[1], description=item[2];
 const explanation=explanations[slug]??description;
 const calculator=slug.includes("calculator")||slug.includes("converter");
 const faq=[
  {q:`How does the ${name.toLowerCase()} work?`,a:explanation},
  {q:`What should I check before using the ${name.toLowerCase()} result?`,a:calculator?"Check the units and values you entered. This estimate uses those inputs and does not include every real-world overhead or changing condition.":"Check the measurement method and endpoint described above. Browser, device, local network, server and route conditions can affect results; repeat under similar conditions before drawing a conclusion."},
  {q:calculator?`Is the ${name.toLowerCase()} result an exact real-world prediction?`:`Does the ${name.toLowerCase()} guarantee my internet provider’s speed?`,a:calculator?"No. It calculates from your entered values and unit assumptions. Real transfers may take longer because of overhead, server limits or changing throughput.":"No. A browser result is a snapshot of one device and route at one time. It does not certify an internet plan or predict the performance of every website, game or service."},
 ];
 const schema=JSON.stringify({"@context":"https://schema.org","@type":"FAQPage",mainEntity:faq.map(({q,a})=>({"@type":"Question",name:q,acceptedAnswer:{"@type":"Answer",text:a}}))}).replace(/</g,"\\u003c");
 return <section className="mt-12 max-w-3xl" aria-labelledby="tool-guide-title"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:schema}}/><h2 id="tool-guide-title" className="wide text-2xl">How the {name.toLowerCase()} works</h2><p className="mt-3 text-mute">{description}</p><h3 className="wide mt-7 text-xl">How to use this tool</h3><ol className="mt-3 list-decimal space-y-2 pl-5 text-mute"><li>Read the note on the measurement or calculation method.</li><li>Enter the requested value or start the check using the on-page control.</li><li>Review the result with its units and repeat if changing network conditions could affect it.</li></ol><p className="mt-4 text-mute">{explanation}</p><h3 className="wide mt-8 text-xl">Frequently asked questions</h3><div className="mt-3 divide-y divide-line border-y border-line">{faq.map(({q,a})=><details key={q} className="py-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-mute">{a}</p></details>)}</div></section>;
}
export function ToolPage({slug,seoLocale,canonicalPath}:{slug:string;seoLocale?:keyof typeof seoLocales;canonicalPath?:string}) {
 const [q,setQ]=useState("");
 const item=tools.find(t=>t[0]===slug);
 const guideIndex=guideSlugs.indexOf(slug.replace(/^guide-/,""));
 const language=seoLocale??"en";
 useEffect(()=>{
  const localized=localizedTools.includes(slug)?seoLocales[language][translationKey(slug)]:undefined;
  const legal=legalPages[slug as keyof typeof legalPages];
  const article=guideIndex>=0?editorial[guideSlugs[guideIndex]]:undefined;
  const title=localized?.[0]??(guideIndex>=0?`${guides[guideIndex]} | Godafe`:item?`${item[1]} | Godafe`:legal?`${legal.title} | Godafe`:slug==="guides"?"Internet Speed and Network Guides | Godafe":"All Internet and Network Tools | Godafe");
  const description=localized?.[1]??article?.summary??item?.[2]??legal?.description??"Explore internet speed tests, WiFi tools and practical network guides from Godafe.";
  const url=siteOrigin+(canonicalPath??(localizedTools.includes(slug)?toolPath(slug,language):`/${slug}/`));
  document.title=title;
  document.documentElement.lang=language;
  document.documentElement.dir=language==="ar"?"rtl":"ltr";
  const setMeta=(key:"name"|"property",name:string,value:string)=>{let tag=document.querySelector<HTMLMetaElement>(`meta[${key}="${name}"]`);if(!tag){tag=document.createElement("meta");tag.setAttribute(key,name);document.head.append(tag)}tag.content=value;};
  setMeta("name","description",description);
  setMeta("property","og:type",article?"article":"website");setMeta("property","og:url",url);setMeta("property","og:title",title);setMeta("property","og:description",description);setMeta("property","og:image",siteOrigin+"/og-image.png");
  setMeta("name","twitter:title",title);setMeta("name","twitter:description",description);
  let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.append(canonical);}canonical.href=url;
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(x=>x.remove());
  if(localizedTools.includes(slug)){
   const variants=[...languageEntries(slug),{code:"x-default",name:"",href:toolPath(slug,"en")}];
   variants.forEach(({code,href})=>{const link=document.createElement("link");link.rel="alternate";link.hreflang=code;link.href=siteOrigin+href;document.head.append(link);});
  }
 },[slug,language,canonicalPath,guideIndex,item]);
 return <><Header/><main id="main" className="shell py-14" dir={seoLocale==="ar"?"rtl":undefined}>{!seoLocale&&<p className="mb-6 text-sm text-mute"><a href="/" className="underline">Home</a> / <a href="/tools/" className="underline">Tools</a>{item&&<> / {item[1]}</>}</p>}{slug==="tools"?<><h1 className="wide text-4xl">All Internet and Network Tools</h1><input className="mt-6 h-12 w-full max-w-xl rounded-lg border border-line bg-ink px-3" placeholder="Search tools" value={q} onChange={e=>setQ(e.target.value)}/>{categories.map(([title,list])=><section key={title} className="mt-10"><h2 className="wide text-2xl">{title}</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.filter(t=>t[1].toLowerCase().includes(q.toLowerCase())).map(t=><a href={`/${t[0]}/`} className="glass rounded-card p-5" key={t[0]}><h3 className="wide text-lg">{t[1]}</h3><p className="mt-2 text-sm text-mute">{t[2]}</p></a>)}</div></section>)}</>:slug==="guides"?<><h1 className="wide text-4xl">Internet Speed Guides</h1><p className="mt-4 text-mute">Clear explanations to help you understand and improve your connection.</p><nav className="mt-6 flex flex-wrap gap-3" aria-label="Guides in other languages">{Object.keys(guideGroups).map(code=><a key={code} href={internationalGuidePath(code)} lang={code} className="rounded-lg border border-line px-4 py-2 text-cyan hover:border-cyan">{seoLocales[code as keyof typeof seoLocales].name}</a>)}</nav><div className="mt-8 grid gap-4 sm:grid-cols-2">{guides.map((g,i)=><article className="glass rounded-card p-5" key={g}><a href={`/guide-${guideSlugs[i]}/`} className="wide text-xl text-cyan underline">{g}</a><p className="mt-3 text-mute">{editorial[guideSlugs[i]].summary}</p><a href="/products/test" className="mt-4 inline-block text-cyan underline">Run an internet speed test</a></article>)}</div></>:guideIndex>=0?<EditorialArticle index={guideIndex}/>:legalPages[slug as keyof typeof legalPages]?<><h1 className="wide text-4xl">{legalPages[slug as keyof typeof legalPages].title}</h1>{legalPages[slug as keyof typeof legalPages].sections.map((section)=><section key={section.heading} className="mt-8 max-w-3xl"><h2 className="wide text-2xl">{section.heading}</h2><p className="mt-3 text-mute">{section.body}</p></section>)}</>:<><Tool slug={slug} seoLocale={seoLocale}/>{localizedTools.includes(slug)?<><LocalContent slug={slug} locale={seoLocale??"en"}/><GuideLinks locale={seoLocale??"en"}/></>:<ToolGuide slug={slug}/>}</>}{!seoLocale&&<nav className="mt-14 border-t border-line pt-6" aria-label="Site information"><div className="flex flex-wrap gap-x-6 gap-y-3">{[["About","about"],["Contact","contact"],["Privacy","privacy"],["Terms","terms"],["Cookies","cookies"],["Advertising","advertising-disclosure"],["Methodology","methodology"],["Guides","guides"],["All tools","tools"]].map(([label,path])=><a key={path} className="text-mute underline hover:text-text" href={`/${path}/`}>{label}</a>)}</div></nav>}</main><Footer/></> }












