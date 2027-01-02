import type { CSSProperties } from 'react'
import { WordBlocks } from '@/components/site'
import type { Service } from '@/data/types'

/** Text stays readable on every tile colour: white on the dark ones, navy on the rest. */
const WHITE_TEXT_ON = ['blue', 'purple']

/** A band in the service's own tile colour, with its word on letter blocks. */
export default function ServiceIntro({ service }: { service: Service }) {
  const { word, color } = service.tile
  const style = {
    '--c': `var(--${color})`,
    '--on': WHITE_TEXT_ON.includes(color) ? '#fff' : 'var(--ink-deep)',
  } as CSSProperties

  return (
    <section className="g-band g-drop" data-scene="entry" style={style}>
      <div className="g-wrap">
        <div>
          <WordBlocks word={word} />
          <h2 className="g-h2">{service.intro.headline}</h2>
        </div>
        <div className="g-band-copy">
          {service.intro.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p className="g-good">
            <b>Good for</b> {service.eventTypes.join(', ')}
          </p>
        </div>
      </div>
    </section>
  )
}
