import { Link, useParams, useViewTransitionState } from 'react-router-dom'
import { BlogCover } from '@/components/site/BlogCover'
import { JsonLd, Seo } from '@/components/Seo'
import { SiteButton } from '@/components/site'
import { blogArticlePath, ROUTES, servicePath } from '@/constants/routes'
import { blogArticles, blogCategories, blogPublishedDate } from '@/lib/content/blog'
import { getServiceOgImageUrl, toAbsolutePublicUrl } from '@/lib/seo/og-images'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import NotFoundPage from './NotFoundPage'

export default function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>()
  const moving = useViewTransitionState(blogArticlePath(slug ?? ''))
  const article = blogArticles.find((entry) => entry.slug === slug)
  if (!article) return <NotFoundPage />

  const { title, description, introduction, cover, sections, booking, category } =
    article
  const { service, serviceLabel } = blogCategories[category]
  const canonical = `${SITE.url}${blogArticlePath(article.slug)}`
  const image =
    'src' in cover ? toAbsolutePublicUrl(cover.src) : getServiceOgImageUrl(service)
  const seo = buildSeo({
    title: article.seoTitle,
    description,
    canonical,
    ogImage: image,
    ogType: 'article',
  })
  const related = blogArticles.filter(
    (entry) => entry.category === category && entry.slug !== slug,
  )

  return (
    <>
      <Seo {...seo} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: title,
          description,
          mainEntityOfPage: canonical,
          image,
          datePublished: blogPublishedDate,
          author: {
            '@type': 'Organization',
            name: SITE.name,
            url: `${SITE.url}${ROUTES.about}`,
          },
          publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
        }}
      />
      <article className={`g-guide g-guide--${category}`}>
        <header className="g-guide-hero" data-nav-clear>
          <div className="g-wrap">
            <div className="g-guide-heading">
              <Link className="g-link" to={`${ROUTES.blog}#${category}`} viewTransition>
                Back to the blog
              </Link>
              <h1>{title}</h1>
              <p className="g-lead">{introduction}</p>
              <p className="g-guide-byline">
                By <Link to={ROUTES.about}>The Game Hour team</Link>
              </p>
            </div>
            <div className="g-guide-cover">
              <BlogCover
                cover={cover}
                sizes="(max-width: 800px) 92vw, (max-width: 1600px) 43vw, 660px"
                eager
                transitionName={moving ? 'g-card' : undefined}
              />
            </div>
          </div>
        </header>

        <div className="g-guide-body">
          {sections.map(({ heading, paragraphs, source }) => (
            <section key={heading}>
              <h2>{heading}</h2>
              {paragraphs.map((text, index) => (
                <p key={text}>
                  {text}
                  {source && index === paragraphs.length - 1 && (
                    <>
                      {' '}
                      <a href={source.href} className="g-guide-source">
                        {source.label}
                      </a>
                    </>
                  )}
                </p>
              ))}
            </section>
          ))}
          <section className="g-guide-booking">
            <h2>
              {category === 'birthday'
                ? 'Planning a birthday?'
                : 'Planning a team event?'}
            </h2>
            <p>{booking}</p>
            <SiteButton href={servicePath(service)} arrow>
              {serviceLabel}
            </SiteButton>
          </section>
          <section className="g-guide-related">
            <h2>Keep reading</h2>
            <ul>
              {related.map((entry) => (
                <li key={entry.slug}>
                  <Link to={blogArticlePath(entry.slug)} className="g-link">
                    {entry.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </article>
    </>
  )
}
