# PDF compression keyword research — 26 December 2026

Source: Semrush Keyword Magic Tool via the user's authorized NoxTools session.
Monthly search volume and KD are third-party estimates, not measured Godafe traffic.
No competitor-branded terms are targeted. Multiple query variants can overlap.

| Market | Search phrase | Volume | KD % | Intended destination |
|---|---|---:|---:|---|
| India | pdf size compressor | 60,500 | 10 | /file-tools/pdf-compressor/ |
| India | pdf compressor to 150kb | 8,100 | 18 | same tool, 150 KB preset |
| India | pdf compressor to 200kb | 90,500 | 34 | same tool, 200 KB preset |
| India | pdf compressor to 100kb | 49,500 | 41 | same tool, 100 KB preset |
| India | pdf compressor to 500kb | 33,100 | 33 | same tool, 500 KB preset |
| India | pdf compressor less than 1mb | 1,300 | 3 | same tool, 1 MB preset |
| Spain | comprimir pdf | 165,000 | 75 | /es/file-tools/pdf-compressor/ |
| Spain | comprimir un pdf | 1,600 | 17 | same tool |
| Spain | comprimir documento pdf | 880 | 18 | same tool |
| Mexico | comprimir pdf | 301,000 | 75 | /es/file-tools/pdf-compressor/ |
| Mexico | comprimir archivo pdf | 3,600 | 27 | same tool |
| Brazil | comprimir pdf | 450,000 | 41 | /pt/file-tools/pdf-compressor/ |
| Brazil | comprimir arquivo pdf | 22,200 | 36 | same tool |
| Brazil | comprimir pdf online | 4,400 | 39 | same tool |

Decision: enhance the one existing canonical route in all 16 languages instead of creating near-identical target-size pages. Users can choose a preset or enter a custom byte target; results are measured and the UI explicitly reports a missed target. Localized guides describe trade-offs and what to do when a size limit cannot be met. Portuguese copy emphasizes the language used in Brazil and Spanish uses wording applicable to Spain and Mexico. Search metrics for the other supported languages were not checked in this round. Next research clusters: PDF merge and split, HEIC/JFIF/WebP conversion, calculators.

## PDF page tools and image conversion — further research

Semrush Keyword Overview bulk analysis, US database, 26 Dec 2026. Estimated monthly searches and keyword difficulty (not expected site traffic or a guarantee).

| Keyword | Volume | KD |
|---|---:|---:|
| heic to jpg | 201000 | 61 |
| webp to png | 201000 | 59 |
| merge pdf | 135000 | 67 |
| combine pdf | 110000 | 75 |
| pdf merger | 90500 | 52 |
| webp to jpg | 90500 | 53 |
| heic to png | 40500 | 37 |
| split pdf | 33100 | 43 |
| pdf splitter | 27100 | 46 |
| jfif to jpg | 12100 | 32 |
| jpg to webp | 6600 | 67 |
| extract pages from pdf | 3600 | 51 |

Preserve existing /file-tools/pdf-merger/ and /file-tools/pdf-splitter/ in all 16 language versions. Target distinct intent on these pages; use natural equivalent terms rather than duplicate near-identical pages. The country selector was inconsistent in some later non-English bulk reports, so those figures are deliberately omitted; localized copy uses natural terminology without claiming verified regional volume. Image-conversion terms are research for the next implementation.

## Image conversion implementation

Seven existing routes now have format-specific local converters and localized titles, descriptions, instructions, result labels and limitations in all 16 languages. They support multi-file selection except the single JPG-to-WebP page; JPG-to-WebP bulk remains the distinct batch-intent destination. JFIF-to-JPG defaults to retaining validated original JPEG bytes, with optional re-encoding. Each converted image has real dimensions and size, individual download, and ZIP for multiple successful results. JPG output uses a white background; PNG keeps alpha when present. Re-encoded images can lose metadata, and only one still image is exported per input. Related links connect formats in the same locale. No new SEO slugs, traffic promises, keyword stuffing, or fabricated regional search volumes.

Validation uses generated JPEG, PNG and WebP fixtures with actual codecs, confirms byte-preserving JFIF, ZIP filename collisions, invalid signatures, limits and 112 localized pages. HEIC requires a browser test because the browser decoder is not exercised in Node.

## Calculator research and implementation

Semrush Keyword Overview bulk research, verified US, India and Saudi Arabia databases (country label and URL confirmed), 26 Dec 2026. Selected monthly search estimates; keyword difficulty where available.

