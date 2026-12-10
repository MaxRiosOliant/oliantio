import { notFound } from "next/navigation"

import { NarrativePage, narrativeMetadata } from "@/components/sections/NarrativePage"
import { solutionByPath } from "@/lib/content"

const path = "/services/digital-marketing-seo"

export function generateMetadata() {
  const page = solutionByPath(path)
  if (!page) {
    notFound()
  }
  return narrativeMetadata(page)
}

export default function GrowthSystemsPage() {
  const page = solutionByPath(path)
  if (!page) {
    notFound()
  }
  return <NarrativePage page={page} />
}
