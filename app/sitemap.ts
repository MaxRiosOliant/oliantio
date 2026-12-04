import type { MetadataRoute } from "next"

import { sitemapPaths } from "@/lib/content"
import { absoluteUrl } from "@/lib/seo"

const previewOnlyPaths = new Set(["/brand-check"])

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths
    .filter((path) => !previewOnlyPaths.has(path))
    .map((path) => ({
      url: absoluteUrl(path),
    }))
}