| Market | Keyword | Volume | KD |
|---|---|---:|---:|
| US | age calculator | 1220000 | 78 |
| US | age calculator by date of birth | 40500 | 73 |
| US | zakat calculator | 8100 | 32 |
| US | salary tax calculator | 2900 | 68 |
| US | tasbih counter | 1900 | 13 |
| US | persian date converter | 210 | 12 |
| US | hijri date converter | 170 | 34 |
| US | gregorian to hijri | 140 | 2 |
| India | age calculator | 3350000 | 73 |
| India | date of birth calculator | 90500 | 50 |
| India | tasbeeh counter | 22200 | 30 |
| India | zakat calculator | 12100 | 38 |
| India | salary tax calculator | 5400 | 66 |
| India | उम्र कैलकुलेटर | 1600 | 31 |
| India | age calculator in hindi | 1000 | 34 |
| Saudi Arabia | حساب العمر | 550000 | 42 |
| Saudi Arabia | تحويل التاريخ | 450000 | 23 |
| Saudi Arabia | حاسبة العمر | 135000 | 41 |
| Saudi Arabia | تحويل من هجري الى ميلادي | 90500 | 30 |
| Saudi Arabia | حساب العمر بالهجري | 90500 | 36 |
| Saudi Arabia | حساب العمر بالميلادي | 40500 | 14 |
| Saudi Arabia | تحويل التاريخ الهجري | 18100 | 30 |
| Saudi Arabia | تحويل من ميلادي الى هجري | 9900 | 22 |
| Saudi Arabia | حاسبة الزكاة | 8100 | 16 |
| Saudi Arabia | حساب الزكاة | 6600 | 15 |
| Saudi Arabia | المسبحة الالكترونية | 2400 | 28 |

Separate future opportunities: percentage calculator (US 3,350,000 / KD64; India 823,000 / KD57), days between dates (US 74,000 / KD67). Do not target percentage or date-difference calculator intent on unrelated tools. Do not target current country-specific tax law or take-home pay without a maintained jurisdiction-specific engine and official source verification.

Implementation: five existing slugs, all 16 locales, 80 localized pages. Age/date tools support Gregorian, Umm al-Qura and tabular Hijri, and Persian calendars; reverse lookup uses the browser's Intl calendar engine and UTC day arithmetic for 1900–2100 Gregorian dates. End-of-month anniversaries clamp to the last valid day of the month. Calculated Hijri dates can differ from local crescent sightings. Tasbih target/count persist only in local storage when available. Zakat is an estimate from user-supplied values, nisab and rate, not a ruling. Salary tax uses custom marginal brackets, deductions and transparent breakdown; no invented jurisdiction-specific presets or take-home claims. Existing permalinks and staging noindex policy preserved.

### Next implementation: percentage and date arithmetic
- Added dedicated percentage calculator (percentage of a number, part/total, percentage change, discount and markup) and date calculator (days between dates, weekday count, date addition/subtraction).
- Combine date calculator and days-between-dates search intents in one page instead of competing near-duplicate URLs.
- Localized controls, descriptions and worked examples in all 16 existing languages. Regional keyword volumes above are research estimates, not ranking or traffic guarantees.

### Production domain launch
Dynadot delivered godafe.com and its Vercel-managed nameservers were verified. The Vercel project has a permanent apex-to-www redirect and the www hostname serves the site; use https://www.godafe.com as the canonical origin. All public pages are indexable and advertise the production sitemap, with the temporary Vercel hostname redirected path-for-path. No blanket 404-to-home redirect: keep existing valid historical URLs and map missing URLs only to relevant replacements.

### Image to PDF and PDF to image
The shared Semrush session had expired during this pass, and no existing Godafe project was available from OpenSEO's project list. No new search volume or difficulty is claimed. The next implementation targets distinct conversion intents rather than creating duplicate pages:
- Upgrade existing JPG to PDF, PNG to PDF, and PDF to JPG permalinks; add a standalone PDF to PNG tool.
- Support ordered multi-image PDFs with A4, Letter or fit-to-image paper, orientation, margins, JPEG quality, and lossless PNG input. PDF raster output supports selected pages, 72/150/200/300 DPI, individual downloads and ZIP.
- Browser-local handling with explicit file, page and pixel limits; PDF rasterization does not preserve selectable text. PNG-to-PDF retains the raster image, not editable vectors.
- Localized interface, titles, descriptions, help, examples/limits and cross-links across all 16 existing languages (64 pages for these four intents). Total: 158 file tools, 2,544 localized tool and directory pages, 2,686 production sitemap URLs.
- Verified real PDF generation and PDF.js raster output against image fixtures, selection, resolution, ordering, ZIP, localized static pages and production SEO checks. Revisit regional keyword opportunities when a research session is available.

