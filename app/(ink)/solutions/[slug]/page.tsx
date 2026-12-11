import { notFound } from "next/navigation"

import { NarrativePage, narrativeMetadata } from "@/components/sections/NarrativePage"
import { solutions } from "@/lib/content"

export const ensureStatic = "navigation"

function solutionPages() {
  return solutions.filter((item) => item.path === `/solutions/${item.slug}`)
}

export function generateStaticParams() {
  return solutionPages().map((item) => ({ slug: item.slug }))
}

export async function generateMetadata({
  params,
}: PageProps<"/solutions/[slug]">) {
  const { slug } = await params
  const page = solutionPages().find((item) => item.slug === slug)
  if (!page) {
    notFound()
  }
  return narrativeMetadata(page)
}

export default async function SolutionPage({
  params,
}: PageProps<"/solutions/[slug]">) {
  const { slug } = await params
  const page = solutionPages().find((item) => item.slug === slug)
  if (!page) {
    notFound()
  }
  return <NarrativePage page={page} />
}
