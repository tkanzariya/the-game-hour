import { Link } from 'react-router-dom'
import { Mosaic, type Shot } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import { aboutData } from '@/data'

const SHOTS: Shot[] = [
  'about-pillar-screen-free',
  'about-gallery-spotlight',
  'about-pillar-connection',
].map((slot, index) => ({ slot, alt: `A Game Hour event, photo ${index + 1}` }))

export default function AboutGallery() {
  const { title, linkLabel } = aboutData.gallery
  return (
    <section className="g-sec" id="photos">
      <div className="g-wrap">
        <div className="g-row">
          <h2 className="g-h2">{title}</h2>
          <Link className="g-link" to={ROUTES.gallery}>
            {linkLabel}
          </Link>
        </div>
        <Mosaic shots={SHOTS} />
      </div>
    </section>
  )
}