## Network calculators and diagnostic intent — multilingual research

Verified the country label and URL database in Semrush Keyword Overview bulk analyses via the user's existing browser session (26 December 2026). Search volumes are monthly estimates; KD is Semrush's difficulty percentage, not a guarantee. Terms lacking difficulty were not treated as low difficulty.

| Market | Keyword | Volume | KD |
|---|---|---:|---:|
| Australia | mbps to mb/s | 1900 | 33 |
| Australia | mbps to megabytes | 880 | 37 |
| Australia | download time calculator | 1000 | 47 |
| Australia | bandwidth calculator | 90 | 4 |
| Germany | download rechner | 2400 | 19 |
| Germany | downloadzeit rechner | 260 | 20 |
| Germany | downloadzeit berechnen | 210 | 13 |
| Germany | mbps in mbit | 1600 | 24 |
| Germany | mbit/s in mb/s | 260 | 26 |
| Germany | paketverlust test | 590 | 24 |
| France | mbps en mo/s | 1000 | 22 |
| France | calcul temps téléchargement | 110 | 13 |
| France | calculateur temps de téléchargement | 70 | 19 |
| France | test perte de paquets | 90 | 26 |
| Brazil | calculadora de download | 260 | 7 |
| Brazil | calcular tempo de download | 110 | 18 |
| Brazil | mbps em mb/s | 170 | 34 |
| Brazil | teste perda de pacotes | 210 | 16 |
| Brazil | teste de ping | 5400 | 35 |
| Spain | mbps a megabytes | 390 | 17 |
| Spain | mbps a mb/s | 260 | 17 |
| Japan | ダウンロード 時間 計算 | 170 | 13 |
| Japan | ping 測定 | 9900 | 38 |

Decision: improve download time, upload time, Mbps-to-MB/s and bandwidth calculations on the four existing English routes and add 60 translated equivalents (16 languages total, 64 pages). Each has a local interactive calculator, locale-specific title and meta description, units, methodology, worked example and limitations. Link all four from the localized speed, WiFi and ping pages and reciprocally link them to the speed test and each other. The language picker retains the selected calculator. Mbps and Mbit/s are equivalent rate units; do not imply a file-size conversion without a time basis. Do not generate many parallel pages for unit variants. Packet-loss topics are deferred; a browser can measure failed web requests but not accurate IP-level packet loss. The other supported languages use natural equivalents, not fabricated keyword metrics.

Historical backlink recheck: Semrush's Indexed Pages report returned 35 historical URLs. The HTTPS root had 2,682 backlinks from 1,937 referring domains; the old Shopify products/collections had no listed backlinks in this report. The organic ranking reports attributed nearly all US (1,945 of 1,946 keywords) and Australian (472 of 472 keywords) estimated traffic to /products/test. The site keeps that URL with a real speed test. No unrelated product redirects or blanket 404 redirect. Semrush labels the broader backlink network suspicious, and almost all referring domains were in the AS 0–10 band. Actual post-launch traffic needs Search Console and analytics evidence.

### Follow-up: multilingual network diagnostics
Implemented localized ping, latency, jitter, packet-loss, and Wi-Fi troubleshooting pages in the existing 16 languages. This follows the previously recorded Semrush keyword estimates (not a new keyword measurement). Each page includes a practical example, method limitations, and related links. The HTTP test makes 12 small, cache-busted same-origin requests with a four-second timeout, reporting successful timings and failed requests separately. Consecutive successful response times give an HTTP timing-variation estimate, not UDP jitter. The packet-loss page also calculates missing ICMP replies from user-entered system ping counts; failure rates are not presented as transport-level packet loss. The Wi-Fi comparison uses measured Mbps on the same device and endpoint, near and far from the router and optionally wired. No attribution of a fault is inferred from these comparisons. References: Microsoft ping and Wi-Fi troubleshooting documentation; MDN Fetch API.

