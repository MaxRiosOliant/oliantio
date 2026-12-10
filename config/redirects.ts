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
]
