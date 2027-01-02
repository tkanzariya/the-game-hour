import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Mosaic } from '@/components/site'
import { galleryData } from '@/data'
import { getAllShots, getServiceShots } from '@/lib/gallery'
import { getAllServices } from '@/lib/services'

const ALL = 'all'

/** Photos filtered by event. The marker under the tabs glides to the one you pick (view transition). */
export default function GalleryBrowseExperience() {
  const sectionRef = useRef<HTMLElement>(null)
  const [filter, setFilter] = useState(ALL)
  const tabs = [
    { id: ALL, label: galleryData.page.allLabel },
    ...getAllServices().map(({ slug, name }) => ({ id: slug, label: name })),
  ]

  const pick = (id: string) => {
    const change = () => {
      flushSync(() => setFilter(id))
      // Part way down a long set: start the new one from its first photo.
      const section = sectionRef.current
      if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView()
    }
    if (document.startViewTransition) document.startViewTransition(change)
    else change()
  }

  return (
    <section className="g-gallery" id="browse" ref={sectionRef}>
      <h2 className="sr-only">Browse by event</h2>
      <div className="g-tabs" role="group" aria-label="Choose an event">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => pick(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="g-wrap">
        <Mosaic
          shots={filter === ALL ? getAllShots() : getServiceShots(filter, true)}
        />
      </div>
    </section>
  )
}
