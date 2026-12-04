import Link from "next/link"
import type { ReactNode } from "react"

import { linkOnLightClass } from "@/components/ui/link"

export function TextCard({
  title,
  children,
  href,
  linkLabel,
}: {
  title: string
  children: ReactNode
  href?: string
  linkLabel?: string
}) {
  return (
    <article className="rounded-main border border-border bg-white p-6 text-ink">
      <h3 className="mb-3 text-xl leading-[1.1] font-bold">{title}</h3>
      <div className="text-base leading-[1.6]">{children}</div>
      {href && linkLabel ? (
        <Link href={href} className={`mt-3 inline-block ${linkOnLightClass}`}>
          {linkLabel}
        </Link>
      ) : null}
    </article>
  )
}