### Follow-up: DNS and IP lookup cluster
Targeted existing DNS lookup, DNS propagation checker, current IP, IP network lookup, IPv4/IPv6 validator, current IP location and ISP pages in all 16 supported languages. Examples of search-intent terminology in local titles: DNS-Abfrage, DNS-Propagation prüfen, recherche DNS, verificação de propagação DNS, DNSレコード検索, IPアドレス確認, DNS 生效检测, IP 地址查询. No new Semrush volume or difficulty numbers are claimed; the connected Semrush API returned no available API units. The DNS tools use Google Public DNS and Cloudflare's documented JSON DoH endpoints, with record type selection, TTL, status and a two-resolver comparison. IP validators run locally, IP and visitor location use Vercel headers, and IP/ISP network lookup uses RIPEstat routing and ASN data. IP location is limited to the current connection, rather than relying on an unlicensed arbitrary-address geolocation service. Privacy information was updated to match the actual providers.

### Focused download, upload, broadband and mobile speed tests
The NoxTools session opened an unofficial Semrush hostname and browser security review refused access. OpenSEO returned no project for Godafe, and the GSC Wizard connector is unavailable on the current plan. No new search-volume or KD estimates are claimed. Use existing pages rather than adding synonymous pages for fiber, 4G/5G or download/upload terms. The four focused pages retain their permalinks, use the working shared speed-test engine, and are localized across all 16 supported languages. Download and upload estimate a user-selected file size from the measured direction; broadband compares the measured download speed with a user-provided plan value without certifying service; mobile compares two measurements and warns of data consumption. The browser does not identify radio technology, and HTTP response timings are not ICMP ping. Source: SamKnows test methodology (NZ Commerce Commission), and Godafe's own methodology. Language picker, static page titles, descriptions, reciprocal hreflang and internal links match the interactive pages.

### Follow-up: connection quality, ISP and ADSL diagnostics
Five existing routes retain their English permalinks and now have individual, useful interfaces and localized search-intent content in all 16 languages: network quality test, internet connection test, ISP speed test, ADSL speed test and internet speed troubleshooter. Quality/reachability uses the existing 12-request HTTP diagnostic engine (not ICMP). ISP/ADSL uses actual speed-test measurements against manually entered advertised plan rates or DSL sync rates, not guessed modem data. The troubleshooter gives symptom-specific suggestions and compares two user-entered measurements; it does not automatically identify faults. Continue using natural local terms (e.g., Netzwerkqualität testen, test de connexion Internet, ネットワーク品質テスト, 网络质量测试) without implying fresh volume or difficulty data. Cross-link the five tools to the localized speed test and relevant diagnostic/lookup tools.

### Follow-up: data transfer and household bandwidth planning
Keep the existing data-transfer-calculator, gb-download-time-calculator, internet-speed-requirements, streaming-speed-calculator and gaming-speed-calculator routes. Provide independent, functional calculators: rate/time/volume conversion, decimal GB versus binary GiB download comparisons, simultaneous household workload planning, resolution-based streaming planning, and separate down/up budgets for gaming/cloud gaming/live broadcasting. Add editable assumptions and headroom rather than asserting one universal internet speed requirement. Netflix's published 720p/1080p/4K recommendations (3/5/15 Mbps) are the initial streaming rates; check the official service requirements for other services. Zoom and NVIDIA GeForce NOW references inform the context, but other household/game rate defaults are illustrative and editable. The gaming page links to translated latency diagnostics. Every tool has 16 locale-specific pages with search-intent titles, practical examples, limitations, canonical/hreflang, and internal links. No new Semrush volume or difficulty estimates are claimed.

### Follow-up: remaining network and Wi-Fi tools
Seven existing URLs now have 16 language variants each. Network speed test uses the existing full speed-test engine with a previous/current comparison. IP ping and traceroute prepare validated local OS commands only; manual counts estimate missing replies and pasted traceroute rows remain in the browser, with no remote probes or claims of packet loss at a hop. The TCP port checker generates a single-port command for systems the user owns or is authorized to test; no public scanner or server-side target requests. Wi-Fi signal strength calculates SNR from measured dBm inputs rather than guessing RSSI. The 2.4 GHz channel guide compares user-entered utilization for channels 1/6/11 and does not automatically select a channel or override country rules. Wi-Fi speed compares measured download with the manually read link rate, not a claimed radio efficiency. References are Microsoft Learn ping, tracert and Test-NetConnection; Cisco Meraki SNR; Apple router recommendations. All 40 existing network tool intents now have localized routes, with language switching, examples, limits, and corresponding static SEO metadata. No fresh Semrush metrics are claimed.
