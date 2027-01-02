import { Link, useViewTransitionState } from 'react-router-dom'
import { BlogCover } from '@/components/site/BlogCover'
import { Seo } from '@/components/Seo'
import { blogArticlePath, ROUTES } from '@/constants/routes'
import { blogArticles, blogCategories, type BlogArticle } from '@/lib/content/blog'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import '@/styles/blog.css'

const seo = buildSeo({
  title: 'Benefits of Play and Team Building',
  description:
    'Explore how active play helps children connect and how hosted team building can support communication, coordination and morale at work.',
  canonical: `${SITE.url}${ROUTES.blog}`,
})

function BlogCard({ slug, title, description, cover }: BlogArticle) {
  const to = blogArticlePath(slug)
  const moving = useViewTransitionState(to)

  return (
    <article>
      <Link to={to} viewTransition className="g-blog-card">
        <div className="g-blog-card-media">
          <BlogCover
            cover={cover}
            sizes="(max-width: 650px) 90vw, (max-width: 800px) 45vw, (max-width: 1392px) 31vw, 410px"
            decorative
            transitionName={moving ? 'g-card' : undefined}
          />
        </div>
        <div className="g-blog-card-body">
          <h3>{title}</h3>
          <p>{description}</p>
          <span className="g-blog-card-action" aria-hidden="true">
            Read article
            <svg
              viewBox="0 0 24 16"
              width="22"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M2 8h19m-7-6 7 6-7 6" />
            </svg>
          </span>
        </div>
      </Link>
    </article>
  )
}

export default function BlogPage() {
  return (
    <>
      <Seo {...seo} />
      <header className="g-top g-top-photo g-blog-top" data-nav-clear>
        <img
          className="g-photo"
          src="/blog-images/play-in-motion-900.webp"
          srcSet="/blog-images/play-in-motion-560.webp 560w, /blog-images/play-in-motion-900.webp 900w, /blog-images/play-in-motion-1440.webp 1440w"
          sizes="(max-width: 800px) 100vw, 78vw"
          alt=""
          width={1440}
          height={720}
          fetchPriority="high"
        />
        <div className="g-wrap">
          <h1>The Game Hour blog</h1>
          <p className="g-top-sub">What play brings to birthdays and teams.</p>
          <nav className="g-blog-jump" aria-label="Blog topics">
            {Object.entries(blogCategories).map(([id, category]) => (
              <a href={`#${id}`} key={id}>
                {category.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <div className="g-wrap g-blog-list">
        {Object.entries(blogCategories).map(([key, category]) => (
          <section id={key} key={key} aria-labelledby={`blog-${key}-heading`}>
            <h2 className="g-blog-section-title" id={`blog-${key}-heading`}>
              {category.heading}
            </h2>
            <div className="g-blog-grid">
              {blogArticles
                .filter((article) => article.category === key)
                .map((article) => (
                  <BlogCard key={article.slug} {...article} />
                ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
