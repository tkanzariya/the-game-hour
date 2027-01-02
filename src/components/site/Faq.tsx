import type { FaqItem } from '@/data/types'

type FaqProps = { title: string; subtitle: string; items: FaqItem[] }

/** Questions that open one at a time. The answers are in the page for search engines too. */
export function Faq({ title, subtitle, items }: FaqProps) {
  return (
    <section className="g-sec" id="faq">
      <div className="g-wrap g-faq">
        <div>
          <h2 className="g-h2">{title}</h2>
          <p className="g-lead mt-6">{subtitle}</p>
        </div>
        <div>
          {items.map(({ id, question, answer }) => (
            <details key={id} name="faq">
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
