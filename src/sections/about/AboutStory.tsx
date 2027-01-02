import { Photo } from '@/components/site'
import { aboutData } from '@/data'

export default function AboutStory() {
  const { title, lead, paragraphs, milestones } = aboutData.story
  return (
    <section className="g-split" id="our-story">
      <div className="g-split-photo">
        <Photo
          slot="about-story"
          alt="People playing at a Game Hour event"
          sizes="(max-width: 800px) 100vw, 50vw"
        />
      </div>
      <div className="g-split-copy">
        <h2 className="g-h2">{title}</h2>
        <p className="g-lead">{lead}</p>
        {paragraphs.map((text) => (
          <p className="mt-5 max-w-xl" key={text}>
            {text}
          </p>
        ))}
        <dl className="g-list">
          {milestones.map(({ era, summary }) => (
            <div key={era}>
              <dt>{era}</dt>
              <dd>{summary}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
