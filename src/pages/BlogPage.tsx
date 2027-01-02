import { Link } from 'react-router-dom'
import { BlogCover } from '@/components/site/BlogCover'
import { Seo } from '@/components/Seo'
import { PageTop } from '@/components/site'
import { blogArticlePath, ROUTES } from '@/constants/routes'
import { blogArticles, blogCategories } from '@/lib/content/blog'
import { SITE } from '@/utils/constants'
import { buildSeo } from '@/utils/seo'
import '@/styles/blog.css'

const seo = buildSeo({
  title: 'Benefits of Play and Team Building',
  description:
    'Explore how active play helps children connect and how hosted team building can support communication, coordination and morale at work.',
  canonical: `${SITE.url}${ROUTES.blog}`,
})

export default function BlogPage() {
  return (
    <>
      <Seo {...seo} />
      <PageTop
        title="The Game Hour blog"
        text="What playing together can do for birthdays and teams."
      />
      <div className="g-wrap g-blog-list">
        {Object.entries(blogCategories).map(([key, category]) => (
          <section id={key} key={key} aria-labelledby={`blog-${key}-heading`}>
            <h2 className="g-blog-section-title" id={`blog-${key}-heading`}>
              {category.heading}
            </h2>
            <div className="g-blog-grid">
              {blogArticles
                .filter((article) => article.category === key)
                .map(({ slug, title, description, cover }) => (
                  <article key={slug}>
                    <Link to={blogArticlePath(slug)} className="g-blog-card">
                      <BlogCover
                        cover={cover}
                        sizes="(max-width: 650px) 100vw, 390px"
                        decorative
                      />
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </Link>
                  </article>
                ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
