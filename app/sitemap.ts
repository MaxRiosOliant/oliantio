import type { MetadataRoute } from "next"

import { sitemapEntries } from "@/lib/content"
import { absoluteUrl } from "@/lib/seo"

const previewOnlyPaths = new Set(["/brand-check"])

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries
    .filter((entry) => !previewOnlyPaths.has(entry.path))
    .map((entry) => ({
      url: absoluteUrl(entry.path),
      ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
    }))
}
