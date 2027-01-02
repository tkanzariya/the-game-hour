import { useEffect, useRef } from 'react'
import { Photo, RollingBlocks } from '@/components/site'
import type { TileColor } from '@/data/types'
import { getHomeContent } from '@/lib/content/home'
import { getServiceBySlug } from '@/lib/services'

/** Colours of each block's four faces, in the order the words appear. */
const FACE_COLORS: TileColor[][] = [
  ['red', 'purple', 'teal', 'pink'],
  ['teal', 'gold', 'red', 'blue'],
  ['blue', 'pink', 'gold', 'teal'],
  ['gold', 'blue', 'purple', 'red'],
]

/** The blocks stay put and roll to the next word while the photos move behind them. */
export default function HomeBlocksScene() {
  const sceneRef = useRef<HTMLElement>(null)
  const { scene } = getHomeContent()
  const cubes = FACE_COLORS.map((colors, place) =>
    colors.map((color, word) => ({ color, letter: scene.items[word].word[place] })),
  )

  // Load and decode the photos a screen or two early, so none of that work lands in the middle of a roll.
  useEffect(() => {
    const element = sceneRef.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        element.querySelectorAll('img').forEach((image) => {
          image.loading = 'eager'
          image.decode().catch(() => undefined)
        })
      },
      { rootMargin: '200% 0%' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      className="g-scene"
      data-scene="pin"
      ref={sceneRef}
      aria-labelledby="scene-title"
    >
      <div className="g-pin">
        {scene.items.map(({ serviceSlug }) => (
          <div className="g-ph" key={serviceSlug}>
            <Photo slot={`${serviceSlug}-slider-1`} alt="" sizes="100vw" />
          </div>
        ))}
        <div className="g-veil" />
        <div className="g-ui">
          <h2 id="scene-title">{scene.title}</h2>
          <RollingBlocks cubes={cubes} />
          <div className="g-says">
            {scene.items.map(({ serviceSlug, text }) => (
              <div key={serviceSlug}>
                <h3>{getServiceBySlug(serviceSlug)?.name}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
