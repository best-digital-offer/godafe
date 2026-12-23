import { useState } from "react";
import { m } from "motion/react";
import { Plus } from "lucide-react";
import { useLocale, useT } from "@/i18n";
import { SectionHeading } from "./SectionHeading";

export function Faq() {
  const { faq } = useT();
  const locale = useLocale();
  const [open, setOpen] = useState<number | null>(0);

  // Built from the visible copy, so the structured data can never drift from it.
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: faq.items.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  }).replace(/</g, "\\u003c");

  return (
    <section id="faq" aria-labelledby="faq-title" className="shell py-20 sm:py-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema }} />
      <div className="mx-auto max-w-4xl">
        <SectionHeading id="faq-title" title={faq.title} />
        <div className="mt-10 border-t border-line">
          {faq.items.map(({ q, a }, i) => {
            const isOpen = open === i;
            return (
              <div key={i} className="border-b border-line">
                <h3>
                  <button
                    type="button"
                    id={`faq-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex min-h-16 w-full items-center justify-between gap-6 py-4 text-left text-lg font-semibold transition-colors hover:text-cyan"
                  >
                    {q}
                    <Plus
                      className={`size-5 shrink-0 text-cyan transition-transform duration-200 ${isOpen ? "rotate-45" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <m.div
                  id={`faq-a${i}`}
                  role="region"
                  aria-labelledby={`faq-q${i}`}
                  initial={false}
                  animate={isOpen ? { height: "auto", visibility: "visible" } : { height: 0, transitionEnd: { visibility: "hidden" } }}
                  transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1], visibility: { duration: 0 } }}
                  className="overflow-hidden"
                >
                  <p className="max-w-[68ch] pb-6 text-[1.05rem] text-mute">{a}</p>
                </m.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
