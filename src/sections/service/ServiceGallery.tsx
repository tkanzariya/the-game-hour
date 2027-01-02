import { Link } from 'react-router-dom'
import { Mosaic } from '@/components/site'
import { ROUTES } from '@/constants/routes'
import type { Service } from '@/data/types'
import { getServiceShots } from '@/lib/gallery'

export default function ServiceGallery({ service }: { service: Service }) {
  return (
    <section className="g-sec" id="gallery">
      <div className="g-wrap">
        <div className="g-row">
          <h2 className="g-h2">What it looks like</h2>
          <Link className="g-link" to={ROUTES.gallery}>
            See the full gallery
          </Link>
        </div>
        <Mosaic shots={getServiceShots(service.slug)} />
      </div>
    </section>
  )
}
