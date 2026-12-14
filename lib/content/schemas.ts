import * as z from "zod"

export const slugSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Must be a lowercase kebab-case slug",
  )

function isCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

const calendarDateSchema = z.string().refine(isCalendarDate, {
  message: "Must be a real calendar date in YYYY-MM-DD",
})

export const seoSchema = z
  .object({
    title: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    image: z.string().min(1).optional(),
    noindex: z.boolean().default(false),
  })
  .prefault({})

export const authorSchema = z
  .object({
    name: z.string().min(1),
    slug: slugSchema,
    role: z.string().min(1).optional(),
    avatar: z.string().min(1).optional(),
  })
  .superRefine((author, ctx) => {
    if (!author.avatar) {
      return
    }

    const prefix = `/images/authors/${author.slug}/`
    if (!author.avatar.startsWith(prefix)) {
      ctx.addIssue({
        code: "custom",
        path: ["avatar"],
        message: `Must start with ${prefix}`,
      })
    }
  })

const relatedLinkSchema = z.object({
  title: z.string().min(1),
  href: z.string().regex(/^(\/|https:\/\/)/, "Must be a site path or https URL"),
})

const faqSchema = z.object({
  title: z.string().min(1),
  text: z.string().min(1).optional(),
  items: z
    .array(
      z.object({
        question: z.string().min(1),
        answer: z.string().min(1),
      }),
    )
    .min(1),
})

export const articleSchema = z
  .object({
    title: z.string().min(1),
    heading: z.string().min(1).optional(),
    slug: slugSchema,
    date: calendarDateSchema,
    updated: calendarDateSchema.optional(),
    author: slugSchema,
    category: slugSchema,
    excerpt: z.string().min(1),
    coverImage: z.object({
      src: z.string().min(1),
      alt: z.string().min(1),
    }),
    draft: z.boolean().default(false),
    relatedServices: z.array(relatedLinkSchema).default([]),
    relatedArticles: z.array(relatedLinkSchema).default([]),
    faq: faqSchema.optional(),
    seo: seoSchema,
  })
  .superRefine((article, ctx) => {
    const prefix = `/images/articles/${article.slug}/`
    if (!article.coverImage.src.startsWith(prefix)) {
      ctx.addIssue({
        code: "custom",
        path: ["coverImage", "src"],
        message: `Must start with ${prefix}`,
      })
    }
  })

const stackItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
})

const sitePathSchema = z
  .string()
  .regex(/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+$/, "Must be a site path")

const narrativeLinkSchema = z.object({
  title: z.string().min(1),
  href: sitePathSchema,
})

const narrativeItemSchema = z.object({
  title: z.string().min(1).optional(),
  text: z.string().min(1),
})

const narrativeBoxSchema = z
  .object({
    title: z.string().min(1),
    text: z.string().min(1),
    note: z.string().min(1).optional(),
    signup: z.literal("oliant-ai-access").optional(),
    href: z
      .string()
      .regex(/^(\/|https:\/\/)/, "Must be a site path or https URL")
      .optional(),
    linkLabel: z.string().min(1).optional(),
  })
  .superRefine((box, ctx) => {
    if (Boolean(box.href) !== Boolean(box.linkLabel)) {
      ctx.addIssue({
        code: "custom",
        path: ["href"],
        message: "href and linkLabel are set together",
      })
    }
  })

export const narrativeSectionSchema = z
  .object({
    heading: z.string().min(1),
    intro: z.string().min(1).optional(),
    style: z.enum(["bullets", "steps", "cards", "prose"]).default("bullets"),
    items: z.array(narrativeItemSchema).default([]),
    box: narrativeBoxSchema.optional(),
  })
  .superRefine((section, ctx) => {
    if (!section.intro && section.items.length === 0 && !section.box) {
      ctx.addIssue({
        code: "custom",
        message: "Section needs an intro, items, or a box",
      })
    }
    if (
      (section.style === "steps" || section.style === "cards") &&
      section.items.some((item) => !item.title)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message: "Steps and cards need a title on every item",
      })
    }
  })

const narrativeCtaSchema = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
  label: z.string().min(1),
  href: sitePathSchema,
})

const titledTextSchema = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
})

