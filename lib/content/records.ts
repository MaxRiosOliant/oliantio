import type * as z from "zod"

import type {
  articleSchema,
  authorSchema,
  caseStudyIndexSchema,
  caseStudySchema,
  categorySchema,
  homepageSchema,
  pageSchema,
  projectSchema,
  serviceSchema,
  solutionSchema,
} from "@/lib/content/schemas"

export type AuthorMeta = z.output<typeof authorSchema>

export type ProjectMeta = z.output<typeof projectSchema> & {
  slug: string
  body: string
}

export type CategoryMeta = z.output<typeof categorySchema> & {
  path: string
}

export type ArticleMeta = Omit<
  z.output<typeof articleSchema>,
  "author" | "category" | "heading"
> & {
  author: AuthorMeta
  category: CategoryMeta
  heading: string
  path: string
}

export type ServiceMeta = Omit<z.output<typeof serviceSchema>, "heading"> & {
  heading: string
  path: string | null
}

export type PageMeta = Omit<z.output<typeof pageSchema>, "heading"> & {
  heading: string
  path: string
  // Body opens with <PageHero>, whose dark background sits behind the header.
  darkHero: boolean
}

export type SolutionMeta = Omit<z.output<typeof solutionSchema>, "path"> & {
  path: string
}

export type CaseStudyMeta = z.output<typeof caseStudySchema> & {
  path: string
}

export type CaseStudyIndexMeta = z.output<typeof caseStudyIndexSchema> & {
  path: string
}

export type HomepageMeta = z.output<typeof homepageSchema>
