import { notFound } from "next/navigation"

import { NarrativePage, narrativeMetadata } from "@/components/sections/NarrativePage"
import { solutionByPath } from "@/lib/content"

const path = "/how-we-work"

export function generateMetadata() {
  const page = solutionByPath(path)
  if (!page) {
    notFound()
  }
  return narrativeMetadata(page)
}

export default function HowWeWorkPage() {
  const page = solutionByPath(path)
  if (!page) {
    notFound()
  }
  return <NarrativePage page={page} />
}
