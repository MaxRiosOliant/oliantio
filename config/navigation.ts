import { site } from "@/config/site"

/** Omit `href` to render the label as text instead of a link. */
export type NavLink = {
  label: string
  href?: string
}

/** Omit `href` to render the column label as a heading instead of a link. */
export type NavGroup = {
  label: string
  href?: string
  links: NavLink[]
}

export type NavItem = {
  label: string
  href?: string
  groups?: NavGroup[]
}

export type FooterColumn = {
  title: string
  links: { label: string; href: string }[]
}

// PR 4 sets this to true once Solutions, How we work, Case studies, and
// Delivery regions exist. Leave it false until then, including in production,
// so the nav does not link to a page that is not there yet.
export const showUpcomingNav = false

export const headerCta = {
  label: "Book a workflow review",
  href: "/contact-us",
} as const

export const partnerLine =
  "OLIANT is a registered partner in the Google Cloud Partner Network"

export const familyLine = {
  lead: "Part of Oliant. For distributed QA operations, visit ",
  linkLabel: "Oliant.com",
  href: `${site.oliantCom}/?utm_source=oliant.io&utm_medium=referral&utm_campaign=oliant-family`,
} as const

const solutionLinks: NavLink[] = [
  { label: "AI Engineering", href: "/solutions/ai-engineering" },
  { label: "Human Operations", href: "/solutions/human-operations" },
  { label: "AI Quality", href: "/solutions/ai-quality" },
  { label: "Growth Systems", href: "/services/digital-marketing-seo" },
]

const engineeringGroups: NavGroup[] = [
  {
    label: "Engineering capabilities",
    links: [
      { label: "Custom development", href: "/services/custom-development" },
      { label: "MVP", href: "/services/mvp-development" },
      { label: "Web", href: "/services/web" },
      { label: "QA & testing", href: "/services/qa" },
      // PR 4 renames this label to Growth Systems.
      { label: "Digital marketing & SEO", href: "/services/digital-marketing-seo" },
    ],
  },
  {
    label: "Technology",
    links: [
      { label: ".Net / C#", href: "/services/development/net" },
      { label: "Java", href: "/services/development/java" },
      { label: "Node", href: "/services/development/node" },
      { label: "Python", href: "/services/development/python" },
      { label: "React", href: "/services/development/react" },
      { label: "Angular", href: "/services/development/angular" },
      { label: "WebFlow", href: "/services/development/webflow" },
      { label: "WordPress", href: "/services/development/wordpress" },
    ],
  },
  {
    label: "Cloud",
    links: [
      { label: "Google Cloud Platform", href: "/services/development/google-cloud-platform" },
      { label: "AWS", href: "/services/development/aws" },
      { label: "Microsoft Azure", href: "/services/development/microsoft-azure" },
    ],
  },
]

function companyLinks(): NavLink[] {
  return [
    { label: "About", href: "/about-us" },
    ...(showUpcomingNav ? [{ label: "Delivery regions", href: "/delivery-regions" }] : []),
    { label: "Careers", href: site.careersUrl },
  ]
}

function linked(links: readonly NavLink[]): FooterColumn["links"] {
  return links.flatMap((link) => (link.href ? [{ label: link.label, href: link.href }] : []))
}

function buildPrimaryNav(): NavItem[] {
  const items: NavItem[] = []

  if (showUpcomingNav) {
    items.push({
      label: "Solutions",
      groups: [{ label: "Solutions", links: solutionLinks }, ...engineeringGroups],
    })
    items.push({ label: "How we work", href: "/how-we-work" })
    items.push({ label: "Case studies", href: "/case-studies" })
  } else {
    items.push({ label: "Engineering capabilities", groups: engineeringGroups })
  }

  items.push({ label: "Insights", href: "/blog" })
  items.push({
    label: "Company",
    groups: [{ label: "Company", links: companyLinks() }],
  })

  return items
}

function buildFooterColumns(): FooterColumn[] {
  const columns: FooterColumn[] = []

  if (showUpcomingNav) {
    columns.push({ title: "Solutions", links: linked(solutionLinks) })
  }

  for (const group of engineeringGroups) {
    columns.push({ title: group.label, links: linked(group.links) })
  }

  // A one-link Insights column is just a repeated heading. Until How we work
  // and Case studies exist, the Insights link sits under Company.
  if (showUpcomingNav) {
    columns.push({
      title: "Insights",
      links: [
        { label: "How we work", href: "/how-we-work" },
        { label: "Case studies", href: "/case-studies" },
        { label: "Insights", href: "/blog" },
      ],
    })
  }

  columns.push({
    title: "Company",
    links: linked([
      ...companyLinks(),
      ...(showUpcomingNav ? [] : [{ label: "Insights", href: "/blog" }]),
      { label: "Contact Us", href: "/contact-us" },
      { label: "Privacy Policy", href: "/privacy-policy" },
    ]),
  })

  return columns
}

export const primaryNav: NavItem[] = buildPrimaryNav()
export const footerColumns: FooterColumn[] = buildFooterColumns()
