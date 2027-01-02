/**
 * Build-time renderer for the public pages (used by scripts/prerender.mjs).
 * Renders the same tree as src/main.tsx so the browser can hydrate the result.
 */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { HelmetProvider } from 'react-helmet-async'
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouterProvider,
} from 'react-router-dom'
import { blogArticlePath, ROUTES, servicePath } from '@/constants/routes'
import { blogArticles } from '@/lib/content/blog'
import { getServiceSlugs } from '@/lib/services'
import { publicRoutes } from '@/public-routes'
import { SITE } from '@/utils/constants'

export const siteUrl = SITE.url

/** A path no page uses: renders the not-found page for 404.html. */
export const notFoundPath = '/404'

/** Pages to prerender, in sitemap order. `unlisted` ones stay out of the sitemap. */
export const prerenderPages: {
  path: string
  changefreq: string
  priority: string
  unlisted?: boolean
}[] = [
  { path: ROUTES.home, changefreq: 'weekly', priority: '1.0' },
  { path: ROUTES.about, changefreq: 'monthly', priority: '0.8' },
  { path: ROUTES.gallery, changefreq: 'weekly', priority: '0.8' },
  { path: ROUTES.blog, changefreq: 'monthly', priority: '0.6' },
  ...blogArticles.map(({ slug }) => ({
    path: blogArticlePath(slug),
    changefreq: 'monthly',
    priority: '0.6',
  })),
  { path: ROUTES.contact, changefreq: 'monthly', priority: '0.7' },
  { path: ROUTES.book, changefreq: 'monthly', priority: '0.9' },
  { path: ROUTES.coachRegistration, changefreq: 'monthly', priority: '0.5' },
  // Sent to customers by link. Prerendered so the link preview shows its own title.
  { path: ROUTES.pay, changefreq: 'yearly', priority: '0.1', unlisted: true },
  ...getServiceSlugs().map((slug) => ({
    path: servicePath(slug),
    changefreq: 'monthly',
    priority: '0.8',
  })),
]

export async function render(path: string): Promise<string> {
  const handler = createStaticHandler(publicRoutes)
  const context = await handler.query(new Request(`${siteUrl}${path}`))
  if (context instanceof Response) {
    throw new Error(`Prerender: ${path} answered with a redirect, not a page`)
  }
  const router = createStaticRouter(handler.dataRoutes, context)

  return renderToString(
    <StrictMode>
      <HelmetProvider>
        <StaticRouterProvider router={router} context={context} hydrate={false} />
      </HelmetProvider>
    </StrictMode>,
  )
}
