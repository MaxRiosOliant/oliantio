import { notFound } from "next/navigation"

import { NarrativePage, narrativeMetadata } from "@/components/sections/NarrativePage"
import { caseStudies } from "@/lib/content"

export const ensureStatic = "navigation"

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }))
}

export async function generateMetadata({
  params,
}: PageProps<"/case-studies/[slug]">) {
  const { slug } = await params
  const page = caseStudies.find((study) => study.slug === slug)
  if (!page) {
    notFound()
  }
  return narrativeMetadata(page)
}

export default async function CaseStudyPage({
  params,
}: PageProps<"/case-studies/[slug]">) {
  const { slug } = await params
  const page = caseStudies.find((study) => study.slug === slug)
  if (!page) {
    notFound()
  }
  return <NarrativePage page={page} />
}
