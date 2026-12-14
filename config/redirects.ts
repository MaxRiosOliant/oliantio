import { site } from "./site.ts"

export const redirects: {
  source: string
  destination: string
  permanent: true
}[] = [
  {
    source: "/all-articles",
    destination: "/blog",
    permanent: true,
  },
  {
    source: "/oliant-form-usa",
    destination: "/contact-us",
    permanent: true,
  },
  // Retired service. The way of working now lives on How we work.
  {
    source: "/services/staff-augmentation",
    destination: "/how-we-work",
    permanent: true,
  },
  // Retired Webflow URLs. Each slash form goes to the final URL, not to the other form.
  {
    source: "/home",
    destination: "/",
    permanent: true,
  },
  {
    source: "/home/",
    destination: "/",
    permanent: true,
  },
  {
    source: "/oliant-factorial",
    destination: site.careersUrl,
    permanent: true,
  },
  {
    source: "/oliant-factorial/",
    destination: site.careersUrl,
    permanent: true,
  },
  {
    source: "/oliant-factorial/latam",
    destination: site.careersUrl,
    permanent: true,
  },
  {
    source: "/oliant-factorial/latam/",
    destination: site.careersUrl,
    permanent: true,
  },
]
