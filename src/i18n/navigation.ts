import { getPathname } from "@/routeContext";
import { seoLocales } from "./seo";
import guideContent from "@/content/international-guides.json";
export const hasLocalGuides = (code:string) => Object.prototype.hasOwnProperty.call(guideContent,code);

export type SiteLanguage = keyof typeof seoLocales;
type Labels = readonly [string,string,string,string,string,string,string,string,string,string,string,string,string,string,string,string,string,string,string,string,string];
// Main navigation, language picker, diagnostic links and English-only destination labels.
const labels: Record<SiteLanguage, Labels> = {
 en:["Language","Navigation","Skip to content","Home","Speed test","WiFi test","Ping test","Network tools","File tools","Guides","Open menu","Close menu","Free online speed tests and network diagnostics.","About","Contact","Privacy","Terms","Cookies","Advertising","English only","Choose your language"],
 fr:["Langue","Navigation","Aller au contenu","Accueil","Test de débit","Test WiFi","Test Ping","Outils réseau","Outils fichiers","Guides","Ouvrir le menu","Fermer le menu","Tests de débit gratuits et diagnostics réseau en ligne.","À propos","Contact","Confidentialité","Conditions","Cookies","Publicité","en anglais","Choisir votre langue"],
 de:["Sprache","Navigation","Zum Inhalt springen","Startseite","Speedtest","WLAN-Test","Ping-Test","Netzwerktools","Dateitools","Ratgeber","Menü öffnen","Menü schließen","Kostenlose Online-Speedtests und Netzwerkdiagnosen.","Über uns","Kontakt","Datenschutz","Nutzungsbedingungen","Cookies","Werbung","auf Englisch","Sprache auswählen"],
 es:["Idioma","Navegación","Ir al contenido","Inicio","Test de velocidad","Test WiFi","Test de ping","Herramientas de red","Herramientas de archivos","Guías","Abrir menú","Cerrar menú","Pruebas de velocidad y diagnóstico de red gratuitos en línea.","Acerca de","Contacto","Privacidad","Términos","Cookies","Publicidad","en inglés","Elige tu idioma"],
 pt:["Idioma","Navegação","Ir para o conteúdo","Início","Teste de velocidade","Teste de WiFi","Teste de ping","Ferramentas de rede","Ferramentas de arquivos","Guias","Abrir menu","Fechar menu","Testes de velocidade e diagnósticos de rede gratuitos.","Sobre","Contato","Privacidade","Termos","Cookies","Publicidade","em inglês","Escolha seu idioma"],
 nl:["Taal","Navigatie","Naar inhoud","Home","Speedtest","Wifitest","Pingtest","Netwerktools","Bestandstools","Gidsen","Menu openen","Menu sluiten","Gratis online snelheidstests en netwerkdiagnose.","Over ons","Contact","Privacy","Voorwaarden","Cookies","Advertenties","in het Engels","Kies je taal"],
 it:["Lingua","Navigazione","Vai al contenuto","Home","Test di velocità","Test WiFi","Test ping","Strumenti di rete","Strumenti per file","Guide","Apri menu","Chiudi menu","Test di velocità e diagnostica di rete gratuiti online.","Chi siamo","Contatti","Privacy","Termini","Cookie","Pubblicità","in inglese","Scegli la lingua"],
 hi:["भाषा","नेविगेशन","मुख्य सामग्री पर जाएँ","मुखपृष्ठ","गति परीक्षण","वाई-फ़ाई परीक्षण","पिंग परीक्षण","नेटवर्क टूल","फ़ाइल टूल","गाइड","मेन्यू खोलें","मेन्यू बंद करें","मुफ़्त ऑनलाइन गति परीक्षण और नेटवर्क जाँच।","हमारे बारे में","संपर्क","गोपनीयता","शर्तें","कुकीज़","विज्ञापन","अंग्रेज़ी में","अपनी भाषा चुनें"],
 id:["Bahasa","Navigasi","Lewati ke konten","Beranda","Tes kecepatan","Tes WiFi","Tes ping","Alat jaringan","Alat berkas","Panduan","Buka menu","Tutup menu","Tes kecepatan dan diagnostik jaringan online gratis.","Tentang","Kontak","Privasi","Ketentuan","Cookie","Iklan","dalam bahasa Inggris","Pilih bahasa"],
 tr:["Dil","Gezinme","İçeriğe geç","Ana sayfa","Hız testi","WiFi testi","Ping testi","Ağ araçları","Dosya araçları","Rehberler","Menüyü aç","Menüyü kapat","Ücretsiz çevrimiçi hız testleri ve ağ tanılama.","Hakkımızda","İletişim","Gizlilik","Koşullar","Çerezler","Reklam","İngilizce","Dilinizi seçin"],
 ar:["اللغة","التنقل","انتقل إلى المحتوى","الرئيسية","اختبار السرعة","اختبار WiFi","اختبار الاتصال","أدوات الشبكة","أدوات الملفات","الأدلة","افتح القائمة","أغلق القائمة","اختبارات سرعة الإنترنت وتشخيص الشبكة مجانًا.","من نحن","اتصل بنا","الخصوصية","الشروط","ملفات تعريف الارتباط","الإعلانات","بالإنجليزية","اختر لغتك"],
 ja:["言語","ナビゲーション","本文へ移動","ホーム","速度テスト","WiFiテスト","Pingテスト","ネットワークツール","ファイルツール","ガイド","メニューを開く","メニューを閉じる","無料のインターネット速度測定とネットワーク診断。","運営情報","お問い合わせ","プライバシー","利用規約","Cookie","広告","英語","言語を選択"],
 zh:["语言","导航","跳至内容","首页","网速测试","WiFi 测试","Ping 测试","网络工具","文件工具","指南","打开菜单","关闭菜单","免费的在线网速测试和网络诊断。","关于我们","联系","隐私","条款","Cookie","广告","英文","选择语言"],
 ru:["Язык","Навигация","Перейти к содержанию","Главная","Тест скорости","Тест WiFi","Тест ping","Сетевые инструменты","Инструменты для файлов","Руководства","Открыть меню","Закрыть меню","Бесплатные онлайн-тесты скорости и диагностика сети.","О нас","Контакты","Конфиденциальность","Условия","Файлы cookie","Реклама","на английском","Выберите язык"],
 ko:["언어","탐색","본문으로 이동","홈","속도 테스트","WiFi 테스트","핑 테스트","네트워크 도구","파일 도구","가이드","메뉴 열기","메뉴 닫기","무료 온라인 인터넷 속도 테스트 및 네트워크 진단.","소개","문의","개인정보 보호","이용약관","쿠키","광고","영어","언어 선택"],
 fi:["Kieli","Navigointi","Siirry sisältöön","Etusivu","Nopeustesti","WiFi-testi","Ping-testi","Verkkotyökalut","Tiedostotyökalut","Oppaat","Avaa valikko","Sulje valikko","Maksuttomat nopeustestit ja verkkodiagnostiikka verkossa.","Tietoa","Yhteystiedot","Tietosuoja","Käyttöehdot","Evästeet","Mainonta","englanniksi","Valitse kieli"],
};

