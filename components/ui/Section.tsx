import type { ReactNode } from "react"

const tones = {
  white: "bg-white text-ink",
  mist: "bg-mist text-ink",
  ink: "bg-ink text-white",
} as const

const padding = {
  section: "py-section",
  compact: "py-10 desk:py-12",
} as const

export function Section({
  tone = "white",
  children,
  className = "",
  contained = true,
  padding: paddingName = "section",
}: {
  tone?: keyof typeof tones
  children: ReactNode
  className?: string
  contained?: boolean
  padding?: keyof typeof padding
}) {
  return (
    <section className={`${tones[tone]} ${padding[paddingName]} ${className}`}>
      {contained ? <div className="site-container">{children}</div> : children}
    </section>
  )
}
