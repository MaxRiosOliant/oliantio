import { notFound } from "next/navigation"

import { BrandCheck } from "@/components/brand-check/BrandCheck"
import { buildMetadata } from "@/lib/seo"

export const metadata = buildMetadata({
  title: "Brand check",
  description: "Preview-only check of colour tokens, type, and components.",
  path: "/brand-check",
  noindex: true,
})

export default function BrandCheckPage() {
  // next.config copies VERCEL_ENV into this public env at build time, so a
  // production build stays a 404 under `next start` even when that process
  // does not have VERCEL_ENV set.
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production") {
    notFound()
  }

  return <BrandCheck />
}