const actionLinkSchema = z.object({
  label: z.string().min(1),
  href: sitePathSchema,
})

const linkedCardSchema = titledTextSchema.extend({
  href: sitePathSchema,
  linkLabel: z.string().min(1),
})

export const homepageSchema = z.object({
  metaTitle: z.string().min(1),
  metaDescription: z.string().min(1),
  hero: z.object({
    eyebrow: z.string().min(1),
    h1: z.string().min(1),
    intro: z.string().min(1),
    primaryCta: actionLinkSchema,
    secondaryCta: actionLinkSchema,
  }),
  problem: z.object({
    heading: z.string().min(1),
    text: z.string().min(1),
  }),
  solutions: z.object({
    heading: z.string().min(1),
    items: z.array(linkedCardSchema).length(4),
  }),
  steps: z.object({
    heading: z.string().min(1),
    items: z.array(titledTextSchema).length(4),
  }),
  proof: z.object({
    heading: z.string().min(1),
    partner: z.string().min(1),
    items: z
      .array(
        titledTextSchema.extend({
          href: z
            .string()
            .regex(/^\/case-studies\/[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a case study path"),
          linkLabel: z.string().min(1),
        }),
      )
      .length(2),
  }),
  delivery: z.object({
    heading: z.string().min(1),
    linkLabel: z.string().min(1),
    href: sitePathSchema,
    items: z.array(titledTextSchema).length(4),
  }),
  family: z.object({
    heading: z.string().min(1),
    text: z.string().min(1),
    linkLabel: z.string().min(1),
    href: z.string().url(),
  }),
  cta: narrativeCtaSchema,
})

const narrativePageSchema = {
  title: z.string().min(1),
  metaTitle: z.string().min(1),
  metaDescription: z.string().min(1),
  eyebrow: z.string().min(1),
  h1: z.string().min(1),
  intro: z.string().min(1),
  sections: z.array(narrativeSectionSchema).min(1),
  cta: narrativeCtaSchema,
  related: z.array(narrativeLinkSchema).length(2),
  order: z.number().int().nonnegative(),
  updated: calendarDateSchema,
}

export const projectSchema = z.object({
  title: z.string().min(1),
  label: z.string().min(1),
  stack: z.array(stackItemSchema).min(1),
  href: z
    .string()
    .regex(/^\/case-studies\/[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a case study path")
    .optional(),
})

export const solutionSchema = z.object({
  ...narrativePageSchema,
  slug: slugSchema,
  path: sitePathSchema.optional(),
})

export const caseStudySchema = z.object({
  kind: z.literal("study"),
  slug: slugSchema,
  summary: z.string().min(1),
  ...narrativePageSchema,
})

export const caseStudyIndexSchema = z.object({
  kind: z.literal("index"),
  slug: z.literal("index"),
  title: z.string().min(1),
  metaTitle: z.string().min(1),
  metaDescription: z.string().min(1),
  eyebrow: z.string().min(1),
  h1: z.string().min(1),
  intro: z.string().min(1),
  cta: narrativeCtaSchema,
  related: z.array(narrativeLinkSchema).length(2),
  updated: calendarDateSchema,
})

export const caseDocumentSchema = z.discriminatedUnion("kind", [
  caseStudySchema,
  caseStudyIndexSchema,
])

export const serviceSchema = z.object({
  title: z.string().min(1),
  slug: slugSchema,
  summary: z.string().min(1),
  order: z.number().int().nonnegative(),
  parent: slugSchema.optional(),
  heading: z.string().min(1).optional(),
  layout: z.enum(["document", "landing"]).optional(),
  projectsHeading: z.string().min(1).default("Our work"),
  projects: z.array(slugSchema).default([]),
  seo: seoSchema,
})

export const categorySchema = z.object({
  name: z.string().min(1),
  slug: slugSchema,
  description: z.string().min(1).optional(),
  order: z.number().int().nonnegative().optional(),
  seo: seoSchema,
})

export const pageSchema = z.object({
  title: z.string().min(1),
  slug: slugSchema,
  heading: z.string().min(1).optional(),
  layout: z.enum(["document", "landing", "standalone"]).optional(),
  footer: z.enum(["dark", "light"]).optional(),
  seo: seoSchema,
})
