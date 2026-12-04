import Link from "next/link"

import { focusRingLight } from "@/components/ui/focus"
import { linkOnLightClass } from "@/components/ui/link"

type RelatedLinksProps = {
  title: string
  links: ReadonlyArray<{ title: string; href: string }>
  tone: "violet" | "lime"
}

export function RelatedLinks({ title, links, tone }: RelatedLinksProps) {
  if (links.length === 0) {
    return null
  }

  return (
    <nav aria-label={title} data-tone={tone} className="rounded-main border border-border bg-white">
      <p className="bg-ink py-2 text-center text-lg leading-[1.6] font-semibold text-white">{title}</p>
      <ul>
        {links.map((link) => (
          <li key={link.href} className="border-t border-border px-6 py-3 first:border-t-0">
            {link.href.startsWith("http") ? (
              <a
                href={link.href}
                className={`text-sm leading-[1.6] ${linkOnLightClass}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.title}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <Link href={link.href} className={`text-sm leading-[1.6] ${linkOnLightClass} ${focusRingLight}`}>
                {link.title}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
