import { useT } from "@/i18n";
import { speedToFraction } from "@/lib/quality";
import { SectionHeading } from "./SectionHeading";

export function Guide() {
  const { guide: t } = useT();
  return (
    <section id="guide" aria-labelledby="guide-title" className="border-t border-line bg-deep py-20 sm:py-28">
      <div className="shell grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHeading id="guide-title" title={t.title} text={t.text} />
          <table className="mt-10 w-full">
            <caption className="pb-3 text-left font-semibold">{t.tableTitle}</caption>
            <tbody>
              {t.table.map((row) => (
                <tr key={row.name} className="border-t border-line">
                  <th scope="row" className="py-3 pr-4 text-left font-normal text-mute">
                    {row.name}
                  </th>
                  <td className="w-[38%] py-3 pr-4" aria-hidden="true">
                    <span className="block h-1.5 rounded-full bg-raised">
                      <span
                        className="block h-full rounded-full bg-cyan"
                        style={{ width: `${speedToFraction(row.mbps) * 100}%` }}
                      />
                    </span>
                  </td>
                  <td className="py-3 text-right font-semibold whitespace-nowrap tabular-nums">{row.mbps} Mbps</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-mute">{t.tableNote}</p>
        </div>
        <div className="divide-y divide-line">
          {t.topics.map((topic) => (
            <article key={topic.title} className="py-9 first:pt-0 last:pb-0">
              <h3 className="wide text-[1.45rem]">{topic.title}</h3>
              {topic.text.map((p) => (
                <p key={p} className="mt-4 max-w-[65ch] text-[1.05rem] text-mute">
                  {p}
                </p>
              ))}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
