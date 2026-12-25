import { categories, explanations } from "@/networkCatalogue";
import { asliTools } from "@/asliTools";
import { isAsliToolAvailable } from "@/fileToolAvailability";

/** Useful, tool-specific text and routes that help visitors choose the right check. */
export function ToolLibrary() {
  const fileGroups = [
    { title: "PDF and document tools", href: "/file-tools/pdf-merger/", text: "Merge, split, rotate and organize PDFs, or browse document conversion guides.", count: asliTools.filter(([slug]) => /pdf|word|excel|epub|ppt|markdown|ipynb/.test(slug)).length },
    { title: "Image and media tools", href: "/file-tools/png-to-jpg/", text: "Convert supported raster images in your browser and explore image or animation format guides.", count: asliTools.filter(([slug]) => /jpg|png|webp|avif|heic|jfif|bmp|gif|ico|tiff|psd|svg|video/.test(slug)).length },
    { title: "CSV and data tools", href: "/file-tools/csv-converter-hub/", text: "Convert CSV rows to JSON, XML, SQL, HTML, Markdown, TSV, YAML, text or vCard formats.", count: asliTools.filter(([slug]) => /csv|qbo|qfx|qif|ofx|iif/.test(slug)).length },
    { title: "Everyday utilities", href: "/file-tools/", text: "Use the age calculator, date converter, QR code generator and session-only counter.", count: asliTools.filter(([slug]) => /calculator|zakat|date-converter|tasbih|qr-code/.test(slug)).length },
  ];

  return (
    <section id="tool-guides" aria-labelledby="tool-guides-title" className="shell py-20 sm:py-28">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-[.16em] text-cyan">Choose the right check</p>
        <h2 id="tool-guides-title" className="wide mt-3 text-[clamp(1.8rem,4vw,3rem)]">How Godafe’s internet and network tools work</h2>
        <p className="mt-4 max-w-3xl text-lg text-mute">Each tool answers a different question. Read what it measures, where browser limits apply, and when to use the result before you run a check.</p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2">
          {fileGroups.map((group) => <a href={group.href} key={group.title} className="glass rounded-card p-5 transition-colors hover:border-cyan">
            <h3 className="wide text-xl">{group.title}</h3>
            <p className="mt-2 text-mute">{group.text}</p>
            <span className="mt-3 inline-block text-sm text-cyan">Explore {group.count} tools →</span>
          </a>)}
        </div>
        <details className="glass mt-5 rounded-card p-5">
          <summary className="cursor-pointer font-semibold">Browse all {asliTools.length} file, document, image and utility tools</summary>
          <p className="mt-3 text-sm text-mute">Each link opens a guide that states whether processing currently works in the browser. Tools marked guide only need their conversion engine before they can process files.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {asliTools.map(([slug, name, description]) => <a key={slug} href={`/file-tools/${slug}/`} className="rounded-xl border border-line p-4 hover:border-cyan">
              <span className="wide font-semibold underline decoration-cyan underline-offset-4">{name}</span>
              <span className="mt-2 block text-sm text-mute">{description}</span>
              <span className="mt-2 block text-xs text-cyan">{isAsliToolAvailable(slug) ? "Available in browser" : "Guide only · processing unavailable"}</span>
            </a>)}
          </div>
        </details>
        <nav aria-label="Internet and network tool guides" className="mt-12 space-y-10">
          {categories.map(([category, items]) => <section key={category}>
            <h3 className="wide border-b border-line pb-3 text-2xl">{category}</h3>
            <div className="mt-2 divide-y divide-line">
              {items.map(([slug, name, description]) => {
                const explanation = explanations[slug] ?? description;
                return <article key={slug} className="py-5">
                  <h4 className="wide text-lg"><a className="underline decoration-cyan underline-offset-4 hover:text-cyan" href={`/${slug}/`}>{name}</a></h4>
                  <p className="mt-2 text-mute">{description}</p>
                  <p className="mt-2 text-sm text-mute"><strong className="text-text">What to know:</strong> {explanation}</p>
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer font-semibold text-cyan">How do I use the {name.toLowerCase()}?</summary>
                    <p className="mt-2 max-w-3xl text-mute">Open the tool, follow its on-page instructions and review the result together with the limitation above. For connection tests, pause heavy background traffic and repeat under similar conditions. Calculators depend on the values you enter; diagnostic checks describe only the endpoint or data source they use.</p>
                  </details>
                </article>;
              })}
            </div>
          </section>)}
        </nav>
        <section className="glass mt-12 rounded-card p-6 sm:p-8" aria-labelledby="tool-faq-title">
          <h3 id="tool-faq-title" className="wide text-2xl">Frequently asked questions about online network tools</h3>
          <details className="mt-5 border-b border-line py-4"><summary className="cursor-pointer font-semibold">Why can two speed tests give different results?</summary><p className="mt-3 text-mute">Tests may use different servers, routes, sample sizes and browser methods. WiFi quality, busy devices, server load and provider congestion also change over time. Compare repeated tests on the same device and endpoint when possible.</p></details>
          <details className="border-b border-line py-4"><summary className="cursor-pointer font-semibold">Does a browser ping test send ICMP packets?</summary><p className="mt-3 text-mute">No. A normal website cannot send ICMP echo packets. Godafe’s browser checks time web requests, which include server and browser processing and can differ from command-line ping or game latency.</p></details>
          <details className="border-b border-line py-4"><summary className="cursor-pointer font-semibold">Can a speed test identify whether WiFi or my provider is slow?</summary><p className="mt-3 text-mute">One wireless test combines both parts of the route. Compare WiFi and Ethernet tests on the same device near the same time. A wired result can help identify a wireless bottleneck, but does not diagnose every provider issue.</p></details>
          <details className="py-4"><summary className="cursor-pointer font-semibold">Are the calculators exact predictions?</summary><p className="mt-3 text-mute">They calculate from the values you enter and stated unit assumptions. Real transfers can take longer due to protocol overhead, server limits, congestion or changing throughput, so treat time estimates as planning aids.</p></details>
        </section>
        <p className="mt-8 text-sm text-mute">Godafe measurements are informational snapshots, not guarantees of provider performance. See the <a className="text-cyan underline" href="/methodology/">testing methodology</a> and <a className="text-cyan underline" href="/privacy/">privacy policy</a>.</p>
      </div>
    </section>
  );
}

