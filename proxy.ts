import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { redirects } from "./config/redirects"

export function proxy(request: NextRequest) {
  const pathname = new URL(request.url).pathname
  const redirect = redirects.find((item) => item.source === pathname)
  if (redirect) {
    const url = redirect.destination.startsWith("http")
      ? redirect.destination
      : new URL(redirect.destination, request.url)
    if (typeof url !== "string") {
      url.search = ""
    }
    return NextResponse.redirect(url, 301)
  }

  // Next's automatic slash redirect is off so the retired URLs above can 301
  // in one hop. Every other trailing slash still strips, as it did before.
  // A plain URL is required: NextURL would put the slash back on Location.
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const url = new URL(request.url)
    url.pathname = pathname.slice(0, -1)
    return NextResponse.redirect(url, 308)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/all-articles",
    "/oliant-form-usa",
    "/services/staff-augmentation",
    "/home",
    "/home/",
    "/oliant-factorial",
    "/oliant-factorial/",
    "/oliant-factorial/latam",
    "/oliant-factorial/latam/",
    "/:path+/",
  ],
}