export function pathLanguage(): SiteLanguage | null {
 const path = getPathname();
 const match = path.match(/^\/([a-z]{2})\/(?:internet-speed-test|wifi-speed-test|ping-test|download-speed-test|upload-speed-test|broadband-speed-test|mobile-internet-speed-test|network-speed-test|ip-ping-test|traceroute|port-checker|wifi-signal-strength|wifi-channel-guide|wifi-speed-guide|network-quality-test|internet-connection-test|isp-speed-test|adsl-speed-test|internet-speed-troubleshooter|dns-lookup|dns-propagation-checker|what-is-my-ip|ip-address-lookup|ipv4-checker|ipv6-checker|ip-location|my-isp|latency-test|jitter-test|packet-loss-test|wifi-troubleshooter|download-time-calculator|upload-time-calculator|mbps-to-mbs|bandwidth-calculator|data-transfer-calculator|gb-download-time-calculator|internet-speed-requirements|streaming-speed-calculator|gaming-speed-calculator|file-tools(?:\/[a-z0-9-]+)?|guides(?:\/[a-z0-9-]+)?)\/?$/);
 return match && match[1] in seoLocales ? match[1] as SiteLanguage : null;
}
export function getNavigation(language: SiteLanguage) {
 const [languageLabel,label,skip,home,test,wifi,ping,tools,fileTools,guide,openMenu,closeMenu,footerNote,about,contact,privacy,terms,cookies,advertising,englishOnly,choose] = labels[language];
 const english = (s:string) => language === "en" ? s : `${s} (${englishOnly})`;
 return {language:languageLabel,label,skip,home,test,wifi,ping,tools:english(tools),fileTools,guide:hasLocalGuides(language)?guide:english(guide),openMenu,closeMenu,footerNote,about:english(about),contact:english(contact),privacy:english(privacy),terms:english(terms),cookies:english(cookies),advertising:english(advertising),choose};
}

