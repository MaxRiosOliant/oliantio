import Link from "next/link"

import { focusRingLight } from "@/components/ui/focus"
import type { CategoryMeta } from "@/lib/content/records"

type CategoryChipsProps = {
  categories: readonly CategoryMeta[]
  activeSlug?: string
}

export function CategoryChips({ categories, activeSlug }: CategoryChipsProps) {
  return (
    <nav aria-label="Blog categories" className="site-container pt-[var(--size-3rem)]">
      <ul className="flex flex-wrap gap-3">
        {categories.map((category) => {
          const active = category.slug === activeSlug
          return (
            <li key={category.slug}>
              <Link
                href={category.path}
                aria-current={active ? "page" : undefined}
                className={`inline-block rounded-[0.5rem] border px-2 py-0.5 text-sm leading-[1.6] text-ink ${focusRingLight} ${
                  active ? "border-ink bg-mist" : "border-border bg-white hover:bg-mist"
                }`}
              >
                {category.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
