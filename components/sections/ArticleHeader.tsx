import { blog } from "@/content/blog"
import { eyebrowClass } from "@/components/ui/Eyebrow"
import { Breadcrumbs } from "@/components/sections/Breadcrumbs"
import type { ArticleMeta } from "@/lib/content/records"

type ArticleHeaderProps = {
  article: ArticleMeta
}

export function ArticleHeader({ article }: ArticleHeaderProps) {
  return (
    <>
      <Breadcrumbs
        className="site-container pt-6"
        path={article.path}
        items={[
          { label: blog.homeLabel, href: "/" },
          { label: blog.breadcrumb, href: "/blog" },
          { label: article.category.name, href: article.category.path },
          { label: article.heading },
        ]}
      />
      <header className="site-container pt-[var(--size-10rem)] pb-6">
        <p className={`${eyebrowClass} mb-8 text-text-muted`}>
          {article.category.name}
        </p>
        <h1 className="mb-8 text-[length:var(--size-2-5rem)] leading-none font-black tracking-[-0.03em] text-balance">
          {article.heading}
        </h1>
        <p className="max-w-[662px] text-lg leading-[1.6]">{article.excerpt}</p>
      </header>
    </>
  )
}
