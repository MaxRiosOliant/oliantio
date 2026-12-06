"use client"

import Link from "next/link"

import { ButtonLink } from "@/components/ui/ButtonLink"

export function SiteContactLink({
  href,
  className,
  children,
}: {
  href: string
  className: string
  children: string
}) {
  return (
    <Link href={href} className={className}>
      <span className="trim-text">{children}</span>
    </Link>
  )
}

export function SiteContactButton({ href, children }: { href: string; children: string }) {
  return (
    <ButtonLink href={href} variant="secondary" tone="onLight">
      {children}
    </ButtonLink>
  )
}
