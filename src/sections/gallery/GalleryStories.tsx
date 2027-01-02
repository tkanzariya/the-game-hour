import { Link } from 'react-router-dom'
import { ShotButton, type Shot } from '@/components/site'
import { servicePath } from '@/constants/routes'
import { GALLERY_STORY_CMS_KEYS } from '@/data/image-keys'
import { getGalleryStoriesContent } from '@/lib/content/gallery-stories'
import { getServiceBySlug } from '@/lib/services'

export default function GalleryStories() {
  const { title, items } = getGalleryStoriesContent()
  const shots: Shot[] = items.map((item, index) => ({
    slot: GALLERY_STORY_CMS_KEYS[index],
    alt: item.title,
    caption: item.title,
  }))

  return (
    <section className="g-sec g-mist" id="stories">
      <div className="g-wrap">
        <div className="g-row">
          <h2 className="g-h2">{title}</h2>
        </div>
        {items.map((item, index) => (
          <article className="g-story" key={item.id}>
            <ShotButton
              shots={shots}
              index={index}
              sizes="(max-width: 800px) 100vw, 58vw"
            />
            <div>
              <h3>{item.title}</h3>
              <p>{item.context}</p>
              <Link className="g-link" to={servicePath(item.serviceSlug)}>
                {getServiceBySlug(item.serviceSlug)?.name}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
