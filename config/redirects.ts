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
  // Retired service. PR 4 repoints this to /how-we-work.
  {
    source: "/services/staff-augmentation",
    destination: "/contact-us",
    permanent: true,
  },
]
