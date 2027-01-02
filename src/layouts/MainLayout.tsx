import { Outlet, ScrollRestoration, type Location } from 'react-router-dom'
import { Analytics } from '@/components/Analytics'
import { CmsContentProvider } from '@/components/CmsContent'
import { CmsImagesProvider } from '@/components/CmsImages'
import { SiteStructuredData } from '@/components/Seo'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { LightboxProvider } from '@/components/ImageLightbox'
import { BottomBar, Glide, SceneFallback } from '@/components/site'

/** A page opened afresh has no key of its own, so use its address: otherwise it opens at the last page's position. */
const scrollKey = ({ key, pathname }: Location) => (key === 'default' ? pathname : key)

/** Every public page. The `site` class switches on the public look (src/styles/site.css). */
export default function MainLayout() {
  return (
    <div className="site">
      <LightboxProvider>
        <CmsImagesProvider>
          <CmsContentProvider>
            <SiteStructuredData />
            <Analytics />
            <ScrollRestoration getKey={scrollKey} />
            <Glide />
            <SceneFallback />
            <Navbar />
            <main className="flex-1">
              <Outlet />
            </main>
            <Footer />
            <BottomBar />
          </CmsContentProvider>
        </CmsImagesProvider>
      </LightboxProvider>
    </div>
  )
}
