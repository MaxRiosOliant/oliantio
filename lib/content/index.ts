import type { MdxContent } from "@/components/mdx"
import { redirects } from "@/config/redirects"

import {
  articleBodies,
  authorBodies,
  pageBodies,
  serviceBodies,
} from "@/lib/content/generated/loaders"
import {
  articleMeta,
  authorMeta,
  caseStudyIndexMeta,
  caseStudyMeta,
  categoryMeta,
  homepageMeta,
  pageMeta,
  projectMeta,
  serviceMeta,
  solutionMeta,
} from "@/lib/content/generated/meta"

type BodyLoader = () => Promise<{ default: MdxContent }>

function withBodies<T extends { slug: string }>(
  items: readonly T[],
  bodies: Record<string, BodyLoader>,
) {
  return items.map((item) => {
    const loadBody = bodies[item.slug]
    if (!loadBody) {
      throw new Error(`Missing content body for "${item.slug}"`)
    }

    return { ...item, loadBody }
  })
}

export const articles = withBodies(articleMeta, articleBodies)
export const publishedArticles = articles.filter((article) => !article.draft)
export const draftArticles = articles.filter((article) => article.draft)

export const authors = withBodies(authorMeta, authorBodies)
export const categories = categoryMeta
export const projects = projectMeta
export const services = withBodies(serviceMeta, serviceBodies)
export const pages = withBodies(pageMeta, pageBodies)
export const solutions = solutionMeta
export const homepage = homepageMeta
export const caseStudies = caseStudyMeta
export const caseStudyIndex = caseStudyIndexMeta

export function solutionByPath(path: string) {
  return solutions.find((item) => item.path === path) ?? null
}

export const publishedPaths = [
  ...publishedArticles.map((item) => item.path),
  ...categories.map((item) => item.path),
  ...services.flatMap((item) => (item.path ? [item.path] : [])),
  ...pages.map((item) => item.path),
  ...solutions.map((item) => item.path),
  caseStudyIndex.path,
  ...caseStudies.map((item) => item.path),
]

const redirectedPaths = new Set(redirects.map((item) => item.source))

export type SitemapEntry = {
  path: string
  lastModified?: string
}

function sitemapEntry(path: string, lastModified?: string): SitemapEntry {
  return lastModified ? { path, lastModified } : { path }
}

export const sitemapEntries: SitemapEntry[] = [
  sitemapEntry("/"),
  sitemapEntry("/blog"),
  ...publishedArticles
    .filter((item) => !item.seo.noindex)
    .map((item) => sitemapEntry(item.path)),
  ...categories
    .filter((item) => !item.seo.noindex)
    .map((item) => sitemapEntry(item.path)),
  ...services.flatMap((item) =>
    item.path && !item.seo.noindex ? [sitemapEntry(item.path)] : [],
  ),
  ...pages
    .filter((item) => !item.seo.noindex)
    .map((item) => sitemapEntry(item.path)),
  ...solutions.map((item) => sitemapEntry(item.path, item.updated)),
  sitemapEntry(caseStudyIndex.path, caseStudyIndex.updated),
  ...caseStudies.map((item) => sitemapEntry(item.path, item.updated)),
].filter((entry) => !redirectedPaths.has(entry.path))

export const sitemapPaths = sitemapEntries.map((entry) => entry.path)
